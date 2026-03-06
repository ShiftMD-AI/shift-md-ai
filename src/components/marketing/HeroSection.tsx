import ScheduleMockup from "./ScheduleMockup";

const scrollTo = (id: string) => {
  document.getElementById(id)?.scrollIntoView({ behavior: "smooth" });
};

export default function HeroSection() {
  return (
    <section
      className="relative min-h-screen flex items-center pt-[60px] overflow-hidden"
      style={{ backgroundColor: "hsl(var(--mk-bg))" }}
    >
      {/* Background decorations */}
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          backgroundImage:
            "linear-gradient(hsl(224 40% 20% / 0.04) 1px, transparent 1px), linear-gradient(90deg, hsl(224 40% 20% / 0.04) 1px, transparent 1px)",
          backgroundSize: "48px 48px",
        }}
      />
      <div
        className="absolute -top-40 -right-40 w-[600px] h-[600px] rounded-full pointer-events-none"
        style={{ background: "radial-gradient(circle, hsl(174 84% 30% / 0.08), transparent 70%)" }}
      />

      <div className="relative mx-auto w-full max-w-[1140px] px-6 py-16">
        <div className="grid min-[900px]:grid-cols-2 gap-16 items-center">
          {/* Left — Copy */}
          <div>
            {/* Pill */}
            <div className="mk-fade-up inline-flex items-center gap-2 px-3 py-1.5 rounded-full border border-mk-teal/30 bg-mk-teal-pale text-mk-teal text-sm font-medium mb-6">
              <span className="mk-pulse-dot w-2 h-2 rounded-full bg-mk-teal" />
              The AI scheduler for urgent care
            </div>

            <h1
              className="mk-fade-up-1 font-extrabold leading-[1.08] tracking-[-0.025em] text-mk-navy mb-6"
              style={{ fontSize: "clamp(2.4rem, 5vw, 3.6rem)" }}
            >
              Your schedule has<br />
              <span className="text-mk-teal">47 rules.</span><br />
              AI knows all of them.
            </h1>

            <p className="mk-fade-up-2 text-[1.1rem] leading-[1.65] text-mk-body max-w-[460px] mb-8">
              Coverage minimums. On-call rotations. Preference conflicts. Leave banks. Recurring patterns. Custom clinic rules. Urgent care scheduling is a logistics problem humans shouldn't have to solve manually. ShiftMD AI handles all of it — automatically, every month.
            </p>

            <div className="mk-fade-up-3 flex flex-wrap gap-3 mb-8">
              <button
                onClick={() => scrollTo("pricing")}
                className="px-6 py-3 rounded-[0.625rem] bg-mk-teal text-white font-semibold hover:bg-mk-teal-bright transition-colors"
              >
                Let AI schedule your team →
              </button>
              <button
                onClick={() => scrollTo("how-it-works")}
                className="px-6 py-3 rounded-[0.625rem] border border-mk-border text-mk-navy font-semibold hover:bg-gray-50 transition-colors"
              >
                See how it works
              </button>
            </div>

            {/* Social proof */}
            <div className="mk-fade-up-4 flex items-center gap-3 flex-wrap">
              <div className="flex -space-x-2">
                {[
                  { initials: "SR", bg: "bg-mk-teal" },
                  { initials: "JL", bg: "bg-[hsl(262,52%,47%)]" },
                  { initials: "MK", bg: "bg-mk-navy-mid" },
                ].map((a) => (
                  <span
                    key={a.initials}
                    className={`inline-flex items-center justify-center w-8 h-8 rounded-full border-2 border-white text-white text-xs font-bold ${a.bg}`}
                  >
                    {a.initials}
                  </span>
                ))}
              </div>
              <span className="text-amber-400 text-sm tracking-wider">★★★★★</span>
              <span className="text-sm text-mk-muted">Trusted by urgent care teams across the Phoenix metro</span>
            </div>
          </div>

          {/* Right — Schedule Mockup (hidden on mobile) */}
          <div className="hidden min-[900px]:block">
            <ScheduleMockup />
          </div>
        </div>
      </div>
    </section>
  );
}
