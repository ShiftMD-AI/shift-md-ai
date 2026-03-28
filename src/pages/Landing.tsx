import { useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import {
  Stethoscope,
  Zap,
  CalendarCheck,
  ArrowRightLeft,
  Clock,
  Users,
  Shield,
  ArrowRight,
  Quote,
} from "lucide-react";
import { Button } from "@/components/ui/button";

const Landing = () => {
  const navigate = useNavigate();

  return (
    <div className="min-h-screen bg-background">
      {/* Nav */}
      <header className="border-b border-border bg-background/80 backdrop-blur-sm sticky top-0 z-50">
        <div className="max-w-6xl mx-auto px-4 md:px-6 h-14 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="flex items-center justify-center w-8 h-8 rounded-lg bg-primary">
              <Stethoscope className="w-4 h-4 text-primary-foreground" />
            </div>
            <div>
              <h1 className="text-base font-bold tracking-tight leading-none">ShiftMD</h1>
              <p className="text-[10px] text-muted-foreground leading-none mt-0.5">AI Scheduling</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Button variant="ghost" size="sm" onClick={() => navigate("/login")}>
              Sign In
            </Button>
            <Button size="sm" onClick={() => navigate("/plans")}>
              Get Started
            </Button>
          </div>
        </div>
      </header>

      {/* Hero */}
      <section className="max-w-6xl mx-auto px-4 md:px-6 pt-16 pb-20 md:pt-24 md:pb-28">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="max-w-3xl mx-auto text-center"
        >
          <div className="inline-flex items-center gap-2 rounded-full border border-secondary/30 bg-secondary/5 px-3 py-1 text-xs font-medium text-secondary mb-6">
            <Zap className="w-3 h-3" />
            Built for urgent care clinics
          </div>
          <h2 className="text-3xl md:text-5xl font-bold tracking-tight leading-tight">
            Stop spending Sundays<br className="hidden md:block" /> building the schedule
          </h2>
          <p className="mt-4 text-muted-foreground text-base md:text-lg max-w-2xl mx-auto">
            ShiftMD uses AI to generate fair provider schedules in seconds. Your MDs, PAs, and NPs submit availability on their phones. You just approve.
          </p>
          <div className="mt-8 flex flex-col sm:flex-row items-center justify-center gap-3">
            <Button size="lg" className="gap-2 w-full sm:w-auto" onClick={() => navigate("/plans")}>
              View Plans & Get Started
              <ArrowRight className="w-4 h-4" />
            </Button>
            <Button
              variant="outline"
              size="lg"
              className="gap-2 w-full sm:w-auto"
              onClick={() => navigate("/login?demo=1")}
            >
              <Stethoscope className="w-4 h-4" />
              Try the Demo
            </Button>
          </div>
          <p className="mt-3 text-xs text-muted-foreground">
            90-day free trial. No credit card required.
          </p>
        </motion.div>
      </section>

      {/* Social Proof Banner */}
      <section className="border-y border-border bg-muted/30">
        <div className="max-w-6xl mx-auto px-4 md:px-6 py-8 flex flex-col md:flex-row items-center justify-center gap-6 md:gap-12 text-center">
          <div>
            <p className="text-2xl font-bold tracking-tight">6+ hrs</p>
            <p className="text-xs text-muted-foreground">saved per month on scheduling</p>
          </div>
          <div className="hidden md:block w-px h-8 bg-border" />
          <div>
            <p className="text-2xl font-bold tracking-tight">30 sec</p>
            <p className="text-xs text-muted-foreground">to generate a full schedule</p>
          </div>
          <div className="hidden md:block w-px h-8 bg-border" />
          <div>
            <p className="text-2xl font-bold tracking-tight">$49</p>
            <p className="text-xs text-muted-foreground">per month for small clinics</p>
          </div>
        </div>
      </section>

      {/* Features */}
      <section className="max-w-6xl mx-auto px-4 md:px-6 py-16 md:py-24">
        <motion.div
          initial={{ opacity: 0 }}
          whileInView={{ opacity: 1 }}
          viewport={{ once: true }}
          className="text-center mb-12"
        >
          <h3 className="text-2xl md:text-3xl font-bold tracking-tight">
            Everything your clinic needs to ditch the spreadsheet
          </h3>
          <p className="mt-3 text-muted-foreground text-sm md:text-base max-w-xl mx-auto">
            Built specifically for urgent care — not a generic scheduling tool.
          </p>
        </motion.div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {[
            {
              icon: Zap,
              title: "AI Schedule Generation",
              description:
                "Upload your team, set preferences, and click one button. ShiftMD generates a fair schedule in seconds — no more Sunday night Excel marathons.",
              color: "bg-blue-50 dark:bg-blue-950/30 text-blue-600 dark:text-blue-400",
            },
            {
              icon: CalendarCheck,
              title: "Automated Availability",
              description:
                "Providers submit availability from their phones. No group texts, no spreadsheets. Deadlines and reminders are built in.",
              color: "bg-emerald-50 dark:bg-emerald-950/30 text-emerald-600 dark:text-emerald-400",
            },
            {
              icon: ArrowRightLeft,
              title: "Shift Swap Management",
              description:
                "Staff request trades directly in the app. You just approve or deny — no more playing phone-tag middleman.",
              color: "bg-amber-50 dark:bg-amber-950/30 text-amber-600 dark:text-amber-400",
            },
            {
              icon: Users,
              title: "Role-Based Coverage",
              description:
                "Morning, Mid, Evening, On-Call — ShiftMD understands your shift types and ensures the right mix of MDs, PAs, and NPs every day.",
              color: "bg-purple-50 dark:bg-purple-950/30 text-purple-600 dark:text-purple-400",
            },
            {
              icon: Clock,
              title: "Leave & PTO Tracking",
              description:
                "Track PTO, sick days, and CME in one place. Leave balances update automatically when the schedule changes.",
              color: "bg-rose-50 dark:bg-rose-950/30 text-rose-600 dark:text-rose-400",
            },
            {
              icon: Shield,
              title: "Team Rules & Fairness",
              description:
                "Set custom rules — max shifts per week, required days off, rotation patterns. The AI respects them all automatically.",
              color: "bg-teal-50 dark:bg-teal-950/30 text-teal-600 dark:text-teal-400",
            },
          ].map((feature, i) => (
            <motion.div
              key={feature.title}
              initial={{ opacity: 0, y: 16 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: i * 0.05 }}
              className="rounded-xl border border-border bg-card p-6"
            >
              <div
                className={`inline-flex items-center justify-center w-10 h-10 rounded-lg ${feature.color} mb-4`}
              >
                <feature.icon className="w-5 h-5" />
              </div>
              <h4 className="font-semibold text-sm mb-2">{feature.title}</h4>
              <p className="text-sm text-muted-foreground leading-relaxed">
                {feature.description}
              </p>
            </motion.div>
          ))}
        </div>
      </section>

      {/* Testimonial */}
      <section className="border-y border-border bg-muted/30">
        <div className="max-w-3xl mx-auto px-4 md:px-6 py-16 md:py-20 text-center">
          <motion.div
            initial={{ opacity: 0 }}
            whileInView={{ opacity: 1 }}
            viewport={{ once: true }}
          >
            <Quote className="w-8 h-8 text-secondary/40 mx-auto mb-6" />
            <blockquote className="text-lg md:text-xl font-medium leading-relaxed">
              "I used to spend an entire Sunday building the schedule. Now I click one button and
              it's done in 30 seconds. The providers love submitting availability on their phones."
            </blockquote>
            <p className="mt-4 text-sm text-muted-foreground">
              Clinic Admin — Arizona Urgent Care
            </p>
            <p className="mt-1 text-xs text-muted-foreground">
              Saves 6+ hours per month with ShiftMD
            </p>
          </motion.div>
        </div>
      </section>

      {/* How It Works */}
      <section className="max-w-6xl mx-auto px-4 md:px-6 py-16 md:py-24">
        <motion.div
          initial={{ opacity: 0 }}
          whileInView={{ opacity: 1 }}
          viewport={{ once: true }}
          className="text-center mb-12"
        >
          <h3 className="text-2xl md:text-3xl font-bold tracking-tight">
            Up and running in 10 minutes
          </h3>
        </motion.div>

        <div className="grid grid-cols-1 md:grid-cols-4 gap-6 max-w-4xl mx-auto">
          {[
            { step: "1", title: "Sign up", description: "Create your account in 30 seconds" },
            { step: "2", title: "Add your team", description: "Import staff or add them manually" },
            { step: "3", title: "Generate", description: "AI builds your schedule instantly" },
            { step: "4", title: "Invite providers", description: "They set up in 1 minute each" },
          ].map((item, i) => (
            <motion.div
              key={item.step}
              initial={{ opacity: 0, y: 16 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: i * 0.08 }}
              className="text-center"
            >
              <div className="inline-flex items-center justify-center w-10 h-10 rounded-full bg-primary text-primary-foreground text-sm font-bold mb-3">
                {item.step}
              </div>
              <h4 className="font-semibold text-sm mb-1">{item.title}</h4>
              <p className="text-xs text-muted-foreground">{item.description}</p>
            </motion.div>
          ))}
        </div>
      </section>

      {/* Pricing Preview */}
      <section className="border-y border-border bg-muted/30">
        <div className="max-w-6xl mx-auto px-4 md:px-6 py-16 md:py-20 text-center">
          <motion.div
            initial={{ opacity: 0 }}
            whileInView={{ opacity: 1 }}
            viewport={{ once: true }}
          >
            <h3 className="text-2xl md:text-3xl font-bold tracking-tight mb-3">
              Simple, transparent pricing
            </h3>
            <p className="text-muted-foreground text-sm md:text-base mb-8 max-w-xl mx-auto">
              Plans based on your clinic size. Start with a 90-day free trial — no credit card required.
            </p>
            <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
              <div className="rounded-xl border border-border bg-card px-6 py-5 text-center">
                <p className="text-xs text-muted-foreground mb-1">Starting at</p>
                <p className="text-3xl font-bold tracking-tight">
                  $49<span className="text-sm font-normal text-muted-foreground">/mo</span>
                </p>
                <p className="text-xs text-muted-foreground mt-1">for 1–5 providers</p>
              </div>
              <div className="text-xs text-muted-foreground px-4">to</div>
              <div className="rounded-xl border border-border bg-card px-6 py-5 text-center">
                <p className="text-xs text-muted-foreground mb-1">Enterprise</p>
                <p className="text-3xl font-bold tracking-tight">
                  $219<span className="text-sm font-normal text-muted-foreground">/mo</span>
                </p>
                <p className="text-xs text-muted-foreground mt-1">for 41+ providers</p>
              </div>
            </div>
            <Button variant="outline" size="sm" className="mt-6" onClick={() => navigate("/plans")}>
              View all plans
            </Button>
          </motion.div>
        </div>
      </section>

      {/* Final CTA */}
      <section className="max-w-6xl mx-auto px-4 md:px-6 py-16 md:py-24 text-center">
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
        >
          <h3 className="text-2xl md:text-3xl font-bold tracking-tight mb-3">
            Ready to stop wrestling with spreadsheets?
          </h3>
          <p className="text-muted-foreground text-sm md:text-base mb-6 max-w-lg mx-auto">
            Join clinics across Arizona that switched to AI scheduling. Your first 90 days are free.
          </p>
          <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
            <Button size="lg" className="gap-2 w-full sm:w-auto" onClick={() => navigate("/plans")}>
              View Plans & Get Started
              <ArrowRight className="w-4 h-4" />
            </Button>
            <Button
              variant="outline"
              size="lg"
              className="gap-2 w-full sm:w-auto"
              onClick={() => navigate("/login?demo=1")}
            >
              Try the Demo First
            </Button>
          </div>
        </motion.div>
      </section>

      {/* Footer */}
      <footer className="border-t border-border">
        <div className="max-w-6xl mx-auto px-4 md:px-6 py-8 flex flex-col md:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <div className="flex items-center justify-center w-6 h-6 rounded-md bg-primary">
              <Stethoscope className="w-3 h-3 text-primary-foreground" />
            </div>
            <span className="text-sm font-semibold">ShiftMD</span>
          </div>
          <div className="flex items-center gap-4 text-xs text-muted-foreground">
            <a href="mailto:hello@shifmd.com" className="hover:text-foreground transition-colors">
              hello@shifmd.com
            </a>
            <span>AI scheduling for urgent care</span>
          </div>
        </div>
      </footer>
    </div>
  );
};

export default Landing;
