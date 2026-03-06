const rows = [
  {
    feature: "Monthly cost (10 providers)",
    vals: [
      { text: "$79/mo", type: "badge" },
      { text: "~$300–500/mo*", type: "text" },
      { text: "$500–1,000+/mo*", type: "text" },
      { text: "~$37/mo", type: "text" },
      { text: "~$20–50/mo", type: "text" },
    ],
  },
  {
    feature: "AI builds complete schedule automatically",
    vals: ["yes", "no", "no", "no", "no"],
  },
  {
    feature: "Self-serve signup, no sales call required",
    vals: ["yes", "no", "no", "no", "yes"],
  },
  {
    feature: "Full team schedule visible on mobile",
    vals: ["yes", "no", "yes", "yes", "yes"],
  },
  {
    feature: "On-call shifts with overnight & fair rotation",
    vals: ["yes", "yes", "yes", "yes", "no"],
  },
  {
    feature: "PTO / Sick / CME leave bank tracking",
    vals: ["yes", "no", "partial", "no", "no"],
  },
  {
    feature: "Custom rules in plain language",
    vals: ["yes", "limited", "yes", "limited", "no"],
  },
  {
    feature: "No annual contract required",
    vals: ["yes", "no", "no", "no", "yes"],
  },
  {
    feature: "Healthcare-specific (not a generic tool)",
    vals: ["yes", "yes", "yes", "yes", "no"],
  },
];

const cols = ["ShiftMD", "Intrigma", "QGenda", "Amion", "Deputy / WIW"];

function Cell({ val }: { val: string | { text: string; type: string } }) {
  if (typeof val === "object") {
    if (val.type === "badge")
      return <span className="inline-block px-2 py-0.5 rounded-full bg-mk-teal/20 text-mk-teal-muted font-mono font-bold text-xs">{val.text}</span>;
    return <span className="text-white/60 text-xs">{val.text}</span>;
  }
  if (val === "yes") return <span className="text-mk-teal-muted font-bold">✓</span>;
  if (val === "no") return <span className="text-mk-navy-light">✗</span>;
  return <span className="text-amber-400 italic text-xs">{val}</span>;
}

export default function ComparisonSection() {
  return (
    <section id="compare" className="py-24 bg-mk-navy">
      <div className="mx-auto max-w-[1140px] px-6">
        <div className="text-center max-w-2xl mx-auto mb-12">
          <p className="text-sm font-semibold uppercase tracking-wider text-mk-teal-muted mb-3">How we compare</p>
          <h2 className="text-3xl font-bold tracking-[-0.025em] text-white mb-4">
            ShiftMD is the only one that actually does the work.
          </h2>
          <p className="text-white/55 leading-relaxed">
            Every other tool gives you a better interface for a human to schedule manually. ShiftMD replaces that human step with AI.
          </p>
        </div>

        <div className="overflow-x-auto -mx-6 px-6">
          <table className="w-full min-w-[700px] bg-mk-navy-dark border border-white/10 rounded-[0.625rem] overflow-hidden text-sm">
            <thead>
              <tr className="border-b border-white/10">
                <th className="text-left px-4 py-3 text-white/50 font-medium">Feature</th>
                {cols.map((c, i) => (
                  <th
                    key={c}
                    className={`px-4 py-3 text-center font-semibold ${
                      i === 0 ? "text-mk-teal bg-mk-teal/10" : "text-white/60"
                    }`}
                  >
                    {c}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map((r, ri) => (
                <tr key={ri} className="border-b border-white/5 last:border-0">
                  <td className="px-4 py-3 text-white/80 font-medium">{r.feature}</td>
                  {(Array.isArray(r.vals) ? r.vals : []).map((v, vi) => (
                    <td
                      key={vi}
                      className={`px-4 py-3 text-center ${vi === 0 ? "bg-mk-teal/10" : ""}`}
                    >
                      <Cell val={v} />
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <p className="text-center text-white/25 text-xs mt-4">
          * Intrigma and QGenda pricing not publicly listed. Estimates based on market research. Amion focused on physician on-call, different use case.
        </p>
      </div>
    </section>
  );
}
