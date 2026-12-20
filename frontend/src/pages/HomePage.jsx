import { createElement } from "react";
import { Link } from "react-router";
import {
  ArrowRight,
  Bot,
  Check,
  Image as ImageIcon,
  Languages,
  MailCheck,
  MessageCircle,
  Send,
  ShieldCheck,
  Sparkles,
  UserPlus,
  Zap,
} from "lucide-react";
import BrandLogo from "../components/BrandLogo";
import useAuthStore from "../store/useAuthStore";

const features = [
  {
    icon: Sparkles,
    title: "AI reply suggestions",
    description:
      "Tap once and get three contextual replies written from your last 20 messages. Pick a chip, tweak it, and send.",
  },
  {
    icon: Zap,
    title: "Real-time messaging",
    description:
      "Messages arrive instantly over Socket.IO with live online presence and optimistic delivery for a snappy feel.",
  },
  {
    icon: Bot,
    title: "Smart auto-reply",
    description:
      "Step away without going silent. Set a custom away message and anyone who messages you gets an instant reply.",
  },
  {
    icon: ImageIcon,
    title: "Image sharing",
    description:
      "Drop photos straight into a chat, preview before sending, and click any image to view, download or open it full size.",
  },
  {
    icon: Languages,
    title: "Live translation",
    description:
      "Pick a source and target language and translate any message right inside the conversation — no copy-paste needed.",
  },
  {
    icon: ShieldCheck,
    title: "Secure by default",
    description:
      "Email-verified signup with hashed single-use codes, HTTP-only JWT cookies, bcrypt passwords and Arcjet protection.",
  },
];

const steps = [
  {
    icon: UserPlus,
    step: "01",
    title: "Create & verify",
    description:
      "Sign up with your name, email and password. We email a 6-digit code to confirm it's really you.",
  },
  {
    icon: MessageCircle,
    step: "02",
    title: "Find your people",
    description:
      "Browse contacts, see who's online in real time, and open a conversation in one click.",
  },
  {
    icon: Sparkles,
    step: "03",
    title: "Chat smarter",
    description:
      "Tap for AI reply suggestions, translate on the fly, share images, or turn on auto-reply and step away.",
  },
];

const techStack = [
  "React 19",
  "Node.js",
  "Express 5",
  "Socket.IO",
  "MongoDB",
  "Groq AI",
  "Brevo",
  "Cloudinary",
  "Arcjet",
];

const trustPoints = [
  "HTTP-only JWT cookies",
  "bcrypt password hashing",
  "Hashed single-use OTPs",
  "Bot & rate-limit protection",
];

const suggestions = ["Sounds good! 👍", "I'll be there at 8.", "Can we make it 8:30?"];

function HomePage() {
  const { authUser } = useAuthStore();

  const primaryCta = authUser
    ? { to: "/chat", label: "Open CueChat" }
    : { to: "/signup", label: "Start chatting free" };

  return (
    <div className="relative z-10 flex min-h-screen flex-col">
      {/* NAVBAR */}
      <header className="sticky top-0 z-50 border-b border-slate-800/60 bg-slate-950/70 backdrop-blur-xl">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
          <Link to="/" aria-label="CueChat home" className="flex items-center">
            <BrandLogo compact />
          </Link>

          <nav className="hidden items-center gap-8 text-sm text-slate-400 md:flex">
            <a href="#features" className="transition-colors hover:text-cyan-300">
              Features
            </a>
            <a href="#how-it-works" className="transition-colors hover:text-cyan-300">
              How it works
            </a>
            <a href="#security" className="transition-colors hover:text-cyan-300">
              Security
            </a>
          </nav>

          <div className="flex items-center gap-2 sm:gap-3">
            {authUser ? (
              <Link
                to="/chat"
                className="inline-flex items-center gap-1.5 rounded-lg bg-cyan-500 px-3.5 py-2 text-sm font-medium text-white transition-colors hover:bg-cyan-600 focus:outline-none focus:ring-2 focus:ring-cyan-500 focus:ring-offset-2 focus:ring-offset-slate-950"
              >
                Open CueChat
                <ArrowRight className="size-4" />
              </Link>
            ) : (
              <>
                <Link
                  to="/login"
                  className="inline-flex rounded-lg px-2.5 py-2 text-sm font-medium text-slate-300 transition-colors hover:bg-slate-800/70 hover:text-white sm:px-3.5"
                >
                  Log in
                </Link>
                <Link
                  to="/signup"
                  className="inline-flex items-center gap-1.5 rounded-lg bg-cyan-500 px-3.5 py-2 text-sm font-medium text-white transition-colors hover:bg-cyan-600 focus:outline-none focus:ring-2 focus:ring-cyan-500 focus:ring-offset-2 focus:ring-offset-slate-950"
                >
                  Get started
                  <ArrowRight className="size-4" />
                </Link>
              </>
            )}
          </div>
        </div>
      </header>

      <main className="flex-1">
        {/* HERO */}
        <section className="relative overflow-hidden">
          <div className="mx-auto grid max-w-6xl items-center gap-14 px-4 pb-20 pt-14 sm:px-6 lg:grid-cols-2 lg:gap-10 lg:pb-28 lg:pt-20">
            <div className="text-center lg:text-left">
              <span className="inline-flex items-center gap-2 rounded-full border border-cyan-400/20 bg-cyan-400/10 px-4 py-1.5 text-xs font-medium text-cyan-300">
                <Sparkles className="size-3.5" />
                AI-powered real-time chat
              </span>

              <h1 className="mt-6 text-4xl font-extrabold leading-[1.08] tracking-tight text-slate-100 sm:text-5xl lg:text-6xl">
                Cue the{" "}
                <span className="bg-gradient-to-r from-cyan-300 via-cyan-400 to-blue-400 bg-clip-text text-transparent">
                  conversation.
                </span>
              </h1>

              <p className="mx-auto mt-6 max-w-xl text-base leading-relaxed text-slate-400 sm:text-lg lg:mx-0">
                CueChat is real-time messaging with an AI assist built in — smart reply
                suggestions on cue, auto-reply when you&apos;re away, image sharing, and
                instant translation in one sleek dark workspace.
              </p>

              <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row lg:justify-start">
                <Link
                  to={primaryCta.to}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-cyan-500 px-6 py-3 font-medium text-white shadow-lg shadow-cyan-500/20 transition-all hover:-translate-y-0.5 hover:bg-cyan-600 hover:shadow-cyan-500/30 focus:outline-none focus:ring-2 focus:ring-cyan-500 focus:ring-offset-2 focus:ring-offset-slate-900 sm:w-auto"
                >
                  {primaryCta.label}
                  <ArrowRight className="size-4" />
                </Link>
                <a
                  href="#features"
                  className="inline-flex w-full items-center justify-center rounded-xl border border-slate-700 bg-slate-900/60 px-6 py-3 font-medium text-slate-200 transition-colors hover:border-cyan-400/30 hover:bg-slate-800/80 hover:text-white focus:outline-none focus:ring-2 focus:ring-cyan-500 sm:w-auto"
                >
                  Explore features
                </a>
              </div>

              <ul className="mt-8 flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-sm text-slate-500 lg:justify-start">
                <li className="flex items-center gap-1.5">
                  <Check className="size-4 text-cyan-400" />
                  Free to use
                </li>
                <li className="flex items-center gap-1.5">
                  <Check className="size-4 text-cyan-400" />
                  Email-verified signup
                </li>
                <li className="flex items-center gap-1.5">
                  <Check className="size-4 text-cyan-400" />
                  No download needed
                </li>
              </ul>
            </div>

            {/* HERO CHAT MOCKUP */}
            <div className="relative mx-auto w-full max-w-md lg:max-w-none">
              <div
                className="absolute -inset-6 rounded-[2.5rem] bg-gradient-to-tr from-cyan-500/20 via-blue-500/10 to-transparent blur-2xl"
                aria-hidden="true"
              />

              <div className="relative rounded-3xl border border-slate-700/60 bg-slate-900/80 p-4 shadow-2xl shadow-cyan-950/50 backdrop-blur-xl sm:p-5">
                {/* header */}
                <div className="flex items-center justify-between gap-3 border-b border-slate-800 pb-4">
                  <div className="flex items-center gap-3">
                    <div className="relative flex size-10 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-cyan-400 to-blue-600 text-sm font-bold text-white">
                      A
                      <span className="absolute -bottom-0.5 -right-0.5 size-3 rounded-full border-2 border-slate-900 bg-emerald-400" />
                    </div>
                    <div>
                      <p className="text-sm font-semibold text-slate-100">Aarav</p>
                      <p className="text-xs text-emerald-400">Online</p>
                    </div>
                  </div>
                  <span className="inline-flex items-center gap-1 rounded-full bg-cyan-500/10 px-2.5 py-1 text-[10px] font-medium uppercase tracking-wider text-cyan-300">
                    <Bot className="size-3" />
                    Auto-reply on
                  </span>
                </div>

                {/* messages */}
                <div className="mt-4 space-y-3">
                  <div className="max-w-[82%] rounded-2xl rounded-tl-md bg-slate-800 px-4 py-2.5 text-sm text-slate-200">
                    Hey! Are we still on for tonight? 🎬
                  </div>
                  <div className="ml-auto max-w-[82%] rounded-2xl rounded-tr-md bg-cyan-500 px-4 py-2.5 text-sm text-white">
                    Absolutely — 8pm works for me!
                  </div>
                  <div className="flex items-center gap-2 pt-1 text-xs text-slate-500">
                    <span className="flex items-center gap-1 rounded-full bg-slate-800 px-2.5 py-1.5">
                      <span className="size-1.5 animate-bounce rounded-full bg-cyan-400 [animation-delay:-0.2s]" />
                      <span className="size-1.5 animate-bounce rounded-full bg-cyan-400 [animation-delay:-0.1s]" />
                      <span className="size-1.5 animate-bounce rounded-full bg-cyan-400" />
                    </span>
                    Aarav is typing…
                  </div>
                </div>

                {/* AI suggestions */}
                <div className="mt-4 rounded-2xl border border-cyan-400/15 bg-cyan-400/5 p-3">
                  <div className="flex items-center gap-2 text-xs font-medium text-cyan-300">
                    <Sparkles className="size-3.5" />
                    AI reply suggestions
                  </div>
                  <div className="mt-2.5 flex flex-wrap gap-2">
                    {suggestions.map((suggestion) => (
                      <span
                        key={suggestion}
                        className="cursor-default rounded-full border border-slate-700 bg-slate-800/80 px-3 py-1.5 text-xs text-slate-300 transition-colors hover:border-cyan-400/40 hover:text-cyan-200"
                      >
                        {suggestion}
                      </span>
                    ))}
                  </div>
                </div>

                {/* input mock */}
                <div className="mt-4 flex items-center gap-2 rounded-xl border border-slate-700/70 bg-slate-950/60 px-3 py-2">
                  <span className="flex-1 text-sm text-slate-500">Type a message…</span>
                  <span className="flex size-8 items-center justify-center rounded-lg bg-cyan-500 text-white">
                    <Send className="size-4" />
                  </span>
                </div>
              </div>

              {/* floating badges */}
              <div className="brand-float absolute -top-8 right-4 hidden items-center gap-2 rounded-2xl border border-slate-700/70 bg-slate-900/95 px-3.5 py-2.5 shadow-xl shadow-slate-950/50 backdrop-blur sm:flex lg:-right-4">
                <Languages className="size-4 shrink-0 text-cyan-300" />
                <div>
                  <p className="text-[11px] font-semibold text-slate-200">Live translation</p>
                  <p className="text-[10px] text-slate-500">Any language, one tap</p>
                </div>
              </div>

              <div className="brand-float absolute -bottom-8 left-4 hidden items-center gap-2 rounded-2xl border border-slate-700/70 bg-slate-900/95 px-3.5 py-2.5 shadow-xl shadow-slate-950/50 backdrop-blur [animation-delay:1.6s] sm:flex lg:-left-4">
                <Zap className="size-4 shrink-0 text-cyan-300" />
                <div>
                  <p className="text-[11px] font-semibold text-slate-200">Real-time delivery</p>
                  <p className="text-[10px] text-slate-500">Instant over Socket.IO</p>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* FEATURES */}
        <section id="features" className="relative mx-auto max-w-6xl scroll-mt-20 px-4 py-20 sm:px-6 lg:py-24">
          <div className="mx-auto max-w-2xl text-center">
            <p className="text-xs font-semibold uppercase tracking-[0.25em] text-cyan-400">
              Features
            </p>
            <h2 className="mt-3 text-3xl font-bold tracking-tight text-slate-100 sm:text-4xl">
              Everything you need to stay in the conversation
            </h2>
            <p className="mt-4 text-slate-400">
              Thoughtful messaging tools that help you reply faster, sound like yourself, and
              never miss a beat.
            </p>
          </div>

          <div className="mt-14 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {features.map((feature) => (
              <article
                key={feature.title}
                className="group relative overflow-hidden rounded-2xl border border-slate-800 bg-slate-900/60 p-6 transition-all duration-300 hover:-translate-y-1 hover:border-cyan-400/30 hover:bg-slate-900/90"
              >
                <div
                  className="pointer-events-none absolute -right-10 -top-10 size-32 rounded-full bg-cyan-500/10 opacity-0 blur-2xl transition-opacity duration-300 group-hover:opacity-100"
                  aria-hidden="true"
                />
                <div className="flex size-11 items-center justify-center rounded-xl border border-cyan-400/20 bg-cyan-400/10 text-cyan-300">
                  {createElement(feature.icon, { className: "size-5" })}
                </div>
                <h3 className="mt-5 text-base font-semibold text-slate-100">
                  {feature.title}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-400">
                  {feature.description}
                </p>
              </article>
            ))}
          </div>
        </section>

        {/* HOW IT WORKS */}
        <section
          id="how-it-works"
          className="relative mx-auto max-w-6xl scroll-mt-20 px-4 py-16 sm:px-6 lg:py-20"
        >
          <div className="mx-auto max-w-2xl text-center">
            <p className="text-xs font-semibold uppercase tracking-[0.25em] text-cyan-400">
              How it works
            </p>
            <h2 className="mt-3 text-3xl font-bold tracking-tight text-slate-100 sm:text-4xl">
              From signup to smart replies in minutes
            </h2>
          </div>

          <div className="mt-12 grid gap-6 md:grid-cols-3">
            {steps.map((item) => (
              <div
                key={item.step}
                className="relative rounded-2xl border border-slate-800 bg-slate-900/50 p-6"
              >
                <div className="flex items-center justify-between">
                  <div className="flex size-11 items-center justify-center rounded-xl border border-cyan-400/20 bg-cyan-400/10 text-cyan-300">
                    {createElement(item.icon, { className: "size-5" })}
                  </div>
                  <span className="text-3xl font-extrabold tracking-tight text-slate-800">
                    {item.step}
                  </span>
                </div>
                <h3 className="mt-5 text-lg font-semibold text-slate-100">{item.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-400">{item.description}</p>
              </div>
            ))}
          </div>
        </section>

        {/* SECURITY */}
        <section id="security" className="relative mx-auto max-w-6xl scroll-mt-20 px-4 py-16 sm:px-6">
          <div className="overflow-hidden rounded-3xl border border-slate-800 bg-slate-900/50 px-6 py-10 sm:px-10 lg:px-12">
            <div className="grid items-center gap-10 lg:grid-cols-2">
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.25em] text-cyan-400">
                  Private by design
                </p>
                <h2 className="mt-3 text-3xl font-bold tracking-tight text-slate-100 sm:text-4xl">
                  Your conversations stay yours
                </h2>
                <p className="mt-4 leading-relaxed text-slate-400">
                  Security isn&apos;t an afterthought. Every request is screened before it reaches
                  your chats, and your account is protected from the first signup.
                </p>

                <ul className="mt-6 grid gap-3 sm:grid-cols-2">
                  {trustPoints.map((point) => (
                    <li key={point} className="flex items-center gap-2 text-sm text-slate-300">
                      <span className="flex size-5 shrink-0 items-center justify-center rounded-full bg-cyan-400/10">
                        <Check className="size-3.5 text-cyan-300" />
                      </span>
                      {point}
                    </li>
                  ))}
                </ul>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="rounded-2xl border border-slate-800 bg-slate-950/50 p-5">
                  <ShieldCheck className="size-6 text-cyan-300" />
                  <p className="mt-3 text-sm font-semibold text-slate-100">Arcjet shield</p>
                  <p className="mt-1 text-xs leading-relaxed text-slate-500">
                    Blocks common web attacks and abusive traffic.
                  </p>
                </div>
                <div className="rounded-2xl border border-slate-800 bg-slate-950/50 p-5">
                  <MailCheck className="size-6 text-cyan-300" />
                  <p className="mt-3 text-sm font-semibold text-slate-100">Verified signup</p>
                  <p className="mt-1 text-xs leading-relaxed text-slate-500">
                    6-digit codes expire in 10 minutes and work once.
                  </p>
                </div>
                <div className="rounded-2xl border border-slate-800 bg-slate-950/50 p-5">
                  <Zap className="size-6 text-cyan-300" />
                  <p className="mt-3 text-sm font-semibold text-slate-100">Rate limiting</p>
                  <p className="mt-1 text-xs leading-relaxed text-slate-500">
                    Sliding-window limits keep the API responsive.
                  </p>
                </div>
                <div className="rounded-2xl border border-slate-800 bg-slate-950/50 p-5">
                  <Bot className="size-6 text-cyan-300" />
                  <p className="mt-3 text-sm font-semibold text-slate-100">Bot detection</p>
                  <p className="mt-1 text-xs leading-relaxed text-slate-500">
                    Automated abuse is stopped while crawlers pass.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* TECH STRIP */}
        <section className="relative mx-auto max-w-6xl px-4 pb-16 sm:px-6">
          <p className="text-center text-xs font-semibold uppercase tracking-[0.25em] text-slate-500">
            Built with modern tools
          </p>
          <div className="mt-6 flex flex-wrap items-center justify-center gap-2.5">
            {techStack.map((tech) => (
              <span
                key={tech}
                className="rounded-full border border-slate-800 bg-slate-900/60 px-3.5 py-1.5 text-xs font-medium text-slate-400"
              >
                {tech}
              </span>
            ))}
          </div>
        </section>

        {/* FINAL CTA */}
        <section className="relative mx-auto max-w-6xl px-4 pb-20 sm:px-6 lg:pb-24">
          <div className="relative overflow-hidden rounded-3xl border border-cyan-400/20 bg-gradient-to-br from-cyan-500/15 via-slate-900 to-blue-600/10 px-6 py-14 text-center shadow-[0_0_80px_-20px_rgba(34,211,238,0.4)] sm:px-12">
            <div
              className="pointer-events-none absolute -left-16 -top-16 size-56 rounded-full bg-cyan-500/20 blur-3xl"
              aria-hidden="true"
            />
            <div
              className="pointer-events-none absolute -bottom-16 -right-16 size-56 rounded-full bg-blue-500/20 blur-3xl"
              aria-hidden="true"
            />

            <h2 className="relative text-3xl font-bold tracking-tight text-slate-100 sm:text-4xl">
              Ready to take your cue?
            </h2>
            <p className="relative mx-auto mt-4 max-w-xl text-slate-400">
              Join CueChat and never stare at a blinking cursor again. Smart replies, real-time
              chat and auto-reply are waiting.
            </p>

            <div className="relative mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
              <Link
                to={authUser ? "/chat" : "/signup"}
                className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-cyan-500 px-6 py-3 font-medium text-white shadow-lg shadow-cyan-500/25 transition-all hover:-translate-y-0.5 hover:bg-cyan-600 focus:outline-none focus:ring-2 focus:ring-cyan-500 focus:ring-offset-2 focus:ring-offset-slate-900 sm:w-auto"
              >
                {authUser ? "Open CueChat" : "Create your free account"}
                <ArrowRight className="size-4" />
              </Link>
              {!authUser && (
                <Link
                  to="/login"
                  className="inline-flex w-full items-center justify-center rounded-xl border border-slate-700 bg-slate-900/60 px-6 py-3 font-medium text-slate-200 transition-colors hover:border-cyan-400/30 hover:bg-slate-800/80 hover:text-white focus:outline-none focus:ring-2 focus:ring-cyan-500 sm:w-auto"
                >
                  I already have an account
                </Link>
              )}
            </div>
          </div>
        </section>
      </main>

      {/* FOOTER */}
      <footer className="relative border-t border-slate-800/70 bg-slate-950/40">
        <div className="mx-auto flex max-w-6xl flex-col items-center gap-6 px-4 py-10 sm:px-6 md:flex-row md:justify-between">
          <div className="flex flex-col items-center gap-2 md:items-start">
            <BrandLogo compact />
            <p className="text-xs text-slate-500">Cue the conversation.</p>
          </div>

          <nav className="flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-sm text-slate-400">
            <a href="#features" className="transition-colors hover:text-cyan-300">
              Features
            </a>
            <a href="#how-it-works" className="transition-colors hover:text-cyan-300">
              How it works
            </a>
            <a href="#security" className="transition-colors hover:text-cyan-300">
              Security
            </a>
            {authUser ? (
              <Link to="/chat" className="transition-colors hover:text-cyan-300">
                Open CueChat
              </Link>
            ) : (
              <>
                <Link to="/login" className="transition-colors hover:text-cyan-300">
                  Log in
                </Link>
                <Link to="/signup" className="transition-colors hover:text-cyan-300">
                  Sign up
                </Link>
              </>
            )}
          </nav>
        </div>

        <div className="border-t border-slate-800/60 py-5 text-center text-xs text-slate-600">
          © {new Date().getFullYear()} CueChat. Built by Pramod Nimare.
        </div>
      </footer>
    </div>
  );
}

export default HomePage;
