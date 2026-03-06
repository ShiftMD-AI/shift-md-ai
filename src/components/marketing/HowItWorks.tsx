const steps = [
  {
    num: "01",
    title: "Encode your clinic's rules",
    body: "Enter shift types, coverage minimums, and custom logic in plain language. 'No provider works more than 3 days in a row.' Done once. Enforced forever.",
  },
  {
    num: "02",
    title: "Staff submit their variables",
    body: "Each provider logs available days, blackouts, shift preferences, and leave requests from their phone. AI collects every input — no coordinator needed.",
  },
  {
    num: "03",
    title: "AI solves the whole thing",
    body: "One button. Every constraint evaluated simultaneously. A complete, conflict-free, coverage-compliant schedule in under 60 seconds.",
  },
  {
    num: "04",
    title: "You approve. Not build.",
    body: "Review the output. Adjust anything. Publish. Staff notified instantly. Your role is editor, not architect — 20 minutes instead of a full day.",
  },
];

export default function HowItWorks() {
  return (
    <section id="how-it-works" className="py-24 bg-mk-navy-dark">
      <div className="mx-auto max-w-[1140px] px-6">
        <div className="text-center max-w-2xl mx-auto mb-16">
          <p className="text-sm font-semibold uppercase tracking-wider text-mk-teal-muted mb-3">How it works</p>
          <h2 className="text-3xl font-bold tracking-[-0.025em] text-white mb-4">
            Feed it the variables. AI solves the puzzle.
          </h2>
          <p className="text-white/55 leading-relaxed">
            ShiftMD doesn't give you better tools to schedule manually. It removes you from the logic layer entirely.
          </p>
        </div>

        <div className="relative">
          {/* Connecting line — desktop only */}
          <div className="hidden min-[900px]:block absolute top-[22px] left-[calc(12.5%+22px)] right-[calc(12.5%+22px)] h-0.5 bg-mk-teal/30" />

          <div className="grid min-[560px]:grid-cols-2 min-[900px]:grid-cols-4 gap-10 min-[900px]:gap-6">
            {steps.map((s) => (
              <div key={s.num} className="text-center relative">
                <div className="mx-auto w-11 h-11 rounded-full bg-mk-teal flex items-center justify-center font-mono text-white text-sm font-bold mb-4 relative z-10">
                  {s.num}
                </div>
                <h3 className="text-white font-bold mb-2">{s.title}</h3>
                <p className="text-white/55 text-sm leading-relaxed">{s.body}</p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
