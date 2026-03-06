const plans = [
  {
    name: "Small Clinic",
    price: "$49",
    perPerson: "~$9.80 per person",
    team: "1–5 providers",
    features: [
      "AI schedule generation",
      "Mobile app for all staff",
      "On-call management",
      "Leave bank tracking",
      "Push notifications",
    ],
    url: "https://buy.stripe.com/test_bJe7sLe0JecR8qIbLjaEE00",
    featured: false,
  },
  {
    name: "Growing Clinic",
    price: "$79",
    perPerson: "~$7.90 per person",
    team: "6–10 providers",
    features: [
      "Everything in Small",
      "Pay period reporting",
      "CSV payroll export",
      "Custom team rules (20)",
      "Rotation patterns",
    ],
    url: "https://buy.stripe.com/test_00w5kD9Kt0m1bCUaHfaEE01",
    featured: true,
  },
  {
    name: "Mid-Size",
    price: "$119",
    perPerson: "~$6–7 per person",
    team: "11–20 providers",
    features: [
      "Everything in Growing",
      "Master schedule view",
      "Role-based coverage map",
      "Priority support",
      "Dedicated onboarding call",
    ],
    url: "https://buy.stripe.com/test_cNidR9f4N4Ch8qI8z7aEE02",
    featured: false,
  },
  {
    name: "Large Group",
    price: "$169",
    perPerson: "~$4–8 per person",
    team: "21–40 providers",
    features: [
      "Everything in Mid-Size",
      "Multi-location support",
      "Bulk availability entry",
      "Advanced analytics",
      "White-glove onboarding",
    ],
    url: "https://buy.stripe.com/test_cNicN52i1ecRcGYcPnaEE03",
    featured: false,
  },
  {
    name: "Enterprise",
    price: "$219",
    perPerson: "~$4–5 per person",
    team: "41+ providers",
    features: [
      "Everything included",
      "Unlimited locations",
      "API access",
      "Custom integrations",
      "Dedicated account manager",
    ],
    url: "https://buy.stripe.com/test_8x2eVd9Ktb0F7mE7v3aEE04",
    featured: false,
  },
];

export default function PricingSection() {
  return (
    <section id="pricing" className="py-24 bg-mk-navy-dark">
      <div className="mx-auto max-w-[1140px] px-6">
        <div className="text-center max-w-2xl mx-auto mb-14">
          <p className="text-sm font-semibold uppercase tracking-wider text-mk-teal-muted mb-3">Pricing</p>
          <h2 className="text-3xl font-bold tracking-[-0.025em] text-white mb-4">
            Less than what you pay a scheduler to do it manually.
          </h2>
          <p className="text-white/55 leading-relaxed">
            One flat rate by team size. No per-user math. No contracts. The bigger your clinic, the cheaper it gets per person.
          </p>
        </div>

        <div className="grid min-[560px]:grid-cols-2 min-[900px]:grid-cols-5 gap-4">
          {plans.map((p) => (
            <div
              key={p.name}
              className={`relative rounded-[0.625rem] p-5 flex flex-col transition-all hover:-translate-y-1 hover:shadow-lg ${
                p.featured
                  ? "border-2 border-mk-teal bg-mk-teal/5"
                  : "border border-white/10 bg-[hsl(224,40%,17%)] hover:border-mk-teal/40"
              }`}
            >
              {p.featured && (
                <span className="absolute -top-3 left-1/2 -translate-x-1/2 px-3 py-0.5 rounded-full bg-mk-teal text-white text-[10px] font-bold uppercase tracking-wider">
                  Most Popular
                </span>
              )}

              <h3 className="text-white font-bold mb-1">{p.name}</h3>
              <p className="text-mk-muted text-xs mb-3">{p.team}</p>

              <div className="mb-1">
                <span className="text-3xl font-bold font-mono text-white">{p.price}</span>
                <span className="text-white/40 text-sm">/mo</span>
              </div>
              <p className="text-mk-teal-muted text-xs font-mono mb-5">{p.perPerson}</p>

              <ul className="space-y-2 mb-6 flex-1">
                {p.features.map((f) => (
                  <li key={f} className="flex items-start gap-2 text-xs text-white/70">
                    <span className="text-mk-teal mt-0.5 shrink-0">✓</span>
                    {f}
                  </li>
                ))}
              </ul>

              <a
                href={p.url}
                target="_blank"
                rel="noopener noreferrer"
                className={`block text-center py-2.5 rounded-[0.625rem] font-semibold text-sm transition-colors ${
                  p.featured
                    ? "bg-mk-teal text-white hover:bg-mk-teal-bright"
                    : "border border-white/20 text-white hover:bg-white/5"
                }`}
              >
                Get started →
              </a>
            </div>
          ))}
        </div>

        <p className="text-center text-white/40 text-sm mt-8">
          Pay annually and get <span className="text-mk-teal-muted font-bold">2 months free</span> on any plan. No setup fees. Cancel anytime.
        </p>
      </div>
    </section>
  );
}
