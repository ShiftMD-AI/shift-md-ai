import { useState, useEffect } from "react";

const sections = [
  { id: "how-it-works", label: "How it works" },
  { id: "features", label: "Features" },
  { id: "compare", label: "Compare" },
  { id: "pricing", label: "Pricing" },
  { id: "faq", label: "FAQ" },
];

const scrollTo = (id: string) => {
  document.getElementById(id)?.scrollIntoView({ behavior: "smooth" });
};

export default function NavBar() {
  const [active, setActive] = useState("");
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const handleScroll = () => setScrolled(window.scrollY > 10);
    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((e) => {
          if (e.isIntersecting) setActive(e.target.id);
        });
      },
      { threshold: 0.4 }
    );
    sections.forEach(({ id }) => {
      const el = document.getElementById(id);
      if (el) observer.observe(el);
    });
    return () => observer.disconnect();
  }, []);

  return (
    <nav
      className={`fixed top-0 left-0 right-0 z-50 h-[60px] flex items-center transition-shadow ${
        scrolled ? "shadow-sm" : ""
      }`}
      style={{
        backdropFilter: "blur(16px)",
        WebkitBackdropFilter: "blur(16px)",
        backgroundColor: "hsl(210 20% 98% / 0.92)",
        borderBottom: "1px solid hsl(var(--mk-border))",
      }}
    >
      <div className="mx-auto w-full max-w-[1140px] px-6 flex items-center justify-between">
        {/* Logo */}
        <a href="#" onClick={(e) => { e.preventDefault(); window.scrollTo({ top: 0, behavior: "smooth" }); }} className="flex items-center gap-2">
          <span className="flex items-center justify-center w-8 h-8 rounded-[0.625rem] bg-mk-navy-dark font-mono text-sm text-mk-teal-muted font-medium">
            Rx
          </span>
          <span className="text-lg font-bold tracking-tight text-mk-navy">
            Shift<span className="text-mk-teal">MD</span>
          </span>
        </a>

        {/* Center links — hidden below 900px */}
        <div className="hidden min-[900px]:flex items-center gap-6">
          {sections.map(({ id, label }) => (
            <button
              key={id}
              onClick={() => scrollTo(id)}
              className={`text-sm font-medium transition-colors ${
                active === id ? "text-mk-navy" : "text-mk-muted hover:text-mk-navy"
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        {/* Right */}
        <div className="flex items-center gap-3">
          <a
            href="https://app.shiftmd.co"
            className="text-sm font-medium text-mk-navy hover:text-mk-teal transition-colors"
          >
            Log in
          </a>
          <button
            onClick={() => scrollTo("pricing")}
            className="hidden min-[480px]:inline-flex items-center px-4 py-2 text-sm font-semibold rounded-[0.625rem] bg-mk-teal text-white hover:bg-mk-teal-bright transition-colors"
          >
            Start free trial →
          </button>
        </div>
      </div>
    </nav>
  );
}
