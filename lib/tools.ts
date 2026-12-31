export type ToolKind = "client" | "ai";
export interface Tool { slug: string; name: string; desc: string; category: string; icon: string; kind: ToolKind; credits?: number; prompt?: string; inputLabel?: string; }
const ai = (slug: string, name: string, desc: string, icon: string, credits: number, prompt: string, inputLabel = "Your text"): Tool => ({ slug, name, desc, category: "AI Tools", icon, kind: "ai", credits, prompt, inputLabel });
export const tools: Tool[] = [
  { slug: "image-compressor", name: "Image Compressor", desc: "Compress JPG, PNG and WebP images in your browser.", category: "Image Tools", icon: "🗜️", kind: "client" },
  { slug: "image-converter", name: "Image Converter", desc: "Convert images between JPG, PNG and WebP.", category: "Image Tools", icon: "🔄", kind: "client" },
  { slug: "image-resizer", name: "Image Resizer", desc: "Resize images to exact width and height.", category: "Image Tools", icon: "📐", kind: "client" },
  { slug: "qr-code-generator", name: "QR Code Generator", desc: "Create a downloadable QR code for any link or text.", category: "Utility", icon: "▦", kind: "client" },
  { slug: "word-counter", name: "Word Counter", desc: "Count words, characters, sentences and reading time.", category: "Text Tools", icon: "🔢", kind: "client" },
  { slug: "pdf-merger", name: "PDF Merger", desc: "Merge multiple PDF files into one, privately in your browser.", category: "PDF Tools", icon: "📄", kind: "client" },
  { slug: "pdf-splitter", name: "PDF Splitter", desc: "Extract a page range from a PDF into a new file.", category: "PDF Tools", icon: "✂️", kind: "client" },
  { slug: "invoice-generator", name: "Invoice Generator", desc: "Create a clean invoice and print or save it as PDF.", category: "Business", icon: "🧾", kind: "client" },
  ai("ai-assistant", "AI Assistant", "Ask anything and get pointed to the right tool.", "🤖", 2, "You are the SmartToolz AI assistant. Answer helpfully and briefly. If a SmartToolz tool fits the request, name it.", "Ask anything"),
  ai("ai-text-summarizer", "AI Text Summarizer", "Turn long text into a clear, short summary.", "📝", 5, "Summarize the following text clearly and concisely, keeping the key points."),
  ai("ai-content-writer", "AI Content Writer", "Write articles, posts and copy from a topic.", "✍️", 10, "Write high-quality, original content based on the following brief.", "Topic or brief"),
  ai("email-writer", "Email Writer", "Write a professional email from a short brief.", "✉️", 5, "Write a professional, polite email based on the following brief. Include a subject line.", "What should the email say?"),
  ai("rewriter", "Rewriter", "Rewrite text in a fresh, clear way.", "♻️", 5, "Rewrite the following text in a fresh, clear way without changing its meaning."),
  ai("grammar-checker", "Grammar Checker", "Fix grammar, spelling and punctuation.", "✅", 5, "Correct the grammar, spelling and punctuation of the following text. Return only the corrected text."),
  ai("blog-generator", "Blog Generator", "Generate a structured blog post from a topic.", "📰", 10, "Write a structured blog post with headings based on the following topic.", "Blog topic"),
  ai("translator", "Translator", "Translate text between languages, including Urdu.", "🌐", 5, "Translate the following text. If it is English, translate to Urdu; otherwise translate to English. Return only the translation."),
  ai("social-captions", "Social Captions", "Captions with hashtags for Instagram and TikTok.", "📱", 5, "Write 5 engaging social media captions with relevant hashtags for the following post.", "Describe your post"),
  ai("youtube-titles", "YouTube Titles", "Catchy, clickable video title ideas.", "▶️", 5, "Generate 10 catchy, honest YouTube title ideas for the following video topic.", "Video topic"),
  ai("video-script", "Video Script", "Short-form video script with a strong hook.", "🎬", 10, "Write a short-form video script with a strong hook, main points and a call to action for the following topic.", "Video topic"),
  ai("product-description", "Product Description", "Selling product descriptions for your store.", "🛍️", 5, "Write a persuasive product description for the following product.", "Product details"),
  ai("cover-letter", "Cover Letter", "A tailored cover letter for your job application.", "💼", 5, "Write a professional cover letter based on the following details.", "Job and your experience"),
  { slug: "password-generator", name: "Password Generator", desc: "Generate strong, secure passwords instantly in your browser.", category: "Utility", icon: "🔐", kind: "client" },
  { slug: "age-calculator", name: "Age Calculator", desc: "Calculate your exact age in years, months and days from your date of birth.", category: "Utility", icon: "🎂", kind: "client" },
  { slug: "case-converter", name: "Case Converter", desc: "Convert text to UPPERCASE, lowercase, Title Case and Sentence case.", category: "Text Tools", icon: "🔤", kind: "client" },
  { slug: "unit-converter", name: "Unit Converter", desc: "Convert length, weight and temperature units instantly.", category: "Utility", icon: "📏", kind: "client" },
  { slug: "percentage-calculator", name: "Percentage Calculator", desc: "Calculate percentages for marks, discounts and results in seconds.", category: "Utility", icon: "％", kind: "client" },
  ai("business-name-generator", "Business Name Generator", "Brandable business name ideas.", "💡", 5, "Generate 15 brandable business name ideas with a one-line reason for each, based on the following brief.", "Your business idea"),
];
export const categories = [...new Set(tools.map((t) => t.category))];
export const toolBySlug = (slug: string) => tools.find((t) => t.slug === slug);
