const scrollTo = (id: string) => {
  document.getElementById(id)?.scrollIntoView({ behavior: "smooth" });
};

const links = [
  { label: "How it works", id: "how-it-works" },
  { label: "Features", id: "features" },
  { label: "Pricing", id: "pricing" },
  { label: "FAQ", id: "faq" },
];

export default function FooterSection() {
  return (
    <footer className="bg-mk-navy-dark py-8">
      <div className="mx-auto max-w-[1140px] px-6 flex flex-col min-[560px]:flex-row items-center justify-between gap-4">
        {/* Logo */}
        <span className="text-lg font-bold tracking-tight text-white">
          Shift<span className="text-mk-teal-muted">MD</span>
        </span>

        {/* Links */}
        <div className="flex flex-wrap justify-center gap-x-5 gap-y-2">
          {links.map((l) => (
            <button
              key={l.id}
              onClick={() => scrollTo(l.id)}
              className="text-sm text-white/40 hover:text-white/80 transition-colors"
            >
              {l.label}
            </button>
          ))}
          <a href="#" className="text-sm text-white/40 hover:text-white/80 transition-colors">Privacy</a>
          <a href="#" className="text-sm text-white/40 hover:text-white/80 transition-colors">Terms</a>
        </div>

        {/* Copyright */}
        <span className="text-white/25 text-[0.76rem]">© 2026 ShiftMD. Built in Phoenix, AZ.</span>
      </div>
    </footer>
  );
}
