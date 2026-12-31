"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";

type Msg = { role: "user" | "assistant"; content: string };

const WELCOME: Msg = {
  role: "assistant",
  content:
    "Assalam-o-Alaikum! 👋 I'm your SmartToolz Buddy. Ask me about tools, pricing, credits or payments — type it, or tap the mic and just speak!",
};
const CHIPS = ["Show free tools", "Pricing", "How credits work", "How to pay"];
const STORE_KEY = "smarttoolz-buddy-chat";
const SPEAK_KEY = "smarttoolz-buddy-autospeak";

function speakable(text: string) {
  return text
    .replace(/https?:\/\/\S+/g, "")
    .replace(/\/tools\/[a-z0-9-]+/gi, "")
    .replace(/[*_`#>]/g, "")
    .replace(/[\u{1F000}-\u{1FAFF}\u{2600}-\u{27BF}\u{FE0F}]/gu, "")
    .replace(/\s+/g, " ")
    .trim();
}

export default function Buddy() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [msgs, setMsgs] = useState<Msg[]>([WELCOME]);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [autoSpeak, setAutoSpeak] = useState(false);
  const [listening, setListening] = useState(false);
  const [micOk, setMicOk] = useState(false);
  const [speakingIdx, setSpeakingIdx] = useState<number | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const recogRef = useRef<any>(null);
  const autoSpeakRef = useRef(false);
  autoSpeakRef.current = autoSpeak;

  // Restore chat + preference, detect mic support.
  useEffect(() => {
    try {
      const saved = sessionStorage.getItem(STORE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length) setMsgs(parsed.slice(-30));
      }
      setAutoSpeak(localStorage.getItem(SPEAK_KEY) === "1");
    } catch {}
    const w = window as any;
    setMicOk(!!(w.SpeechRecognition || w.webkitSpeechRecognition));
  }, []);

  useEffect(() => {
    try { sessionStorage.setItem(STORE_KEY, JSON.stringify(msgs.slice(-30))); } catch {}
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: "smooth" });
  }, [msgs, busy, open]);

  useEffect(() => {
    if (open) setTimeout(() => inputRef.current?.focus(), 150);
    if (!open) stopSpeaking();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  const stopSpeaking = useCallback(() => {
    try { window.speechSynthesis?.cancel(); } catch {}
    setSpeakingIdx(null);
  }, []);

  const speak = useCallback((text: string, idx?: number) => {
    if (!("speechSynthesis" in window)) return;
    const clean = speakable(text);
    if (!clean) return;
    window.speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(clean);
    u.lang = /[\u0600-\u06FF]/.test(clean) ? "ur-PK" : "en-US";
    u.rate = 1;
    u.pitch = 1.05;
    if (idx !== undefined) {
      setSpeakingIdx(idx);
      u.onend = () => setSpeakingIdx(null);
      u.onerror = () => setSpeakingIdx(null);
    }
    window.speechSynthesis.speak(u);
  }, []);

  const send = useCallback(async (textRaw: string) => {
    const text = textRaw.trim();
    if (!text || busy) return;
    setInput("");
    const next: Msg[] = [...msgs, { role: "user", content: text }];
    setMsgs(next);
    setBusy(true);
    try {
      const r = await fetch("/api/buddy", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ messages: next.slice(-10) }),
      });
      const d = await r.json().catch(() => ({}));
      const reply =
        d.reply ||
        "Sorry, something went wrong 🙏 Please try again, or message us on WhatsApp: +92 309 8404808.";
      setMsgs((prev) => {
        const updated = [...prev, { role: "assistant" as const, content: reply }];
        if (autoSpeakRef.current) speak(reply, updated.length - 1);
        return updated;
      });
    } catch {
      setMsgs((prev) => [
        ...prev,
        {
          role: "assistant",
          content:
            "Sorry, I couldn't connect 🙏 Please check your internet and try again, or message us on WhatsApp: +92 309 8404808.",
        },
      ]);
    } finally {
      setBusy(false);
    }
  }, [msgs, busy, speak]);

  const toggleMic = () => {
    if (listening) {
      try { recogRef.current?.stop(); } catch {}
      setListening(false);
      return;
    }
    const w = window as any;
    const SR = w.SpeechRecognition || w.webkitSpeechRecognition;
    if (!SR) return;
    stopSpeaking();
    const rec = new SR();
    recogRef.current = rec;
    rec.lang = "en-US";
    rec.interimResults = true;
    rec.continuous = false;
    let finalText = "";
    rec.onresult = (e: any) => {
      let interim = "";
      for (let i = e.resultIndex; i < e.results.length; i++) {
        const t = e.results[i][0].transcript;
        if (e.results[i].isFinal) finalText += t;
        else interim += t;
      }
      setInput((finalText + interim).trim());
    };
    rec.onerror = () => setListening(false);
    rec.onend = () => {
      setListening(false);
      if (finalText.trim()) send(finalText);
    };
    try {
      rec.start();
      setListening(true);
    } catch {
      setListening(false);
    }
  };

  const toggleAutoSpeak = () => {
    const v = !autoSpeak;
    setAutoSpeak(v);
    try { localStorage.setItem(SPEAK_KEY, v ? "1" : "0"); } catch {}
    if (!v) stopSpeaking();
    else speak("Voice on! I will read my replies out loud.", undefined);
  };

  const clearChat = () => {
    stopSpeaking();
    setMsgs([WELCOME]);
    try { sessionStorage.removeItem(STORE_KEY); } catch {}
  };

  if (pathname?.startsWith("/admin")) return null;

  return (
    <>
      {/* Floating buddy button */}
      {!open && (
        <button
          onClick={() => setOpen(true)}
          aria-label="Chat with SmartToolz Buddy"
          className="buddy-float fixed bottom-5 right-4 sm:right-5 z-50 flex items-center gap-2 pl-2 pr-4 py-2 rounded-full text-white shadow-2xl hover:scale-105 active:scale-95 transition-transform"
          style={{ background: "linear-gradient(135deg,#2563EB,#7C3AED)" }}
        >
          <span className="relative grid place-items-center w-10 h-10 rounded-full bg-white/20 text-2xl">
            🤖
            <span className="buddy-ping absolute inset-0 rounded-full border-2 border-white/70" />
          </span>
          <span className="font-bold text-sm leading-tight text-left">
            Buddy
            <span className="block text-[11px] font-medium opacity-90">Chat with me 💬</span>
          </span>
        </button>
      )}

      {/* Chat panel */}
      {open && (
        <div
          role="dialog"
          aria-label="SmartToolz Buddy chat"
          className="fixed z-50 bottom-3 right-3 left-3 sm:left-auto sm:bottom-5 sm:right-5 sm:w-[380px] flex flex-col overflow-hidden rounded-3xl shadow-2xl border"
          style={{
            background: "var(--card)",
            borderColor: "var(--border)",
            height: "min(72dvh, 560px)",
          }}
        >
          {/* Header */}
          <div
            className="flex items-center gap-3 px-4 py-3 text-white shrink-0"
            style={{ background: "linear-gradient(135deg,#2563EB,#7C3AED)" }}
          >
            <span className="grid place-items-center w-11 h-11 rounded-full bg-white/20 text-2xl shrink-0">🤖</span>
            <div className="min-w-0 flex-1">
              <p className="font-extrabold leading-tight">SmartToolz Buddy</p>
              <p className="text-xs opacity-90 flex items-center gap-1.5">
                <span className="inline-block w-2 h-2 rounded-full bg-green-300" />
                Online — ask me anything
              </p>
            </div>
            <button
              onClick={toggleAutoSpeak}
              title={autoSpeak ? "Voice replies: ON (tap to mute)" : "Voice replies: OFF (tap to hear me speak)"}
              aria-label="Toggle voice replies"
              className="w-9 h-9 grid place-items-center rounded-full bg-white/15 hover:bg-white/25 text-lg shrink-0"
            >
              {autoSpeak ? "🔊" : "🔇"}
            </button>
            <button
              onClick={clearChat}
              title="Clear chat"
              aria-label="Clear chat"
              className="w-9 h-9 grid place-items-center rounded-full bg-white/15 hover:bg-white/25 text-base shrink-0"
            >
              🗑️
            </button>
            <button
              onClick={() => setOpen(false)}
              title="Close"
              aria-label="Close chat"
              className="w-9 h-9 grid place-items-center rounded-full bg-white/15 hover:bg-white/25 text-lg shrink-0"
            >
              ✕
            </button>
          </div>

          {/* Messages */}
          <div ref={scrollRef} className="flex-1 overflow-y-auto px-3 py-3 space-y-3" style={{ background: "var(--bg)" }}>
            {msgs.map((m, i) =>
              m.role === "user" ? (
                <div key={i} className="flex justify-end">
                  <div
                    className="max-w-[85%] px-3.5 py-2.5 rounded-2xl rounded-br-md text-white text-sm whitespace-pre-wrap break-words shadow"
                    style={{ background: "linear-gradient(135deg,#2563EB,#7C3AED)" }}
                  >
                    {m.content}
                  </div>
                </div>
              ) : (
                <div key={i} className="flex items-end gap-2">
                  <span className="grid place-items-center w-8 h-8 rounded-full text-base shrink-0 text-white" style={{ background: "linear-gradient(135deg,#2563EB,#7C3AED)" }}>
                    🤖
                  </span>
                  <div
                    className="max-w-[82%] px-3.5 py-2.5 rounded-2xl rounded-bl-md text-sm whitespace-pre-wrap break-words shadow-sm border"
                    style={{ background: "var(--card)", borderColor: "var(--border)", color: "var(--text)" }}
                  >
                    {m.content}
                    <button
                      onClick={() => (speakingIdx === i ? stopSpeaking() : speak(m.content, i))}
                      title={speakingIdx === i ? "Stop" : "Listen to this reply"}
                      aria-label="Listen to this reply"
                      className="ml-2 align-middle text-sm opacity-70 hover:opacity-100"
                    >
                      {speakingIdx === i ? "⏹️" : "🔊"}
                    </button>
                  </div>
                </div>
              )
            )}
            {busy && (
              <div className="flex items-end gap-2">
                <span className="grid place-items-center w-8 h-8 rounded-full text-base shrink-0 text-white" style={{ background: "linear-gradient(135deg,#2563EB,#7C3AED)" }}>
                  🤖
                </span>
                <div
                  className="px-4 py-3 rounded-2xl rounded-bl-md border shadow-sm flex gap-1.5"
                  style={{ background: "var(--card)", borderColor: "var(--border)" }}
                  aria-label="Buddy is typing"
                >
                  <span className="buddy-dot" />
                  <span className="buddy-dot" style={{ animationDelay: "0.15s" }} />
                  <span className="buddy-dot" style={{ animationDelay: "0.3s" }} />
                </div>
              </div>
            )}
          </div>

          {/* Quick chips */}
          <div className="px-3 pt-2 pb-1 flex flex-wrap gap-1.5 shrink-0" style={{ background: "var(--card)" }}>
            {CHIPS.map((c) => (
              <button
                key={c}
                onClick={() => send(c)}
                disabled={busy}
                className="text-xs font-semibold px-3 py-1.5 rounded-full border hover:opacity-80 disabled:opacity-50"
                style={{ borderColor: "#7C3AED", color: "#7C3AED", background: "var(--card)" }}
              >
                {c}
              </button>
            ))}
          </div>

          {/* Input */}
          <form
            className="flex items-center gap-2 px-3 py-3 shrink-0"
            style={{ background: "var(--card)" }}
            onSubmit={(e) => {
              e.preventDefault();
              send(input);
            }}
          >
            {micOk ? (
              <button
                type="button"
                onClick={toggleMic}
                title={listening ? "Listening… tap to stop" : "Tap and speak"}
                aria-label="Voice input"
                className={`w-11 h-11 grid place-items-center rounded-full text-lg shrink-0 text-white shadow ${listening ? "buddy-listening" : ""}`}
                style={{ background: listening ? "#DC2626" : "linear-gradient(135deg,#2563EB,#7C3AED)" }}
              >
                🎤
              </button>
            ) : (
              <span
                title="Voice input is not supported in this browser — please type instead."
                className="w-11 h-11 grid place-items-center rounded-full text-lg shrink-0 opacity-40 border"
                style={{ borderColor: "var(--border)" }}
                aria-label="Voice input not supported in this browser"
              >
                🎤
              </span>
            )}
            <input
              ref={inputRef}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder={listening ? "Listening… speak now 🎤" : "Type your message…"}
              maxLength={1000}
              className="input !rounded-full flex-1 min-w-0"
              aria-label="Message SmartToolz Buddy"
            />
            <button
              type="submit"
              disabled={busy || !input.trim()}
              title="Send"
              aria-label="Send message"
              className="w-11 h-11 grid place-items-center rounded-full text-lg shrink-0 text-white shadow disabled:opacity-50"
              style={{ background: "linear-gradient(135deg,#2563EB,#7C3AED)" }}
            >
              ➤
            </button>
          </form>
          <p className="text-center text-[11px] pb-2.5 shrink-0" style={{ background: "var(--card)", color: "var(--muted)" }}>
            Free help — no login, no credits used.
            {!micOk && " Voice input needs Chrome/Edge."}
          </p>
        </div>
      )}
    </>
  );
}
