export default function TestimonialSection() {
  return (
    <section className="py-24" style={{ backgroundColor: "hsl(210, 20%, 96%)" }}>
      <div className="mx-auto max-w-[1140px] px-6">
        <div className="text-center max-w-2xl mx-auto mb-12">
          <p className="text-sm font-semibold uppercase tracking-wider text-mk-teal mb-3">From the field</p>
          <h2 className="text-3xl font-bold tracking-[-0.025em] text-mk-navy">What urgent care teams say.</h2>
        </div>

        <div className="relative max-w-[680px] mx-auto bg-white border border-mk-border rounded-[0.625rem] p-8 md:p-10">
          {/* Decorative quote */}
          <span className="absolute -top-5 left-6 text-6xl font-serif text-mk-teal-pale select-none leading-none">"</span>

          <blockquote className="text-mk-navy leading-relaxed mb-6 text-[1.05rem]">
            I kept trying to hold everything in my head — who needed what weekend off, who couldn't follow a call shift, which two people couldn't work together on evenings. I was making mistakes every month and spending my Sunday fixing them. ShiftMD just… knows all of it. I give it the variables and it gives me a schedule that actually works.
          </blockquote>

          <div className="flex items-center gap-3">
            <span className="w-10 h-10 rounded-full bg-mk-teal text-white text-sm font-bold flex items-center justify-center">
              SR
            </span>
            <div>
              <p className="font-semibold text-mk-navy text-sm">Sarah R., PA-C</p>
              <p className="text-mk-muted text-xs">Lead Provider · Urgent Care · Chandler, AZ</p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
