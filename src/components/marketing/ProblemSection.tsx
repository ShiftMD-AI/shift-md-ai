const cards = [
  {
    accent: "bg-mk-red",
    iconBg: "bg-red-50",
    icon: "🧩",
    title: "Too many variables for any human to hold at once.",
    body: "Availability windows, blackout dates, preference conflicts, on-call rotations, consecutive-day limits, seniority rules, leave balances, coverage minimums — by shift, by day, for every provider. A single month has thousands of possible wrong answers.",
    stat: "→ AI evaluates every constraint simultaneously",
    statColor: "text-mk-red",
  },
  {
    accent: "bg-amber-500",
    iconBg: "bg-amber-50",
    icon: "🔁",
    title: "Every change breaks something else downstream.",
    body: "One provider calls out sick. Now three other shifts need to change. Those changes violate two other preferences. The cascade takes an hour to untangle. Then it happens again next week. AI resolves the whole chain in seconds.",
    stat: "→ Conflict resolution handled automatically",
    statColor: "text-amber-600",
  },
  {
    accent: "bg-blue-500",
    iconBg: "bg-blue-50",
    icon: "🧠",
    title: "Institutional knowledge lives in one person's head.",
    body: "'Dr. Patel never works the day after call.' 'Sarah gets every other Friday off per her contract.' 'Don't schedule two new MAs on the same evening.' When your scheduler leaves, all of that disappears. AI remembers everything.",
    stat: "→ Encode your rules once. AI enforces them forever.",
    statColor: "text-blue-600",
  },
];

export default function ProblemSection() {
  return (
    <section id="problem" className="py-24" style={{ backgroundColor: "hsl(210, 20%, 96%)" }}>
      <div className="mx-auto max-w-[1140px] px-6">
        <div className="text-center max-w-2xl mx-auto mb-16">
          <p className="text-sm font-semibold uppercase tracking-wider text-mk-teal mb-3">Why manual scheduling fails</p>
          <h2 className="text-3xl font-bold tracking-[-0.025em] text-mk-navy mb-4">
            Urgent care scheduling isn't a time problem. It's a logic problem.
          </h2>
          <p className="text-mk-body leading-relaxed">
            You're not slow. The problem is genuinely hard. Every month is a constraint satisfaction puzzle with dozens of variables — and the stakes are real coverage gaps, burned-out staff, and people quitting.
          </p>
        </div>

        <div className="grid min-[900px]:grid-cols-3 gap-6">
          {cards.map((c) => (
            <div
              key={c.title}
              className="bg-white border border-mk-border rounded-[0.625rem] overflow-hidden hover:-translate-y-1 hover:shadow-lg transition-all group"
            >
              <div className={`h-[3px] ${c.accent}`} />
              <div className="p-6">
                <div className={`w-10 h-10 rounded-[0.625rem] ${c.iconBg} flex items-center justify-center text-lg mb-4`}>
                  {c.icon}
                </div>
                <h3 className="text-mk-navy font-bold mb-3 leading-snug">{c.title}</h3>
                <p className="text-sm text-mk-body leading-relaxed mb-4">{c.body}</p>
                <p className={`text-sm font-mono font-medium ${c.statColor}`}>{c.stat}</p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
