"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";

type Msg = { role: "user" | "assistant"; content: string };
type CallStatus = "idle" | "listening" | "thinking" | "speaking" | "muted" | "error";

const WELCOME: Msg = {
  role: "assistant",
  content:
    "Assalam-o-Alaikum! 👋 I'm your SmartToolz Buddy. Ask me about tools, pricing, credits or payments — type it, tap the mic, or start a voice call 📞",
};
const CHIPS = ["Show free tools", "Pricing", "How credits work", "How to pay"];
const STORE_KEY = "smarttoolz-buddy-chat";
const SPEAK_KEY = "smarttoolz-buddy-autospeak";
const VOICE_KEY = "smarttoolz-buddy-voice";
const CALL_GREETING =
  "Assalam-o-Alaikum! Main Buddy hoon, bolo kya help karoon?";

function speakable(text: string) {
  return text
    .replace(/https?:\/\/\S+/g, "")
    .replace(/\/tools\/[a-z0-9-]+/gi, "")
    .replace(/[*_`#>]/g, "")
    .replace(/[\u{1F000}-\u{1FAFF}\u{2600}-\u{27BF}\u{FE0F}]/gu, "")
    .replace(/\s+/g, " ")
    .trim();
}

// Roman Urdu / Roman Hindi detection so the spoken voice matches the language.
const ROMAN_URDU =
  /\b(kya|kaise|kaisay|hai|hain|mujhe|mujhay|aap|ap|mein|main|nahi|nahin|chahiye|batao|bataein|karo|karna|karni|hoga|hogi|milte|milta|poochna|boliye|sun|raha|rahi|hoon|bilkul|zaroorat|kaun|kab|kyun|kyon|kitna|kitne|wala|wali|bhi|aur|lekin|theek|acha|accha|shukriya|meherbani)\b/i;

function detectLang(text: string): "ur" | "hi" | "roman-urdu" | "en" {
  if (/[\u0600-\u06FF]/.test(text)) return "ur";
  if (/[\u0900-\u097F]/.test(text)) return "hi";
  if (ROMAN_URDU.test(text)) return "roman-urdu";
  return "en";
}


// Recognition with hi-IN understands Urdu/Hindi speech best, but it writes
// Devanagari. The user reads Roman Urdu, so convert the transcript (and any
// script reply) to Roman before showing/sending it.
const DEV_VOWELS: Record<string, string> = {
  "अ": "a", "आ": "aa", "इ": "i", "ई": "ee", "उ": "u", "ऊ": "oo", "ऋ": "ri",
  "ए": "e", "ऐ": "ai", "ओ": "o", "औ": "au", "ऑ": "o",
};
const DEV_MATRAS: Record<string, string> = {
  "ा": "aa", "ि": "i", "ी": "ee", "ु": "u", "ू": "oo", "ृ": "ri",
  "े": "e", "ै": "ai", "ो": "o", "ौ": "au", "ॉ": "o",
};
const DEV_CONS: Record<string, string> = {
  "क": "k", "ख": "kh", "ग": "g", "घ": "gh", "ङ": "ng", "च": "ch", "छ": "chh",
  "ज": "j", "झ": "jh", "ञ": "ny", "ट": "t", "ठ": "th", "ड": "d", "ढ": "dh",
  "ण": "n", "त": "t", "थ": "th", "द": "d", "ध": "dh", "न": "n", "प": "p",
  "फ": "f", "ब": "b", "भ": "bh", "म": "m", "य": "y", "र": "r", "ल": "l",
  "व": "w", "श": "sh", "ष": "sh", "स": "s", "ह": "h", "ड़": "r", "ढ़": "rh",
  "फ़": "f", "ज़": "z", "क़": "q", "ख़": "kh", "ग़": "gh",
};
const URDU_MAP: Record<string, string> = {
  "ا": "a", "آ": "aa", "ب": "b", "پ": "p", "ت": "t", "ٹ": "t", "ث": "s",
  "ج": "j", "چ": "ch", "ح": "h", "خ": "kh", "د": "d", "ڈ": "d", "ذ": "z",
  "ر": "r", "ڑ": "r", "ز": "z", "ژ": "zh", "س": "s", "ش": "sh", "ص": "s",
  "ض": "z", "ط": "t", "ظ": "z", "ع": "a", "غ": "gh", "ف": "f", "ق": "q",
  "ک": "k", "گ": "g", "ل": "l", "م": "m", "ن": "n", "ں": "n", "و": "o",
  "ہ": "h", "ھ": "h", "ء": "", "ی": "i", "ے": "e", "ئ": "i",
};
function toRoman(text: string): string {
  if (!/[\u0900-\u097F\u0600-\u06FF]/.test(text)) return text;
  const chars = [...text];
  let out = "";
  for (let i = 0; i < chars.length; i++) {
    const c = chars[i];
    const next = chars[i + 1] || "";
    if (DEV_CONS[c]) {
      out += DEV_CONS[c];
      // Inherent "a": dropped before a matra/virama, at word end, and
      // before a following long-vowel syllable (karna, samjha, ...).
      const nextNext = chars[i + 2] || "";
      const wordEnd = !next || /[\s.,!?;:]/.test(next);
      const longNext = !!DEV_CONS[next] && ["ा", "ी", "ू", "ै", "ौ", "ो", "े"].includes(nextNext);
      if (!DEV_MATRAS[next] && next !== "्" && !wordEnd && !longNext) out += "a";
    } else if (DEV_VOWELS[c]) out += DEV_VOWELS[c];
    else if (DEV_MATRAS[c]) out += DEV_MATRAS[c];
    else if (c === "ं" || c === "ँ") out += "n";
    else if (c === "ः") out += "h";
    else if (c === "्" || c === "़") { /* virama / nukta: silent */ }
    else if (URDU_MAP[c] !== undefined) out += URDU_MAP[c];
    else if (/[\u0900-\u097F\u0600-\u06FF]/.test(c)) { /* drop other script marks */ }
    else out += c;
  }
  return out.replace(/\s+/g, " ").trim();
}

// Marley-style voice: the warmest natural female Hindi voice the browser has.
// (Marley's exact voice comes from a server TTS that the public site cannot
// call, so we get as close as the device allows: Swara / Google Hindi /
// Kalpana first, then any Hindi/Urdu female, then the best English female.)
const FEMALE_HINTS = [
  "swara", "kalpana", "heera", "priya", "ananya", "kavya", "neerja",
  "zira", "aria", "jenny", "samantha", "karen", "moira", "tessa",
  "veena", "lekha", "female", "woman",
];
const MALE_HINTS = ["hemant", "madhur", "ravi", "david", "mark", "daniel", "alex", "male", "man"];

function voiceScore(v: SpeechSynthesisVoice, lang: ReturnType<typeof detectLang>): number {
  const name = v.name.toLowerCase();
  const tag = (v.lang || "").toLowerCase();
  let score = 0;
  // Language fit
  if (lang === "ur") {
    if (tag.startsWith("ur-pk")) score += 60;
    else if (tag.startsWith("ur")) score += 55;
    else if (tag.startsWith("hi-in")) score += 45;
    else if (tag.startsWith("hi")) score += 40;
  } else if (lang === "hi" || lang === "roman-urdu") {
    if (tag.startsWith("hi-in")) score += 60;
    else if (tag.startsWith("hi")) score += 55;
    else if (tag.startsWith("ur-pk")) score += 45;
    else if (tag.startsWith("ur")) score += 40;
  } else {
    if (tag.startsWith("en-us")) score += 50;
    else if (tag.startsWith("en-gb")) score += 45;
    else if (tag.startsWith("en")) score += 40;
    else if (tag.startsWith("hi") || tag.startsWith("ur")) score += 15;
  }
  // Known natural female voices, in preference order
  if (name.includes("swara")) score += 40; // Microsoft Swara (hi-IN, natural)
  else if (name.includes("google") && (tag.startsWith("hi") || name.includes("हिन्दी") || name.includes("hindi"))) score += 38;
  else if (name.includes("kalpana")) score += 34;
  else if (name.includes("neerja")) score += 32;
  else if (name.includes("heera")) score += 28;
  else if (FEMALE_HINTS.some((h) => name.includes(h))) score += 22;
  if (MALE_HINTS.some((h) => name.includes(h))) score -= 30;
  if (name.includes("natural") || name.includes("neural")) score += 10;
  if (v.default) score += 2;
  return score;
}

function sortedVoices(voices: SpeechSynthesisVoice[], lang: ReturnType<typeof detectLang>) {
  return [...voices].sort((a, b) => voiceScore(b, lang) - voiceScore(a, lang));
}

// Pick the voice to speak with: user's saved choice wins, else best match.
function pickVoice(
  lang: ReturnType<typeof detectLang>,
  chosenVoiceURI?: string
): { voice: SpeechSynthesisVoice | null; langTag: string } {
  const voices = window.speechSynthesis?.getVoices() || [];
  if (chosenVoiceURI) {
    const chosen = voices.find((v) => v.voiceURI === chosenVoiceURI);
    if (chosen) return { voice: chosen, langTag: chosen.lang || "hi-IN" };
  }
  const best = sortedVoices(voices, lang)[0] || null;
  // Only use it if it is at least a plausible language match.
  const usable = best && voiceScore(best, lang) > 0 ? best : null;
  const fallbackTag = lang === "ur" ? "ur-PK" : lang === "en" ? "en-US" : "hi-IN";
  return { voice: usable, langTag: usable?.lang || fallbackTag };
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
  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>([]);
  const [chosenVoiceURI, setChosenVoiceURI] = useState(""); // "" = auto (Marley style)
  const chosenVoiceRef = useRef("");
  chosenVoiceRef.current = chosenVoiceURI;

  // Voice call state
  const [callMode, setCallMode] = useState(false);
  const [callStatus, setCallStatus] = useState<CallStatus>("idle");
  const [callMuted, setCallMuted] = useState(false);
  const [callUserText, setCallUserText] = useState("");
  const [callBuddyText, setCallBuddyText] = useState("");
  const [callError, setCallError] = useState("");
  const [callNotice, setCallNotice] = useState("");

  const scrollRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const recogRef = useRef<any>(null);
  const autoSpeakRef = useRef(false);
  autoSpeakRef.current = autoSpeak;
  const msgsRef = useRef<Msg[]>(msgs);
  msgsRef.current = msgs;
  const callActiveRef = useRef(false);
  const callMutedRef = useRef(false);
  const callStatusRef = useRef<CallStatus>("idle");
  const recogLangRef = useRef("hi-IN"); // best for Urdu/Hindi speech; transcript is transliterated to Roman
  const recogGenRef = useRef(0); // guards against stale recognition instances killing the live one
  const silenceTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const retryRef = useRef(0);
  const speakTokenRef = useRef(0);

  const setStatus = (s: CallStatus) => {
    callStatusRef.current = s;
    setCallStatus(s);
  };

  // Restore chat + preference, detect mic support, warm up voice list.
  useEffect(() => {
    try {
      const saved = sessionStorage.getItem(STORE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length) setMsgs(parsed.slice(-30));
      }
      setAutoSpeak(localStorage.getItem(SPEAK_KEY) === "1");
      setChosenVoiceURI(localStorage.getItem(VOICE_KEY) || "");
    } catch {}
    const w = window as any;
    setMicOk(!!(w.SpeechRecognition || w.webkitSpeechRecognition));
    try {
      const loadVoices = () => setVoices(window.speechSynthesis?.getVoices() || []);
      loadVoices();
      if (window.speechSynthesis) window.speechSynthesis.onvoiceschanged = loadVoices;
    } catch {}
  }, []);

  useEffect(() => {
    try { sessionStorage.setItem(STORE_KEY, JSON.stringify(msgs.slice(-30))); } catch {}
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: "smooth" });
  }, [msgs, busy, open]);

  const stopSpeaking = useCallback(() => {
    speakTokenRef.current++;
    try { window.speechSynthesis?.cancel(); } catch {}
    setSpeakingIdx(null);
  }, []);

  const speak = useCallback((text: string, idx?: number, onDone?: () => void) => {
    if (!("speechSynthesis" in window)) { onDone?.(); return; }
    const clean = speakable(toRoman(text));
    if (!clean) { onDone?.(); return; }
    window.speechSynthesis.cancel();
    const token = ++speakTokenRef.current;
    const u = new SpeechSynthesisUtterance(clean);
    const lang = detectLang(clean);
    const { voice, langTag } = pickVoice(lang, chosenVoiceRef.current);
    if (voice) u.voice = voice;
    u.lang = langTag;
    // Natural dost-wali delivery: normal speed, no chipmunk pitch.
    u.rate = 1.0;
    u.pitch = 1.0;
    let done = false;
    let safety: ReturnType<typeof setTimeout> | null = null;
    let keepAlive: ReturnType<typeof setInterval> | null = null;
    const finish = () => {
      if (done || token !== speakTokenRef.current) return;
      done = true;
      if (safety) clearTimeout(safety);
      if (keepAlive) clearInterval(keepAlive);
      if (idx !== undefined) setSpeakingIdx(null);
      onDone?.();
    };
    if (idx !== undefined) setSpeakingIdx(idx);
    u.onend = finish;
    u.onerror = finish;
    // Chrome often drops an utterance queued in the same tick as cancel().
    setTimeout(() => {
      if (token !== speakTokenRef.current) return;
      try { window.speechSynthesis.speak(u); } catch { finish(); }
    }, 60);
    // Chrome pauses long utterances; nudge it so the reply finishes.
    keepAlive = setInterval(() => {
      try { window.speechSynthesis.resume(); } catch {}
    }, 4000);
    // Safety: some browsers never fire onend — resume the loop anyway.
    if (onDone) {
      const est = Math.min(30000, 3000 + clean.length * 110);
      safety = setTimeout(finish, est);
    }
  }, []);

  const fetchReply = useCallback(async (history: Msg[], voice: boolean): Promise<string> => {
    const fallback = voice
      ? "Sorry, abhi jawab nahi aa raha. Ek dafa phir bolo, main sun rahi hoon."
      : "Sorry, something went wrong 🙏 Please try again, or message us on WhatsApp: +92 309 8404808.";
    try {
      const ctrl = new AbortController();
      const timer = setTimeout(() => ctrl.abort(), 25000);
      const r = await fetch("/api/buddy", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ messages: history.slice(-10), voice }),
        signal: ctrl.signal,
      }).finally(() => clearTimeout(timer));
      const d = await r.json().catch(() => ({}));
      return d.reply ? toRoman(d.reply) : fallback;
    } catch {
      return fallback;
    }
  }, []);

  const send = useCallback(async (textRaw: string) => {
    const text = textRaw.trim();
    if (!text || busy) return;
    setInput("");
    const next: Msg[] = [...msgsRef.current, { role: "user", content: text }];
    setMsgs(next);
    setBusy(true);
    const reply = await fetchReply(next, false);
    setMsgs((prev) => {
      const updated = [...prev, { role: "assistant" as const, content: reply }];
      if (autoSpeakRef.current) speak(reply, updated.length - 1);
      return updated;
    });
    setBusy(false);
  }, [busy, fetchReply, speak]);

  // ---------- Voice call loop: listen -> think -> speak -> listen ----------
  // Every recognition instance gets a generation number. Stale instances
  // (aborted by tap-to-talk / restart) must never restart listening, or
  // they abort the live instance in an endless loop and no reply ever comes.
  const stopRecognition = useCallback(() => {
    recogGenRef.current++;
    if (silenceTimerRef.current) clearTimeout(silenceTimerRef.current);
    silenceTimerRef.current = null;
    try { recogRef.current?.abort(); } catch {}
    recogRef.current = null;
  }, []);

  const handleCallSpeech = useCallback(async (text: string) => {
    if (!callActiveRef.current) return;
    const clean = toRoman(text).trim();
    if (!clean) { listenRef.current(); return; }
    setCallNotice("");
    setCallUserText(clean);
    setStatus("thinking");
    const next: Msg[] = [...msgsRef.current, { role: "user", content: clean }];
    setMsgs(next);
    const reply = await fetchReply(next, true);
    if (!callActiveRef.current) return;
    setMsgs((prev) => [...prev, { role: "assistant" as const, content: reply }]);
    setCallBuddyText(reply);
    setStatus("speaking");
    speak(reply, undefined, () => {
      if (callActiveRef.current && !callMutedRef.current) listenRef.current();
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fetchReply, speak]);

  const listen = useCallback(() => {
    if (!callActiveRef.current || callMutedRef.current) return;
    const w = window as any;
    const SR = w.SpeechRecognition || w.webkitSpeechRecognition;
    if (!SR) {
      setCallError("Voice call ke liye Chrome ya Edge browser chahiye. Is site ko Chrome mein kholo, phir call karo 📞");
      setStatus("error");
      return;
    }
    stopRecognition();
    const gen = ++recogGenRef.current;
    const alive = () => gen === recogGenRef.current && callActiveRef.current;
    const rec = new SR();
    recogRef.current = rec;
    rec.lang = recogLangRef.current; // hi-IN understands Urdu/Hindi; shown in Roman
    rec.interimResults = true;
    rec.continuous = true;
    rec.maxAlternatives = 1;
    let heard = "";
    let submitted = false;
    const submit = () => {
      if (submitted || !alive()) return;
      const text = heard.trim();
      if (!text) return;
      submitted = true;
      if (silenceTimerRef.current) clearTimeout(silenceTimerRef.current);
      recogGenRef.current++; // this instance is done; its onend must not restart
      try { rec.stop(); } catch {}
      handleCallSpeech(text);
    };
    const armSilenceTimer = () => {
      if (silenceTimerRef.current) clearTimeout(silenceTimerRef.current);
      // User ruk gaya = baat khatam. Final result ka wait mat karo, interim
      // text hi bhej do — warna jawab kabhi aata hi nahi.
      silenceTimerRef.current = setTimeout(submit, 1800);
    };
    rec.onresult = (e: any) => {
      if (!alive() || submitted) return;
      retryRef.current = 0;
      let text = "";
      for (let i = 0; i < e.results.length; i++) text += e.results[i][0].transcript;
      heard = text;
      setCallUserText(toRoman(text));
      if (text.trim()) armSilenceTimer();
    };
    rec.onerror = (e: any) => {
      if (!alive() || submitted) return;
      const err = e?.error || "";
      if (err === "not-allowed" || err === "audio-capture") {
        setCallError("Microphone permission nahi mili 🎤 Browser ki address bar mein mic allow karo, phir Tap to talk dabao.");
        setStatus("error");
        return;
      }
      if (err === "language-not-supported" || err === "service-not-allowed") {
        recogLangRef.current =
          recogLangRef.current === "hi-IN" ? "en-IN" : "en-US";
        setCallNotice("Ek second, dobara sun rahi hoon…");
        setTimeout(() => { if (alive()) listenRef.current(); }, 300);
        return;
      }
      if (err === "network") {
        retryRef.current++;
        setCallNotice("Internet slow hai, dobara sun rahi hoon…");
        const backoff = Math.min(4000, 800 * retryRef.current);
        setTimeout(() => { if (alive() && !submitted) listenRef.current(); }, backoff);
        return;
      }
      // no-speech / aborted: onend handles the restart.
    };
    rec.onend = () => {
      if (!alive() || submitted) return;
      if (heard.trim()) { submit(); return; }
      if (!callMutedRef.current && callStatusRef.current === "listening") {
        // Khamoshi — call zinda rakho, thora ruk kar dobara suno.
        setTimeout(() => { if (alive()) listenRef.current(); }, 400);
      }
    };
    try {
      rec.start();
      setStatus("listening");
    } catch {
      setTimeout(() => { if (alive()) listenRef.current(); }, 600);
    }
  }, [handleCallSpeech, stopRecognition]);
  const listenRef = useRef(listen);
  listenRef.current = listen;

  const startCall = () => {
    setCallError("");
    setCallNotice("");
    retryRef.current = 0;
    setCallUserText("");
    setCallBuddyText("");
    setCallMuted(false);
    callMutedRef.current = false;
    setCallMode(true);
    if (!micOk) {
      callActiveRef.current = false;
      setCallError("Voice call ke liye Chrome ya Edge browser chahiye. Is site ko Chrome mein kholo, phir call karo 📞");
      setStatus("error");
      return;
    }
    callActiveRef.current = true;
    setCallBuddyText(CALL_GREETING);
    setStatus("speaking");
    speak(CALL_GREETING, undefined, () => {
      if (callActiveRef.current && !callMutedRef.current) listenRef.current();
    });
  };

  const endCall = useCallback(() => {
    callActiveRef.current = false;
    stopRecognition();
    stopSpeaking();
    setStatus("idle");
    setCallMode(false);
    setCallMuted(false);
    callMutedRef.current = false;
  }, [stopRecognition, stopSpeaking]);

  const toggleCallMute = () => {
    const v = !callMuted;
    setCallMuted(v);
    callMutedRef.current = v;
    if (v) {
      stopRecognition();
      if (callStatusRef.current === "listening") setStatus("muted");
    } else if (callActiveRef.current && callStatusRef.current !== "speaking" && callStatusRef.current !== "thinking") {
      listenRef.current();
    }
  };

  // Barge-in: tap while Buddy is speaking to interrupt and talk.
  const tapToTalk = () => {
    if (!callActiveRef.current) return;
    stopSpeaking();
    if (callMutedRef.current) toggleCallMute();
    setCallUserText("");
    listenRef.current();
  };

  useEffect(() => {
    if (open && !callMode) setTimeout(() => inputRef.current?.focus(), 150);
    if (!open) {
      stopSpeaking();
      if (callActiveRef.current) endCall();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  useEffect(() => () => {
    callActiveRef.current = false;
    try { recogRef.current?.abort(); } catch {}
    try { window.speechSynthesis?.cancel(); } catch {}
  }, []);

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
    rec.lang = "hi-IN"; // understands Hindi/Urdu + English words mixed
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
      setInput(toRoman(finalText + interim));
    };
    rec.onerror = () => setListening(false);
    rec.onend = () => {
      setListening(false);
      const text = toRoman(finalText).trim() || inputRef.current?.value.trim() || "";
      if (text) send(text);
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
    else speak("Voice on! Main apne jawab bol kar bhi suna doon gi.", undefined);
  };

  const chooseVoice = (uri: string) => {
    setChosenVoiceURI(uri);
    chosenVoiceRef.current = uri;
    try {
      if (uri) localStorage.setItem(VOICE_KEY, uri);
      else localStorage.removeItem(VOICE_KEY);
    } catch {}
  };

  const previewVoice = () => {
    stopRecognition();
    setStatus("speaking");
    speak("Assalam-o-Alaikum! Main SmartToolz Buddy hoon. Kaisi lagi meri awaz?", undefined, () => {
      if (callActiveRef.current && !callMutedRef.current) listenRef.current();
    });
  };

  const clearChat = () => {
    stopSpeaking();
    setMsgs([WELCOME]);
    try { sessionStorage.removeItem(STORE_KEY); } catch {}
  };

  if (pathname?.startsWith("/admin")) return null;

  const callStatusText =
    callStatus === "listening" ? "🎧 Sun rahi hoon… bolo"
    : callStatus === "thinking" ? "🤔 Ek second, soch rahi hoon…"
    : callStatus === "speaking" ? "🔊 Bol rahi hoon…"
    : callStatus === "muted" ? "🔇 Muted — mic off hai"
    : callStatus === "error" ? "⚠️ Call issue"
    : "📞 Voice Call";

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
            <span className="block text-[11px] font-medium opacity-90">Chat or call me 📞</span>
          </span>
        </button>
      )}

      {/* Panel: chat mode or call mode */}
      {open && (
        <div
          role="dialog"
          aria-label="SmartToolz Buddy"
          className="fixed z-50 bottom-3 right-3 left-3 sm:left-auto sm:bottom-5 sm:right-5 sm:w-[380px] flex flex-col overflow-hidden rounded-3xl shadow-2xl border"
          style={{
            background: "var(--card)",
            borderColor: "var(--border)",
            height: "min(72dvh, 560px)",
          }}
        >
          {callMode ? (
            /* ---------- Voice call screen ---------- */
            <div
              className="flex-1 flex flex-col items-center text-white px-5 py-6 overflow-y-auto"
              style={{ background: "linear-gradient(160deg,#1E3A8A,#2563EB 45%,#7C3AED)" }}
            >
              <p className="font-extrabold text-lg">SmartToolz Buddy</p>
              <p className="text-sm opacity-90 mt-0.5" aria-live="polite">{callStatusText}</p>
              {callNotice && <p className="text-xs opacity-80 mt-0.5">{callNotice}</p>}

              {/* Avatar with animated rings */}
              <button
                onClick={tapToTalk}
                title="Tap to talk"
                aria-label="Tap to talk"
                className="relative mt-8 mb-2 grid place-items-center"
              >
                {(callStatus === "listening" || callStatus === "speaking") && (
                  <>
                    <span className="buddy-call-ring absolute w-32 h-32 rounded-full border-2 border-white/60" />
                    <span className="buddy-call-ring absolute w-32 h-32 rounded-full border-2 border-white/40" style={{ animationDelay: "0.55s" }} />
                  </>
                )}
                <span
                  className={`relative grid place-items-center w-32 h-32 rounded-full bg-white/20 border-2 border-white/50 text-6xl shadow-2xl ${callStatus === "speaking" ? "buddy-speaking" : ""}`}
                >
                  🤖
                </span>
              </button>

              {/* Equalizer while speaking / listening */}
              <div className="h-8 flex items-center gap-1" aria-hidden="true">
                {(callStatus === "speaking" || callStatus === "listening") &&
                  [0, 0.12, 0.24, 0.36, 0.48].map((d) => (
                    <span key={d} className="buddy-eq-bar" style={{ animationDelay: `${d}s` }} />
                  ))}
              </div>

              {/* Live transcript */}
              <div className="flex-1 w-full flex flex-col justify-start gap-2 mt-2 min-h-[96px]">
                {callError ? (
                  <p className="text-center text-sm bg-white/15 rounded-2xl px-4 py-3">{callError}</p>
                ) : (
                  <>
                    {callUserText && (
                      <p className="self-end max-w-[90%] text-sm bg-white text-slate-800 rounded-2xl rounded-br-md px-3.5 py-2 shadow">
                        {callUserText}
                      </p>
                    )}
                    {callBuddyText && (
                      <p className="self-start max-w-[90%] text-sm bg-white/15 rounded-2xl rounded-bl-md px-3.5 py-2">
                        {callBuddyText}
                      </p>
                    )}
                    {callStatus === "listening" && !callUserText && (
                      <p className="text-center text-sm opacity-80">Apna sawal boliye — Urdu, Hindi ya English, jaise marzi 🎤</p>
                    )}
                  </>
                )}
              </div>

              {/* Voice picker */}
              <div className="w-full mt-3 bg-white/15 rounded-2xl px-3.5 py-3">
                <label htmlFor="buddy-voice" className="block text-xs font-bold opacity-90 mb-1.5">
                  🎙️ Buddy ki awaz
                </label>
                <div className="flex items-center gap-2">
                  <select
                    id="buddy-voice"
                    value={chosenVoiceURI}
                    onChange={(e) => chooseVoice(e.target.value)}
                    className="flex-1 min-w-0 rounded-xl px-2.5 py-2 text-sm text-slate-800 bg-white"
                    aria-label="Choose Buddy voice"
                  >
                    <option value="">Auto — Marley style (best Hindi female)</option>
                    {sortedVoices(voices, "roman-urdu")
                      .filter((v) => /^(hi|ur|en)/i.test(v.lang || ""))
                      .map((v) => (
                        <option key={v.voiceURI} value={v.voiceURI}>
                          {v.name} ({v.lang})
                        </option>
                      ))}
                  </select>
                  <button
                    onClick={previewVoice}
                    title="Hear this voice"
                    aria-label="Hear this voice"
                    className="shrink-0 h-10 px-3 rounded-xl bg-white text-slate-800 text-sm font-bold shadow hover:opacity-90"
                  >
                    🔊 Suno
                  </button>
                </div>
                <p className="text-[11px] opacity-75 mt-1.5">
                  {voices.length
                    ? "Awaz tumhare browser ki hai — Hindi female voice sab se natural lage gi."
                    : "Browser voices load ho rahi hain…"}
                </p>
              </div>

              {/* Call controls */}
              <div className="flex items-center gap-4 mt-4">
                <button
                  onClick={toggleCallMute}
                  title={callMuted ? "Unmute mic" : "Mute mic"}
                  aria-label={callMuted ? "Unmute mic" : "Mute mic"}
                  className="w-14 h-14 grid place-items-center rounded-full text-2xl shadow-lg bg-white/20 hover:bg-white/30"
                >
                  {callMuted ? "🔇" : "🎤"}
                </button>
                <button
                  onClick={tapToTalk}
                  title="Tap to talk (interrupt Buddy)"
                  aria-label="Tap to talk"
                  className="h-14 px-5 grid place-items-center rounded-full text-sm font-bold shadow-lg bg-white text-slate-800 hover:opacity-90"
                >
                  🎙️ Tap to talk
                </button>
                <button
                  onClick={endCall}
                  title="End call"
                  aria-label="End call"
                  className="w-14 h-14 grid place-items-center rounded-full text-2xl shadow-lg bg-red-600 hover:bg-red-500 rotate-[135deg]"
                >
                  📞
                </button>
              </div>
              <p className="text-[11px] opacity-75 mt-3 text-center">
                Buddy bol raha ho to avatar ya Tap to talk dabao — woh ruk jaye ga.
              </p>
            </div>
          ) : (
            <>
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
                    Online — chat ya call karo
                  </p>
                </div>
                <button
                  onClick={startCall}
                  title="Voice call with Buddy"
                  aria-label="Start voice call"
                  className="h-9 px-3 grid place-items-center rounded-full bg-white/15 hover:bg-white/25 text-sm font-bold shrink-0"
                >
                  📞 Call
                </button>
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
                {!micOk && " Voice call needs Chrome/Edge."}
              </p>
            </>
          )}
        </div>
      )}
    </>
  );
}
