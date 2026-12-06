import { useEffect, useState, type FormEvent } from "react";
import { createFileRoute, Link, redirect, useNavigate } from "@tanstack/react-router";
import { toast } from "sonner";
import { Bell, Clock, Dumbbell, MapPin, MessageCircle, Users } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Brand, cardClass, Field, inputClass, PlanSelect } from "@/components/gym/ui";
import {
  cardioFeeForPlan,
  CARDIO_MONTHLY_FEE,
  cheapestPerMonth,
  formatRs,
  GOALS,
  GYM,
  JOINING_FEE,
  joinTotal,
  normalizePhone,
  planById,
  PLANS,
  todayISO,
  type PlanId,
} from "@/lib/gym";
import { addMember, loginMember } from "@/lib/gym-store";

const TITLE = "Fit Pro Gym — Membership and Training";
const DESCRIPTION = "Join online and manage your membership, plan, and attendance in one place.";

export const Route = createFileRoute("/")({
  validateSearch: (search: Record<string, unknown>): { m?: string } => {
    const m = search["m"];
    return typeof m === "string" && m ? { m } : {};
  },
  // Existing member links (/?m=MEMBER_ID) open the member page.
  beforeLoad: ({ search }) => {
    if (search.m) throw redirect({ to: "/member/$code", params: { code: search.m } });
  },
  head: () => ({
    meta: [
      { title: TITLE },
      { name: "description", content: DESCRIPTION },
      { property: "og:title", content: TITLE },
      { property: "og:description", content: DESCRIPTION },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: JoinPage,
});

function JoinPage() {
  const navigate = useNavigate();

  // Old-style owner link (/#admin) opens the dashboard.
  useEffect(() => {
    if (window.location.hash === "#admin") void navigate({ to: "/admin", replace: true });
  }, [navigate]);

  return (
    <div className="min-h-screen bg-background">
      <header className="sticky top-0 z-30 border-b border-white/10 bg-header/95 backdrop-blur-xl">
        <div className="mx-auto grid max-w-7xl grid-cols-[minmax(0,1fr)_auto] items-center gap-3 px-5 py-4 lg:px-8">
          <Brand />
          <nav className="flex items-center gap-1 sm:gap-4">
            <a
              href="#plans"
              className="hidden px-2 text-sm font-medium text-header-foreground/80 hover:text-header-foreground sm:block"
            >
              Membership plans
            </a>
            <a
              href="#contact"
              className="hidden px-2 text-sm font-medium text-header-foreground/80 hover:text-header-foreground sm:block"
            >
              Contact
            </a>
            <Button asChild variant="brand" size="sm" className="h-9 px-4 text-sm">
              <Link to="/login">Member portal</Link>
            </Button>
          </nav>
        </div>
      </header>

      <main>
        <section className="relative isolate overflow-hidden bg-header pb-20 pt-12 text-header-foreground sm:pb-28 sm:pt-20 lg:pb-32 lg:pt-24">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -right-36 -top-36 size-[34rem] rounded-full bg-brand/10 blur-3xl"
          />
          <div className="relative mx-auto grid max-w-7xl gap-12 px-5 lg:grid-cols-[minmax(0,1.05fr)_minmax(28rem,0.95fr)] lg:items-center lg:px-8">
            <div className="max-w-2xl lg:py-10">
              <p className="mb-5 inline-flex items-center gap-2 rounded-full border border-brand/20 bg-brand/10 px-3.5 py-2 text-[11px] font-bold uppercase tracking-[0.2em] text-brand">
                <span className="size-1.5 rounded-full bg-brand" /> Training that moves you forward
              </p>
              {GYM.address ? (
                <p className="inline-flex items-center gap-2 rounded-full bg-header-raised px-3 py-1 text-xs font-semibold text-brand">
                  <Dumbbell className="size-3.5" /> {GYM.address}
                </p>
              ) : null}
              <h1 className="mt-2 text-5xl font-extrabold leading-[0.98] tracking-tight sm:text-6xl lg:text-7xl">
                Stronger starts <span className="text-brand">here.</span>
              </h1>
              <p className="mt-5 max-w-xl text-base leading-relaxed text-header-foreground/75 sm:text-lg">
                A focused space for strength, conditioning, and consistent progress. Find your plan
                and begin training with Fit Pro Gym.
              </p>
              <dl className="mt-9 grid max-w-xl grid-cols-3 gap-3">
                <HeroStat value={String(PLANS.length)} label="Membership plans" />
                <HeroStat value={formatRs(cheapestPerMonth())} label="per month" />
                <HeroStat value="01" label="Member portal" />
              </dl>
            </div>
            <div className="relative lg:pl-5">
              <div
                aria-hidden="true"
                className="absolute -inset-4 rounded-[2.5rem] bg-brand/10 blur-2xl"
              />
              <JoinForm />
            </div>
          </div>
        </section>

        <div className="mx-auto max-w-6xl px-4">
          <section id="plans" className="scroll-mt-6 py-16 sm:py-20 lg:py-24">
            <p className="text-xs font-bold uppercase tracking-[0.18em] text-primary">
              Find your fit
            </p>
            <h2 className="mt-2 text-3xl font-extrabold tracking-tight sm:text-4xl">
              Membership plans
            </h2>
            <p className="mt-2 max-w-2xl text-sm text-muted-foreground sm:text-base">
              One-time joining fee for new members: {formatRs(JOINING_FEE)}. Manage your plan and
              track attendance from your member portal.
            </p>
            <ul className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
              {PLANS.map((p) => (
                <li
                  key={p.id}
                  className={`${cardClass} group relative flex flex-col rounded-2xl p-6 transition-all duration-200 hover:-translate-y-1 hover:shadow-xl ${p.tag ? "border-primary/30 ring-2 ring-brand/70" : ""}`}
                >
                  {p.tag ? (
                    <span className="absolute -top-3 left-4 rounded-full bg-brand px-2.5 py-1 text-[11px] font-bold uppercase tracking-wide text-brand-foreground">
                      {p.tag}
                    </span>
                  ) : null}
                  <h3 className="text-sm font-semibold text-muted-foreground">{p.name}</h3>
                  <p className="mt-2 text-2xl font-extrabold tracking-tight">{formatRs(p.price)}</p>
                  <p className="mt-1 text-sm text-muted-foreground">{p.days} days</p>
                </li>
              ))}
            </ul>
          </section>

          <section id="contact" className="scroll-mt-6 grid gap-5 pb-20 sm:pb-24 lg:grid-cols-2">
            <div className={`${cardClass} rounded-2xl p-6 sm:p-8`}>
              <h2 className="text-lg font-bold">Payment methods</h2>
              <p className="mt-1 text-sm text-muted-foreground">
                Choose your preferred payment method. Cash payments are accepted at the gym.
              </p>
              <dl className="mt-4 divide-y divide-border text-sm">
                {GYM.jazzcash ? <InfoRow label="JazzCash" value={GYM.jazzcash} /> : null}
                {GYM.easypaisa ? <InfoRow label="Easypaisa" value={GYM.easypaisa} /> : null}
                {GYM.iban ? (
                  <InfoRow label={`Bank IBAN (${GYM.bankName})`} value={GYM.iban} />
                ) : null}
                {GYM.raastId ? <InfoRow label="Raast ID" value={GYM.raastId} /> : null}
                <InfoRow label="Cash" value="Ask at the gym counter" />
              </dl>
            </div>
            <div className={`${cardClass} rounded-2xl p-6 sm:p-8`}>
              <h2 className="text-lg font-bold">About the gym</h2>
              <ul className="mt-4 grid gap-4 text-sm sm:grid-cols-2">
                <Feature
                  icon={<Dumbbell className="size-4" />}
                  title="Purposeful training"
                  text="Strength and conditioning programmes."
                />
                <Feature
                  icon={<Users className="size-4" />}
                  title="Trainers"
                  text="Personal training plans available."
                />
                <Feature
                  icon={<Bell className="size-4" />}
                  title="Member portal"
                  text="Membership, plan validity, and attendance in one place."
                />
                {GYM.timings ? (
                  <Feature icon={<Clock className="size-4" />} title="Timings" text={GYM.timings} />
                ) : null}
              </ul>
              <div className="mt-5 flex flex-wrap gap-x-5 gap-y-2 border-t border-border pt-4 text-sm text-muted-foreground">
                {GYM.address ? (
                  <span className="inline-flex items-center gap-1.5">
                    <MapPin className="size-4" /> {GYM.address}
                  </span>
                ) : null}
                {GYM.whatsapp ? (
                  <span className="inline-flex items-center gap-1.5">
                    <MessageCircle className="size-4" /> WhatsApp {GYM.whatsapp}
                  </span>
                ) : null}
              </div>
            </div>
          </section>
        </div>
      </main>

      <footer className="border-t border-border bg-card">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-5 text-sm text-muted-foreground">
          <p>© {GYM.name} • Member services</p>
          <Link to="/admin" className="font-semibold text-primary hover:underline">
            Owner login
          </Link>
        </div>
      </footer>
    </div>
  );
}

function HeroStat({ value, label }: { value: string; label: string }) {
  return (
    <div className="min-w-0 rounded-2xl border border-header-foreground/10 bg-header-raised px-3 py-3 sm:px-4">
      <dt className="text-[15px] font-extrabold text-brand sm:text-2xl">{value}</dt>
      <dd className="truncate text-xs font-medium text-header-foreground/70 sm:text-sm">{label}</dd>
    </div>
  );
}

function InfoRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-0.5 py-2.5">
      <dt className="text-muted-foreground">{label}</dt>
      <dd className="break-all font-semibold">{value}</dd>
    </div>
  );
}

function Feature({ icon, title, text }: { icon: React.ReactNode; title: string; text: string }) {
  return (
    <li className="grid grid-cols-[auto_minmax(0,1fr)] gap-3">
      <span className="flex size-8 items-center justify-center rounded-lg bg-accent text-accent-foreground">
        {icon}
      </span>
      <div className="min-w-0">
        <p className="font-semibold">{title}</p>
        <p className="text-muted-foreground">{text}</p>
      </div>
    </li>
  );
}

function JoinForm() {
  const navigate = useNavigate();
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [gender, setGender] = useState("Male");
  const [age, setAge] = useState("");
  const [goal, setGoal] = useState<string>(GOALS[0]);
  const [start, setStart] = useState("");
  const [planId, setPlanId] = useState<PlanId>("monthly");
  const [cardio, setCardio] = useState(false);
  const [error, setError] = useState("");

  // Today's date is only known in the visitor's browser.
  useEffect(() => setStart(todayISO()), []);

  const plan = planById(planId);
  const total = joinTotal(plan, true, cardio);
  const cardioFee = cardioFeeForPlan(plan, cardio);

  function submit(e: FormEvent) {
    e.preventDefault();
    const cleanName = name.trim();
    const cleanPhone = normalizePhone(phone);
    const ageNum = age === "" ? null : Number(age);
    if (!cleanName) return setError("Please enter your name.");
    if (!cleanPhone)
      return setError("Enter a valid Pakistani mobile number, for example 0300-1234567.");
    if (ageNum !== null && (!Number.isInteger(ageNum) || ageNum < 10 || ageNum > 90))
      return setError("Enter an age between 10 and 90.");
    if (!start) return setError("Please select a start date.");
    const m = addMember({
      name: cleanName.slice(0, 80),
      phone: cleanPhone,
      gender,
      age: ageNum,
      goal,
      planId,
      cardio,
      start,
      joiningFee: true,
      paid: false,
      mode: null,
    });
    loginMember(m.code);
    toast.success(`Welcome, ${m.name}!`, {
      description: `Your Gym ID is ${m.code}.`,
    });
    void navigate({ to: "/member/$code", params: { code: m.code } });
  }

  return (
    <form
      onSubmit={submit}
      noValidate
      className={`${cardClass} relative rounded-[1.75rem] border-white/10 bg-card p-6 text-card-foreground shadow-2xl sm:p-8`}
    >
      <p className="text-xs font-bold uppercase tracking-[0.2em] text-primary">
        Membership application
      </p>
      <h2 className="mt-2 text-2xl font-extrabold tracking-tight sm:text-3xl">
        Start your membership
      </h2>
      <p className="mt-1 text-sm text-muted-foreground">
        A few details are all we need to get you started. Payment is confirmed at the gym.
      </p>
      <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Field label="Full name" htmlFor="j-name">
          <input
            id="j-name"
            className={inputClass}
            autoComplete="name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            maxLength={80}
          />
        </Field>
        <Field label="Mobile number" htmlFor="j-phone">
          <input
            id="j-phone"
            type="tel"
            inputMode="tel"
            autoComplete="tel"
            placeholder="03XX-XXXXXXX"
            className={inputClass}
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            maxLength={20}
          />
        </Field>
        <Field label="Gender" htmlFor="j-gender">
          <select
            id="j-gender"
            className={inputClass}
            value={gender}
            onChange={(e) => setGender(e.target.value)}
          >
            <option>Male</option>
            <option>Female</option>
          </select>
        </Field>
        <Field label="Age" htmlFor="j-age">
          <input
            id="j-age"
            type="number"
            inputMode="numeric"
            min={10}
            max={90}
            className={inputClass}
            value={age}
            onChange={(e) => setAge(e.target.value)}
          />
        </Field>
        <Field label="Fitness goal" htmlFor="j-goal">
          <select
            id="j-goal"
            className={inputClass}
            value={goal}
            onChange={(e) => setGoal(e.target.value)}
          >
            {GOALS.map((g) => (
              <option key={g}>{g}</option>
            ))}
          </select>
        </Field>
        <Field label="Start date" htmlFor="j-start">
          <input
            id="j-start"
            type="date"
            className={inputClass}
            value={start}
            onChange={(e) => setStart(e.target.value)}
          />
        </Field>
        <Field label="Membership plan" htmlFor="j-plan" className="sm:col-span-2">
          <PlanSelect id="j-plan" value={planId} onChange={setPlanId} />
        </Field>
        <label
          htmlFor="j-cardio"
          className="sm:col-span-2 flex cursor-pointer items-start gap-3 rounded-xl border border-border p-4 transition-colors hover:bg-muted/60"
        >
          <input
            id="j-cardio"
            type="checkbox"
            className="mt-1 size-4 shrink-0 accent-primary"
            checked={cardio}
            onChange={(e) => setCardio(e.target.checked)}
          />
          <span className="grid gap-1">
            <span className="text-sm font-semibold">Add Cardio</span>
            <span className="text-xs text-muted-foreground">
              Add cardio access for {formatRs(CARDIO_MONTHLY_FEE)} per month.
            </span>
          </span>
        </label>
      </div>
      <p className="mt-4 rounded-xl bg-brand-soft px-4 py-3 text-sm" data-testid="join-total">
        Total: <strong className="text-base font-extrabold">{formatRs(total)}</strong>{" "}
        <span className="text-muted-foreground">
          (plan {formatRs(plan.price)}
          {cardio ? ` + cardio ${formatRs(cardioFee)} for this term` : ""} + joining fee{" "}
          {formatRs(JOINING_FEE)}) • {plan.days} days
        </span>
      </p>
      {error ? (
        <p role="alert" className="mt-3 text-sm font-medium text-danger">
          {error}
        </p>
      ) : null}
      <Button
        type="submit"
        variant="brand"
        size="lg"
        className="mt-5 h-12 w-full rounded-xl text-base font-bold shadow-lg shadow-brand/10 transition-transform hover:-translate-y-0.5"
      >
        Create membership →
      </Button>
    </form>
  );
}
