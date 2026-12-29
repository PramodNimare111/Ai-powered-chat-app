import { Link } from "react-router";
import { ArrowRight } from "lucide-react";
import BrandLogo, { BrandMark } from "../components/BrandLogo";
import useAuthStore from "../store/useAuthStore";

const littleThings = [
  { full: "messages land right away", short: "replies, instantly" },
  { full: "stuck? borrow a reply idea", short: "a nudge when stuck" },
  { full: "send photos, tap to translate", short: "photos + translate" },
  { full: "away? auto-reply covers you", short: "away? auto-reply" },
  { full: "real people only — email checked", short: "real people only" },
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

      {/* HEADER */}
      <header className="home-header">
        <div className="home-header-inner">
          <Link to="/" aria-label="CueChat home" className="flex shrink-0 items-center">
            <BrandLogo compact />
          </Link>

          <span className="home-header-aside font-hand" aria-hidden="true">
            small on purpose
          </span>

          <div className="flex shrink-0 items-center gap-1 sm:gap-4">
            {authUser ? (
              <Link
                to="/chat"
                className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-[9px] bg-cyan-400 px-3 py-2.5 text-sm font-bold tracking-[-0.01em] text-[#06212b] transition-colors hover:bg-cyan-300 focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300 focus-visible:ring-offset-2 focus-visible:ring-offset-[#0c1828] sm:px-4"
              >
                Open CueChat
                <ArrowRight className="hidden size-4 sm:block" />
              </Link>
            ) : (
              <>
                <Link
                  to="/login"
                  className="shrink-0 whitespace-nowrap rounded-lg px-2 py-2 text-sm font-medium text-[#dbe3ea] transition-colors hover:bg-white/[0.06] hover:text-white sm:px-3"
                >
                  Log in
                </Link>
                <Link
                  to="/signup"
                  className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-[9px] bg-cyan-400 px-3 py-2.5 text-sm font-bold tracking-[-0.01em] text-[#06212b] transition-colors hover:bg-cyan-300 focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300 focus-visible:ring-offset-2 focus-visible:ring-offset-[#0c1828] sm:px-4"
                >
                  Start cue
                  <ArrowRight className="hidden size-4 sm:block" />
                </Link>
              </>
            )}
          </div>
        </div>
      </header>

      <main className="home-main">
        <div className="home-collage">
          {/* PAPER NOTE */}
          <section className="home-note" aria-labelledby="home-heading">
            <span className="home-tape home-tape-note" aria-hidden="true" />

            <p className="home-kicker font-hand">
              <svg className="home-kicker-star" viewBox="0 0 16 16" fill="none" aria-hidden="true">
                <path
                  d="M8 1.6v12.8M2.6 4.6l10.8 6.8M13.4 4.6 2.6 11.4"
                  stroke="currentColor"
                  strokeWidth="1.5"
                  strokeLinecap="round"
                />
              </svg>
              no overthinking
            </p>

            <h1 id="home-heading" className="home-title">
              Cue the
              <br />
              <span className="home-title-mark">
                conversation.
                <svg
                  className="home-title-scribble"
                  viewBox="0 0 200 18"
                  preserveAspectRatio="none"
                  fill="none"
                  aria-hidden="true"
                >
                  <path
                    d="M4 11 C 40 3, 74 16, 110 8 S 166 12, 196 5"
                    stroke="#1fb6cf"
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
                className="home-btn-primary focus:outline-none focus-visible:ring-2 focus-visible:ring-[#0d6e86] focus-visible:ring-offset-2 focus-visible:ring-offset-[#f3ead8]"
              >
                {primaryCta.label}
                <ArrowRight className="size-4" />
              </Link>
              <span className="home-cta-aside font-hand" aria-hidden="true">
                <svg viewBox="0 0 34 22" fill="none">
                  <path
                    d="M31 4C23 16.5 12 17.5 4 12M10.5 6.5 3 12l8.5 4.5"
                    stroke="currentColor"
                    strokeWidth="1.6"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
                a minute, promise
              </span>
            </div>

            <div className="home-maker">
              <span className="home-maker-stamp" aria-hidden="true">
                <BrandMark />
              </span>
              <p>
                <span className="home-ps font-hand">P.S.</span>
                <strong>Made by Pramod Nimare.</strong> No growth team, no ads, no clutter —
                just a chat app that helps you say the right thing.
              </p>
            </div>
          </section>

          <div className="home-lower">
            {/* TAPED-IN SKETCH */}
            <figure className="home-sketch">
              <div className="home-sketch-frame">
                <span className="home-tape home-tape-sketch" aria-hidden="true" />
                <div className="home-sketch-img">
                  <img
                    src="/home-notebook-doodle.webp"
                    width="1000"
                    height="1250"
                    alt="Gel-pen notebook doodle of two friends smiling at a phone, with speech bubbles reading 8pm? and I'm in!"
                    fetchPriority="high"
                    decoding="async"
                  />
                </div>
                <figcaption className="home-sketch-caption font-hand">
                  the idea, roughly
                </figcaption>
              </div>
            </figure>

            {/* SCRIBBLED MARGIN NOTES */}
            <section
              id="features"
              aria-labelledby="features-heading"
              className="home-scraps"
            >
              <h2 id="features-heading" className="sr-only">
                Little things CueChat does
              </h2>
              <ul className="home-scraps-list">
                {littleThings.map((item, index) => (
                  <li key={item.full} className={`home-scrap home-scrap-${index + 1}`}>
                    <span className="home-scrap-short font-hand">{item.short}</span>
                    <span className="home-scrap-full font-hand">{item.full}</span>
                  </li>
                ))}
              </ul>
            </section>
          </div>
        </div>
      </main>
    </div>
  );
}

export default HomePage;
