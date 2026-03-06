const faqs = [
  {
    q: "Is there really no credit card required for the trial?",
    a: "Correct. Sign up with just your name, email, and clinic info. You get full access for 90 days at no cost. We'll ask for a card before day 91 if you want to continue — but you'll never be charged without knowing about it.",
  },
  {
    q: "How long does setup take?",
    a: "Most clinics are fully configured and running their first generated schedule within 30 minutes. You'll enter your shift types, coverage minimums, and team roster — then open availability for your first month.",
  },
  {
    q: "Does the AI actually do the whole schedule, or does a human still have to build it?",
    a: "The AI generates a complete, publishable schedule from your availability data. Your scheduler becomes an editor — they review, make minor tweaks, and hit publish. That's 20 minutes instead of 8 hours.",
  },
  {
    q: "We're on Intrigma right now. How hard is it to switch?",
    a: "Very straightforward. We import your roster and shift structure in minutes. Most clinics run a parallel month — Intrigma and ShiftMD side by side — before fully switching. Your data stays yours if you ever leave.",
  },
  {
    q: "Is ShiftMD HIPAA compliant?",
    a: "ShiftMD only handles staff scheduling data — names, shift preferences, availability, and leave balances. No patient records. No PHI. This means HIPAA is not applicable, but your staff data is encrypted and secure.",
  },
  {
    q: "What if the AI generates a schedule I don't like?",
    a: "You're always in control. Drag and drop to adjust any shift. You can also refine your clinic rules or staff preferences and regenerate in seconds. Think of it as a strong first draft that you approve — not a black box.",
  },
  {
    q: "Can staff actually see the full team schedule, not just their own?",
    a: "Yes. Every provider on your team can see the complete schedule from the mobile app — filtered by role or date. This is a deliberate gap in Intrigma (which only shows your own schedule on mobile). We fixed that.",
  },
  {
    q: "What happens to our data if we cancel?",
    a: "You own your data. You can export everything — schedules, rosters, leave balances — to CSV at any time. If you cancel, we retain nothing after 30 days and send you a deletion confirmation.",
  },
];

export default function FaqSection() {
  return (
    <section id="faq" className="py-24" style={{ backgroundColor: "hsl(210, 20%, 96%)" }}>
      <div className="mx-auto max-w-[1140px] px-6">
        <div className="text-center max-w-2xl mx-auto mb-14">
          <p className="text-sm font-semibold uppercase tracking-wider text-mk-teal mb-3">Common questions</p>
          <h2 className="text-3xl font-bold tracking-[-0.025em] text-mk-navy">Everything you need to know.</h2>
        </div>

        <div className="grid min-[900px]:grid-cols-2 gap-4">
          {faqs.map((f) => (
            <div key={f.q} className="bg-white border border-mk-border rounded-[0.625rem] p-6">
              <div className="flex gap-3 mb-3">
                <span className="shrink-0 w-6 h-6 rounded bg-mk-teal-pale text-mk-teal text-xs font-mono font-bold flex items-center justify-center">
                  Q
                </span>
                <h3 className="text-mk-navy font-bold text-[0.92rem] leading-snug">{f.q}</h3>
              </div>
              <p className="text-sm text-mk-body leading-relaxed pl-9">{f.a}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
