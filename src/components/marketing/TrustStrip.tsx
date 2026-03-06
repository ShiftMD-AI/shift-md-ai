const items = [
  "No contracts, cancel anytime",
  "90-day free trial, no credit card",
  "Staff mobile app included",
  "Setup in under 30 minutes",
  "HIPAA-safe — no patient data",
];

export default function TrustStrip() {
  return (
    <section className="bg-mk-navy-dark py-5">
      <div className="mx-auto max-w-[1140px] px-6 flex flex-wrap justify-center gap-x-8 gap-y-3">
        {items.map((item) => (
          <div key={item} className="flex items-center gap-2 text-sm text-white/80">
            <span className="text-mk-teal">✓</span>
            {item}
          </div>
        ))}
      </div>
    </section>
  );
}
