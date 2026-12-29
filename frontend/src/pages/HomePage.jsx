import { Link } from "react-router";
import { ArrowRight } from "lucide-react";
import BrandLogo from "../components/BrandLogo";
import useAuthStore from "../store/useAuthStore";

const highlights = [
  { full: "Real-time messages & presence", short: "Real-time chat" },
  { full: "Reply ideas on tap", short: "Reply ideas" },
  { full: "Photos & translation", short: "Photos & translation" },
  { full: "Auto-reply when you're away", short: "Auto-reply" },
  { full: "Email-verified accounts", short: "Email verified" },
];

function HomePage() {
  const { authUser } = useAuthStore();

  const primaryCta = authUser
    ? { to: "/chat", label: "Open CueChat" }
    : { to: "/signup", label: "Start chatting" };

  return (
    <div className="home-page home-surface relative z-10 text-[#f3ede2]">
      <div
        className="home-grain pointer-events-none fixed inset-0 z-30 opacity-30 mix-blend-overlay"
        aria-hidden="true"
      />

      {/* NAVBAR */}
      <header className="relative z-40 shrink-0 border-b border-white/[0.08] bg-[#0c1828]/85 backdrop-blur-md">
        <div className="mx-auto flex h-14 max-w-[1180px] items-center justify-between px-4 sm:h-16 sm:px-6 lg:h-[68px]">
          <Link to="/" aria-label="CueChat home" className="flex items-center">
            <BrandLogo compact />
          </Link>

          <div className="flex items-center gap-1 sm:gap-4">
            {authUser ? (
              <Link
                to="/chat"
                className="inline-flex items-center gap-1.5 rounded-[9px] bg-cyan-400 px-3 py-2.5 text-sm font-bold tracking-[-0.01em] text-[#06212b] transition-colors hover:bg-cyan-300 focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300 focus-visible:ring-offset-2 focus-visible:ring-offset-[#0c1828] sm:px-4"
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
                  className="inline-flex items-center gap-1.5 rounded-[9px] bg-cyan-400 px-3 py-2.5 text-sm font-bold tracking-[-0.01em] text-[#06212b] transition-colors hover:bg-cyan-300 focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300 focus-visible:ring-offset-2 focus-visible:ring-offset-[#0c1828] sm:px-4"
                >
                  Start cue
                  <ArrowRight className="hidden size-4 sm:block" />
                </Link>
              </>
            )}
          </div>
        </div>
      </header>

      <main className="home-main relative z-10">
        {/* HERO */}
        <section className="home-hero">
          <div className="home-copy text-left">
            <p className="home-kicker font-hand inline-block -rotate-[1.5deg] text-[#67e8f9]">
              no overthinking
            </p>

            <h1 className="home-title">
              Cue the
              <br />
              <span className="relative inline-block">
                conversation.
                <svg
                  className="absolute -bottom-1.5 left-0.5 h-3 w-[102%] overflow-visible sm:-bottom-2.5 sm:h-4 lg:-bottom-3 lg:h-[18px]"
                  viewBox="0 0 200 18"
                  preserveAspectRatio="none"
                  fill="none"
                  aria-hidden="true"
                >
                  <path
                    d="M4 11 C 40 3, 74 16, 110 8 S 166 12, 196 5"
                    stroke="#22d3ee"
                    strokeWidth="5"
                    strokeLinecap="round"
                    vectorEffect="non-scaling-stroke"
                  />
                </svg>
              </span>
            </h1>

            <p className="home-lead">
              A small chat app made by one person who thinks messaging should feel personal
              again. Real-time messages, photos, and AI reply ideas — only when you ask.
            </p>

            <div className="home-actions">
              <Link
                to={primaryCta.to}
                className="home-btn-primary focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300 focus-visible:ring-offset-2 focus-visible:ring-offset-[#0c1828]"
              >
                {primaryCta.label}
                <ArrowRight className="size-4" />
              </Link>
            </div>

            <div className="home-maker">
              <img src="/logo.png" width="38" height="38" alt="" loading="lazy" />
              <p>
                <strong className="font-semibold text-[#dfe6ec]">
                  Made by Pramod Nimare.
                </strong>{" "}
                No growth team, no ads, no clutter — just a chat app that helps you say the
                right thing.
              </p>
            </div>
          </div>

          <div className="home-art">
            <img
              src="/home-notebook-doodle.webp"
              width="1000"
              height="1250"
              alt="Gel-pen notebook doodle of two friends smiling at a phone, with speech bubbles reading 8pm? and I'm in!"
              fetchPriority="high"
              decoding="async"
            />
          </div>
        </section>

        {/* FACTS */}
        <section
          id="features"
          aria-labelledby="features-heading"
          className="home-facts relative z-10 scroll-mt-20"
        >
          <h2 id="features-heading" className="sr-only">
            Features
          </h2>
          <ul className="home-facts-inner">
            {highlights.map((item) => (
              <li key={item.full} className="flex items-center gap-2">
                <span className="size-[5px] shrink-0 rounded-full bg-cyan-400" aria-hidden="true" />
                <span className="sm:hidden">{item.short}</span>
                <span className="hidden sm:inline">{item.full}</span>
              </li>
            ))}
          </ul>
        </section>
      </main>
    </div>
  );
}

export default HomePage;
