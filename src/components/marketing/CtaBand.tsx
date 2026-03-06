const scrollTo = (id: string) => {
  document.getElementById(id)?.scrollIntoView({ behavior: "smooth" });
};

export default function CtaBand() {
  return (
    <section id="signup" className="py-24 bg-mk-navy-dark">
      <div className="mx-auto max-w-[680px] px-6 text-center">
        <p className="text-sm font-semibold uppercase tracking-wider text-mk-teal-muted mb-3">Ready to start</p>
        <h2
          className="font-bold tracking-[-0.025em] text-white mb-4"
          style={{ fontSize: "clamp(1.8rem, 4vw, 2.6rem)" }}
        >
          Let AI handle the logistics. You handle the clinic.
        </h2>
        <p className="text-white/55 leading-relaxed mb-8">
          Pick your plan above and you're live in minutes. 90-day free trial on every tier. No credit card until day 91. Cancel anytime.
        </p>

        <div className="flex flex-wrap justify-center gap-3 mb-8">
          <button
            onClick={() => scrollTo("pricing")}
            className="px-6 py-3 rounded-[0.625rem] bg-mk-teal text-white font-semibold hover:bg-mk-teal-bright transition-colors"
          >
            Choose a plan →
          </button>
          <a
            href="https://app.shiftmd.co"
            className="px-6 py-3 rounded-[0.625rem] border border-white/30 text-white font-semibold hover:bg-white/5 transition-colors"
          >
            Log in to existing account
          </a>
        </div>

        <div className="flex flex-wrap justify-center gap-x-5 gap-y-2 text-white/40 text-sm">
          <span>✦ No credit card for 90 days</span>
          <span>✦ Cancel anytime</span>
          <span>✦ Secured by Stripe</span>
          <span>✦ HIPAA-safe</span>
        </div>
      </div>
    </section>
  );
}
