import { Link } from "react-router";
import { ArrowRight } from "lucide-react";
import BrandLogo from "../components/BrandLogo";
import useAuthStore from "../store/useAuthStore";

const highlights = [
  {
    number: "01",
    title: "Reply when you're ready",
    description:
      "Tap once for three reply ideas based on the conversation — then make them sound like you.",
  },
  {
    number: "02",
    title: "Stay close, simply",
    description:
      "Real-time messages, photo sharing and live online presence. Nothing extra to install.",
  },
  {
    number: "03",
    title: "Step away sometimes",
    description:
      "Turn on auto-reply when you're offline, and translate any message in a tap.",
  },
];

function HomePage() {
  const { authUser } = useAuthStore();

  const primaryCta = authUser
    ? { to: "/chat", label: "Open CueChat" }
    : { to: "/signup", label: "Start chatting free" };

  return (
    <div className="home-surface relative z-10 flex min-h-screen flex-col overflow-x-hidden text-[#f3ede2]">
      <div
        className="home-grain pointer-events-none fixed inset-0 z-30 opacity-30 mix-blend-overlay"
        aria-hidden="true"
      />

      {/* NAVBAR */}
      <header className="sticky top-0 z-40 border-b border-white/[0.08] bg-[#0c1827]/85 backdrop-blur-md">
        <div className="mx-auto flex h-[72px] max-w-[1180px] items-center justify-between px-4 sm:px-6">
          <Link to="/" aria-label="CueChat home" className="flex items-center">
            <BrandLogo compact />
          </Link>

          <nav className="hidden items-center gap-8 text-[15px] text-[#aebccb] md:flex">
            <a href="#features" className="transition-colors hover:text-[#f5efe4]">
              Features
            </a>
          </nav>

          <div className="flex items-center gap-1 sm:gap-4">
            {authUser ? (
              <Link
                to="/chat"
                className="inline-flex items-center gap-1.5 rounded-[10px] bg-cyan-400 px-3 py-2.5 text-sm font-bold text-[#06212b] transition-colors hover:bg-cyan-300 focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300 focus-visible:ring-offset-2 focus-visible:ring-offset-[#0a1524] sm:px-4"
              >
                Open CueChat
                <ArrowRight className="hidden size-4 sm:block" />
              </Link>
            ) : (
              <>
                <Link
                  to="/login"
                  className="rounded-lg px-2 py-2 text-sm font-medium text-[#dbe3ea] transition-colors hover:bg-white/[0.06] hover:text-white sm:px-3"
                >
                  Log in
                </Link>
                <Link
                  to="/signup"
                  className="inline-flex items-center gap-1.5 rounded-[10px] bg-cyan-400 px-3 py-2.5 text-sm font-bold text-[#06212b] transition-colors hover:bg-cyan-300 focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300 focus-visible:ring-offset-2 focus-visible:ring-offset-[#0a1524] sm:px-4"
                >
                  Get started
                  <ArrowRight className="hidden size-4 sm:block" />
                </Link>
              </>
            )}
          </div>
        </div>
      </header>

      <main className="relative z-10 flex-1">
        {/* HERO */}
        <section className="relative">
          <div className="mx-auto grid w-full max-w-[1180px] items-center gap-12 px-4 pb-14 pt-12 sm:px-6 lg:grid-cols-[1fr_520px] lg:gap-[76px] lg:pb-16 lg:pt-[58px]">
            <div className="text-left">
              <p className="font-hand mb-5 inline-block -rotate-[1.6deg] text-lg leading-none text-[#f08a6a] sm:text-xl">
                a calmer place to chat
              </p>

              <h1 className="text-[52px] font-extrabold leading-[0.99] tracking-[-0.04em] text-[#f5efe4] sm:text-6xl lg:text-[78px]">
                Say it
                <br />
                <span className="relative inline-block">
                  on cue.
                  <svg
                    className="absolute -bottom-2 left-0.5 h-4 w-[102%] overflow-visible sm:-bottom-3 sm:h-5"
                    viewBox="0 0 300 20"
                    preserveAspectRatio="none"
                    fill="none"
                    aria-hidden="true"
                  >
                    <path
                      d="M4 12 C 52 3, 98 17, 146 8 S 238 12, 296 5"
                      stroke="#f08a6a"
                      strokeWidth="5"
                      strokeLinecap="round"
                      vectorEffect="non-scaling-stroke"
                    />
                  </svg>
                </span>
              </h1>

              <p className="mt-8 max-w-[520px] text-base leading-[1.65] text-[#a9b8c8] sm:text-[18.5px]">
                CueChat keeps the good parts of messaging — real-time chats, photos, and a
                little AI help when you need it — and leaves out the noise.
              </p>

              <div className="mt-8 flex flex-col items-stretch gap-3 sm:flex-row sm:items-center">
                <Link
                  to={primaryCta.to}
                  className="inline-flex items-center justify-center gap-2 rounded-[10px] bg-cyan-400 px-6 py-3.5 text-[15.5px] font-bold tracking-[-0.01em] text-[#06212b] transition-colors hover:bg-cyan-300 focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300 focus-visible:ring-offset-2 focus-visible:ring-offset-[#0a1524]"
                >
                  {primaryCta.label}
                  <ArrowRight className="size-4" />
                </Link>
                <a
                  href="#features"
                  className="inline-flex items-center justify-center rounded-[10px] border border-white/[0.17] px-6 py-3.5 text-[15.5px] font-semibold text-[#e9e2d7] transition-colors hover:border-white/30 hover:bg-white/[0.04] focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300"
                >
                  See what&apos;s inside
                </a>
              </div>

              <p className="mt-6 text-[13.5px] text-[#7f92a5]">
                Free to use <span className="mx-2 opacity-50">·</span> Email-verified signup{" "}
                <span className="mx-2 opacity-50">·</span> No download
              </p>
            </div>

            <div className="relative mx-auto w-full max-w-[520px] lg:mx-0">
              <img
                src="/home-memory-wall.webp"
                width="1000"
                height="1250"
                alt="Taped-up polaroids of friends chatting on CueChat, with a sticky note that says: say it on cue."
                className="block w-full rotate-[0.7deg] rounded-[26px] shadow-[0_34px_80px_rgba(0,0,0,0.55),0_0_0_1px_rgba(255,255,255,0.07)]"
                fetchPriority="high"
                decoding="async"
              />
            </div>
          </div>
        </section>

        {/* FEATURES */}
        <section
          id="features"
          aria-labelledby="features-heading"
          className="relative mx-auto w-full max-w-[1180px] scroll-mt-24 px-4 pb-16 sm:px-6 lg:pb-20"
        >
          <h2 id="features-heading" className="sr-only">
            Features
          </h2>
          <div className="grid gap-8 border-t border-white/10 pt-7 md:grid-cols-3 md:gap-12">
            {highlights.map((item) => (
              <div key={item.number}>
                <span className="text-xs font-bold tracking-[0.14em] text-cyan-300">
                  {item.number}
                </span>
                <h3 className="mt-2 text-base font-semibold tracking-[-0.01em] text-[#ede7dc]">
                  {item.title}
                </h3>
                <p className="mt-1.5 text-sm leading-relaxed text-[#8fa2b5]">
                  {item.description}
                </p>
              </div>
            ))}
          </div>
        </section>
      </main>

      {/* FOOTER */}
      <footer className="relative z-10 border-t border-white/[0.08]">
        <div className="mx-auto flex max-w-[1180px] flex-col items-center gap-5 px-4 py-8 text-center sm:flex-row sm:justify-between sm:px-6 sm:text-left">
          <div className="flex flex-col items-center gap-1.5 sm:items-start">
            <BrandLogo compact />
            <p className="text-xs text-[#7f92a5]">Say it on cue.</p>
          </div>

          <nav className="flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-sm text-[#9fb0c0]">
            <a href="#features" className="transition-colors hover:text-[#f5efe4]">
              Features
            </a>
            {authUser ? (
              <Link to="/chat" className="transition-colors hover:text-[#f5efe4]">
                Open CueChat
              </Link>
            ) : (
              <>
                <Link to="/login" className="transition-colors hover:text-[#f5efe4]">
                  Log in
                </Link>
                <Link to="/signup" className="transition-colors hover:text-[#f5efe4]">
                  Sign up
                </Link>
              </>
            )}
          </nav>
        </div>

        <div className="border-t border-white/[0.06] px-4 py-4 text-center text-xs text-[#6f8295]">
          © {new Date().getFullYear()} CueChat. Built by Pramod Nimare.
        </div>
      </footer>
    </div>
  );
}

export default HomePage;
