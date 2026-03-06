const features = [
  {
    icon: "🤖",
    title: "AI Schedule Generation",
    body: "One click. AI evaluates every constraint simultaneously and outputs a complete, publishable monthly schedule. Not a draft. A solution.",
    tag: "Core AI",
  },
  {
    icon: "📞",
    title: "On-Call Logic",
    body: "AI tracks cumulative call load across pay periods and distributes fairly. Overnight spans work correctly. 'No work day after call' enforced automatically.",
    tag: "Urgent care specific",
  },
  {
    icon: "⚙️",
    title: "Custom Rules Engine",
    body: "Write up to 20 rules in plain language. 'Provider on call tomorrow is always first out.' AI encodes your institutional knowledge and applies it on every generation.",
    tag: "Institutional memory",
  },
  {
    icon: "🔁",
    title: "Conflict Resolution",
    body: "When constraints collide, AI resolves them in priority order and surfaces warnings — instead of silently producing a broken schedule or asking a human to untangle it.",
    tag: "No more cascades",
  },
  {
    icon: "🏖️",
    title: "Leave Bank Tracking",
    body: "PTO, sick, and CME balances tracked per provider. Time-off requests automatically deduct from the right bank. AI won't schedule on approved leave days.",
    tag: "Auto-enforced",
  },
  {
    icon: "🔄",
    title: "Recurring Rotation Patterns",
    body: "Providers define their rotation once — every 5th weekend with Friday off. AI calculates forward three months and pre-populates automatically.",
    tag: "Zero re-entry",
  },
  {
    icon: "📊",
    title: "Pay Period Reporting",
    body: "AI tracks shifts and hours against your pay period cadence. Coverage-by-period summaries and one-click CSV export for payroll — no manual tallying.",
    tag: "Payroll-ready",
  },
  {
    icon: "👥",
    title: "Full Team Visibility",
    body: "Every provider sees the complete team schedule on mobile — not just their own shifts. AI-generated coverage maps show gaps before they become problems.",
    tag: "Mobile-first",
  },
  {
    icon: "📱",
    title: "Real-Time Notifications",
    body: "Staff are notified the moment a schedule publishes or changes — with a reason attached. AI-triggered alerts mean nothing falls through the cracks.",
    tag: "Always current",
  },
];

export default function FeaturesSection() {
  return (
    <section id="features" className="py-24 bg-white">
      <div className="mx-auto max-w-[1140px] px-6">
        <div className="text-center max-w-2xl mx-auto mb-16">
          <p className="text-sm font-semibold uppercase tracking-wider text-mk-teal mb-3">What the AI handles</p>
          <h2 className="text-3xl font-bold tracking-[-0.025em] text-mk-navy mb-4">
            Every constraint urgent care actually has.
          </h2>
          <p className="text-mk-body leading-relaxed">
            Not a generic scheduling tool with a healthcare skin. Every feature exists because urgent care logistics demanded it.
          </p>
        </div>

        <div className="grid min-[560px]:grid-cols-2 min-[900px]:grid-cols-3 gap-5">
          {features.map((f) => (
            <div
              key={f.title}
              className="group border border-mk-border rounded-[0.625rem] p-5 bg-white hover:border-mk-teal/40 hover:shadow-md transition-all"
            >
              <div className="w-[38px] h-[38px] rounded-[0.625rem] bg-mk-teal-pale flex items-center justify-center text-base mb-3">
                {f.icon}
              </div>
              <h3 className="text-[0.92rem] font-bold text-mk-navy mb-2">{f.title}</h3>
              <p className="text-[0.82rem] text-mk-body leading-relaxed mb-3">{f.body}</p>
              <span className="inline-block text-[0.7rem] font-medium px-2 py-0.5 rounded-full bg-mk-teal/10 text-mk-teal">
                {f.tag}
              </span>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
