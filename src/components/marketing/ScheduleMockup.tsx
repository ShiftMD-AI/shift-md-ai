const days = ["MON", "TUE", "WED", "THU", "FRI", "SAT", "SUN"];

const providers = [
  {
    name: "Dr. Patel",
    dotColor: "bg-mk-navy",
    shifts: ["AM", "AM", "OFF", "MID", "AM", "CALL", "OFF"],
    alt: false,
  },
  {
    name: "S. Rivera PA",
    dotColor: "bg-mk-teal",
    shifts: ["MID", "PTO", "PTO", "EVE", "MID", "OFF", "AM"],
    alt: true,
  },
  {
    name: "K. Okafor NP",
    dotColor: "bg-[hsl(262,52%,47%)]",
    shifts: ["OFF", "AM", "AM", "AM", "OFF", "EVE", "EVE"],
    alt: false,
  },
  {
    name: "T. Johnson MA",
    dotColor: "bg-[hsl(220,14%,46%)]",
    shifts: ["AM", "MID", "EVE", "OFF", "AM", "AM", "OFF"],
    alt: true,
  },
];

const coverage = [
  { val: "3/3", color: "text-green-600" },
  { val: "2/3", color: "text-amber-500" },
  { val: "3/3", color: "text-green-600" },
  { val: "3/3", color: "text-green-600" },
  { val: "3/3", color: "text-green-600" },
  { val: "1/3", color: "text-mk-red" },
  { val: "2/2", color: "text-green-600" },
];

const shiftStyle: Record<string, string> = {
  AM: "bg-[hsl(38,92%,50%,0.15)] text-[hsl(38,92%,40%)]",
  MID: "bg-[hsl(200,84%,50%,0.15)] text-[hsl(200,84%,40%)]",
  EVE: "bg-[hsl(239,68%,56%,0.15)] text-[hsl(239,68%,46%)]",
  CALL: "bg-[hsl(349,89%,60%,0.15)] text-[hsl(349,89%,50%)]",
  PTO: "bg-gray-100 text-gray-400",
  OFF: "bg-gray-50 text-transparent",
};

export default function ScheduleMockup() {
  return (
    <div className="mk-float-card relative rounded-[0.625rem] border border-mk-border bg-white shadow-xl overflow-hidden">
      {/* Scan line */}
      <div
        className="mk-scan-line pointer-events-none absolute left-0 right-0 h-8 z-10"
        style={{
          background: "linear-gradient(180deg, transparent, hsl(174 84% 30% / 0.08), transparent)",
        }}
      />

      {/* Header bar */}
      <div className="flex items-center justify-between px-3 py-2 bg-mk-navy-dark">
        <span className="font-mono text-[10px] text-white/70 tracking-wider">MAY 2026 · STAFF SCHEDULE</span>
        <span className="flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[10px] font-mono text-mk-teal-muted bg-mk-teal/25">
          <span className="mk-pulse-dot inline-block w-1.5 h-1.5 rounded-full bg-mk-teal-muted" />
          LIVE
        </span>
      </div>

      {/* Grid */}
      <div className="grid grid-cols-[auto_repeat(7,1fr)] text-[9px] leading-tight">
        {/* Day headers */}
        <div className="px-2 py-1.5 font-mono text-mk-muted border-b border-mk-border" />
        {days.map((d) => (
          <div
            key={d}
            className={`text-center py-1.5 font-mono font-medium border-b border-mk-border ${
              d === "SAT" || d === "SUN" ? "text-[hsl(349,89%,60%)]" : "text-mk-muted"
            }`}
          >
            {d}
          </div>
        ))}

        {/* Provider rows */}
        {providers.map((p) => (
          <>
            <div
              key={p.name}
              className={`flex items-center gap-1 px-2 py-2 whitespace-nowrap border-b border-mk-border ${
                p.alt ? "bg-gray-50/60" : ""
              }`}
            >
              <span className={`w-2 h-2 rounded-full ${p.dotColor} shrink-0`} />
              <span className="font-medium text-mk-navy truncate">{p.name}</span>
            </div>
            {p.shifts.map((s, i) => (
              <div
                key={`${p.name}-${i}`}
                className={`flex items-center justify-center py-2 border-b border-mk-border ${
                  p.alt ? "bg-gray-50/60" : ""
                }`}
              >
                {s !== "OFF" ? (
                  <span className={`px-1.5 py-0.5 rounded font-mono font-medium ${shiftStyle[s]}`}>
                    {s}
                  </span>
                ) : (
                  <span className="text-gray-300">—</span>
                )}
              </div>
            ))}
          </>
        ))}

        {/* Coverage row */}
        <div className="flex items-center px-2 py-2 font-mono font-medium text-mk-muted border-t-2 border-mk-border">
          COV
        </div>
        {coverage.map((c, i) => (
          <div key={i} className={`flex items-center justify-center py-2 font-mono font-semibold border-t-2 border-mk-border ${c.color}`}>
            {c.val}
          </div>
        ))}
      </div>

      {/* Floating status cards */}
      <div className="absolute -top-3 -right-3 bg-white border border-mk-border rounded-[0.625rem] shadow-lg px-3 py-2 flex items-center gap-2 z-20">
        <span className="font-mono text-lg font-bold text-mk-teal">60s</span>
        <span className="text-[11px] text-mk-muted">to generate</span>
      </div>
      <div className="absolute -bottom-3 -left-3 bg-mk-navy-dark border border-mk-border rounded-[0.625rem] shadow-lg px-3 py-2 flex items-center gap-2 z-20">
        <svg className="mk-spin w-4 h-4 text-mk-teal" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
          <path d="M12 2a10 10 0 0 1 10 10" strokeLinecap="round" />
        </svg>
        <span className="font-mono text-[11px] text-white/70">AI generating June schedule…</span>
      </div>
    </div>
  );
}
