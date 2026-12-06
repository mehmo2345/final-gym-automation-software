// Pure membership rules for the gym: plans, dates, status and money. No browser APIs here.

export type PlanId = "monthly" | "quarterly" | "half" | "yearly" | "pt";

export interface Plan {
  id: PlanId;
  name: string;
  price: number;
  days: number;
  tag: string | null;
}

export const PLANS: Plan[] = [
  { id: "monthly", name: "Monthly", price: 1500, days: 30, tag: null },
  { id: "quarterly", name: "Quarterly", price: 4000, days: 90, tag: null },
  { id: "half", name: "Half-yearly", price: 7500, days: 180, tag: null },
  { id: "yearly", name: "Yearly", price: 13000, days: 365, tag: "Best value" },
  { id: "pt", name: "Personal Training", price: 5000, days: 30, tag: null },
];

export const JOINING_FEE = 1000;
export const CARDIO_MONTHLY_FEE = 1000;

export const PAYMENT_MODES = ["Cash", "Raast", "JazzCash", "Easypaisa", "Bank Transfer"] as const;
export const GOALS = ["Weight loss", "Muscle gain", "Fitness"] as const;

export const GYM = {
  name: "Fit Pro Gym",
  raastId: "",
  bankName: "",
  accountTitle: "",
  iban: "",
  jazzcash: "",
  easypaisa: "",
  whatsapp: "",
  address: "",
  timings: "",
};

export interface Period {
  id: string;
  planId: PlanId;
  start: string;
  end: string;
  amount: number;
  paid: boolean;
  paidOn: string | null;
  mode: string | null;
}

export interface Member {
  code: string;
  name: string;
  phone: string;
  gender: string | null;
  age: number | null;
  goal: string | null;
  cardio?: boolean;
  joinedOn: string;
  periods: Period[];
  /** Days the member came in (ISO dates, one entry per day); missing on older saved data. */
  attendance?: string[];
}

export type MemberStatus = "active" | "expired" | "pending";

// ---------- dates (ISO yyyy-mm-dd strings) ----------
const DAY = 86_400_000;
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

function parts(iso: string): [number, number, number] {
  const p = iso.split("-").map(Number);
  return [p[0] ?? 1970, p[1] ?? 1, p[2] ?? 1];
}
function toMs(iso: string): number {
  const [y, m, d] = parts(iso);
  return Date.UTC(y, m - 1, d);
}
export function todayISO(now: Date = new Date()): string {
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
}
export function addDays(iso: string, n: number): string {
  return new Date(toMs(iso) + n * DAY).toISOString().slice(0, 10);
}
export function diffDays(a: string, b: string): number {
  return Math.round((toMs(a) - toMs(b)) / DAY);
}
export function formatDate(iso: string): string {
  const [y, m, d] = parts(iso);
  return `${d} ${MONTHS[m - 1] ?? ""} ${y}`;
}
export function formatRs(n: number): string {
  return `Rs ${n.toLocaleString("en-US")}`;
}

// ---------- plans and prices ----------
export function planById(id: string): Plan {
  return PLANS.find((p) => p.id === id) ?? PLANS[0]!;
}
export function planLabel(p: Plan): string {
  return `${p.name} — ${formatRs(p.price)}`;
}
/** A plan covers `days` days counting the start date, so 30 days from Nov 4 ends 3 Dec. */
export function periodEnd(start: string, days: number): string {
  return addDays(start, days - 1);
}
/** Cardio is billed monthly across the selected plan term (yearly plans bill 12 months). */
export function cardioFeeForPlan(plan: Plan, withCardio: boolean): number {
  return withCardio ? Math.round(plan.days / 30) * CARDIO_MONTHLY_FEE : 0;
}
export function membershipPrice(plan: Plan, withCardio = false): number {
  return plan.price + cardioFeeForPlan(plan, withCardio);
}
export function joinTotal(plan: Plan, withJoiningFee: boolean, withCardio = false): number {
  return membershipPrice(plan, withCardio) + (withJoiningFee ? JOINING_FEE : 0);
}
export function cheapestPerMonth(): number {
  return Math.min(...PLANS.map((p) => Math.round((p.price / p.days) * 30)));
}

/** Pakistani mobile number as 03XX-XXXXXXX, or null when it is not one. */
export function normalizePhone(raw: string): string | null {
  let d = raw.replace(/\D/g, "");
  if (d.length === 12 && d.startsWith("92")) d = `0${d.slice(2)}`;
  if (d.length === 10 && d.startsWith("3")) d = `0${d}`;
  if (!/^03\d{9}$/.test(d)) return null;
  return `${d.slice(0, 4)}-${d.slice(4)}`;
}

// ---------- member status ----------
export interface MemberInfo {
  status: MemberStatus;
  plan: Plan;
  validTill: string;
  /** validTill minus today; negative once expired. */
  daysLeft: number;
  baaki: number;
  presentToday: boolean;
}

/** Only paid periods count towards validity; a member with no paid period is "pending". */
export function memberInfo(m: Member, today: string): MemberInfo {
  const baaki = m.periods.filter((p) => !p.paid).reduce((s, p) => s + p.amount, 0);
  const presentToday = visits(m).includes(today);
  const paid = m.periods.filter((p) => p.paid);
  const ref =
    paid.length > 0
      ? paid.reduce((a, b) => (b.end > a.end ? b : a))
      : m.periods[m.periods.length - 1];
  if (!ref) {
    return {
      status: "pending",
      plan: PLANS[0]!,
      validTill: today,
      daysLeft: 0,
      baaki,
      presentToday,
    };
  }
  const daysLeft = diffDays(ref.end, today);
  const status: MemberStatus = paid.length === 0 ? "pending" : daysLeft >= 0 ? "active" : "expired";
  return { status, plan: planById(ref.planId), validTill: ref.end, daysLeft, baaki, presentToday };
}

/** A renewal starts the day after the current validity, or today when already expired/unpaid. */
export function nextStart(m: Member, today: string): string {
  const info = memberInfo(m, today);
  return info.status === "active" ? addDays(info.validTill, 1) : today;
}

/** Member login: the WhatsApp number and the Member ID must belong to the same member. */
export function findMemberLogin(
  members: Member[],
  phoneRaw: string,
  codeRaw: string,
): Member | null {
  const phone = normalizePhone(phoneRaw);
  const code = codeRaw.trim().toUpperCase();
  if (!phone || !code) return null;
  return members.find((m) => m.code.toUpperCase() === code && m.phone === phone) ?? null;
}

/** Days used out of the paid plan that covers today (or the latest paid one); null before the first payment. */
export function planProgress(
  m: Member,
  today: string,
): { used: number; total: number; percent: number } | null {
  const paid = m.periods.filter((p) => p.paid);
  if (paid.length === 0) return null;
  const current =
    paid.find((p) => p.start <= today && today <= p.end) ??
    paid.reduce((a, b) => (b.end > a.end ? b : a));
  const total = diffDays(current.end, current.start) + 1;
  const used = Math.min(total, Math.max(0, diffDays(today, current.start) + 1));
  return { used, total, percent: Math.round((used / total) * 100) };
}

export function firstName(name: string): string {
  return name.trim().split(/\s+/)[0] ?? name;
}

// ---------- changes (pure) ----------
export interface NewMemberInput {
  name: string;
  phone: string;
  gender: string | null;
  age: number | null;
  goal: string | null;
  planId: PlanId;
  cardio?: boolean;
  start: string;
  joiningFee: boolean;
  paid: boolean;
  mode: string | null;
}

export function buildMember(input: NewMemberInput, code: string, today: string): Member {
  const plan = planById(input.planId);
  return {
    code,
    name: input.name,
    phone: input.phone,
    gender: input.gender,
    age: input.age,
    goal: input.goal,
    cardio: input.cardio ?? false,
    joinedOn: input.start,
    periods: [
      {
        id: `${code}-1`,
        planId: plan.id,
        start: input.start,
        end: periodEnd(input.start, plan.days),
        amount: joinTotal(plan, input.joiningFee, input.cardio),
        paid: input.paid,
        paidOn: input.paid ? today : null,
        mode: input.paid ? (input.mode ?? "Cash") : null,
      },
    ],
  };
}

/** 1-click Paid: every unpaid period becomes paid today. */
export function applyPaid(m: Member, today: string, mode: string = "Cash"): Member {
  return {
    ...m,
    periods: m.periods.map((p) => (p.paid ? p : { ...p, paid: true, paidOn: today, mode })),
  };
}

/** Adds a renewal period; an earlier unpaid renewal request is replaced, not stacked. */
export function applyRenew(
  m: Member,
  planId: PlanId,
  paid: boolean,
  mode: string | null,
  today: string,
): Member {
  const plan = planById(planId);
  const start = nextStart(m, today);
  const hasPaid = m.periods.some((p) => p.paid);
  const kept = hasPaid ? m.periods.filter((p) => p.paid) : m.periods;
  return {
    ...m,
    periods: [
      ...kept,
      {
        id: `${m.code}-${m.periods.length + 1}-${start}`,
        planId: plan.id,
        start,
        end: periodEnd(start, plan.days),
        amount: membershipPrice(plan, m.cardio),
        paid,
        paidOn: paid ? today : null,
        mode: paid ? (mode ?? "Cash") : null,
      },
    ],
  };
}

// ---------- attendance ----------
export function visits(m: Member): string[] {
  return m.attendance ?? [];
}

/** Check-in is allowed only on an active plan (paid and not expired). */
export function canCheckIn(m: Member, today: string): boolean {
  return memberInfo(m, today).status === "active";
}

/** Marks today's visit; one visit per day, and nothing changes when check-in is not allowed. */
export function applyCheckIn(m: Member, today: string): Member {
  if (!canCheckIn(m, today) || visits(m).includes(today)) return m;
  return { ...m, attendance: [...visits(m), today] };
}

export function applyUndoCheckIn(m: Member, day: string): Member {
  return { ...m, attendance: visits(m).filter((d) => d !== day) };
}

export interface AttendanceSummary {
  presentToday: boolean;
  /** Visits in today's calendar month. */
  thisMonth: number;
  /** Days in a row up to today, or up to yesterday when today is not marked yet. */
  streak: number;
  lastVisit: string | null;
  total: number;
}

export function attendanceSummary(m: Member, today: string): AttendanceSummary {
  const days = new Set(visits(m).filter((d) => d <= today));
  const presentToday = days.has(today);
  const month = today.slice(0, 7);
  let streak = 0;
  for (let d = presentToday ? today : addDays(today, -1); days.has(d); d = addDays(d, -1)) streak++;
  let lastVisit: string | null = null;
  let thisMonth = 0;
  for (const d of days) {
    if (lastVisit === null || d > lastVisit) lastVisit = d;
    if (d.slice(0, 7) === month) thisMonth++;
  }
  return { presentToday, thisMonth, streak, lastVisit, total: days.size };
}

/** The last `n` days ending today, oldest first. */
export function recentDays(m: Member, today: string, n = 14): { date: string; present: boolean }[] {
  const days = new Set(visits(m));
  return Array.from({ length: n }, (_, i) => {
    const date = addDays(today, i - n + 1);
    return { date, present: days.has(date) };
  });
}

// ---------- owner summary ----------
export type FilterId = "active" | "expiring" | "expired" | "baaki" | "naye" | "present";
export const FILTER_IDS: FilterId[] = ["active", "expiring", "expired", "baaki", "naye", "present"];

export function matchesFilter(info: MemberInfo, f: FilterId): boolean {
  switch (f) {
    case "active":
      return info.status === "active";
    case "expiring":
      return info.status === "active" && info.daysLeft <= 7;
    case "expired":
      return info.status === "expired";
    case "baaki":
      return info.baaki > 0;
    case "naye":
      return info.status === "pending";
    case "present":
      return info.presentToday;
  }
}

export interface GymStats {
  total: number;
  active: number;
  expiring7: number;
  expiring3Names: string[];
  expired: number;
  expiredThisWeekNames: string[];
  paymentBaaki: number;
  baakiNames: string[];
  naye: number;
  pendingAmount: number;
  monthCollection: number;
  yesterdayCollection: number;
  presentToday: number;
  presentYesterday: number;
}

export function gymStats(members: Member[], today: string): GymStats {
  const s: GymStats = {
    total: members.length,
    active: 0,
    expiring7: 0,
    expiring3Names: [],
    expired: 0,
    expiredThisWeekNames: [],
    paymentBaaki: 0,
    baakiNames: [],
    naye: 0,
    pendingAmount: 0,
    monthCollection: 0,
    yesterdayCollection: 0,
    presentToday: 0,
    presentYesterday: 0,
  };
  const month = today.slice(0, 7);
  const yesterday = addDays(today, -1);
  for (const m of members) {
    const info = memberInfo(m, today);
    if (info.presentToday) s.presentToday++;
    if (visits(m).includes(yesterday)) s.presentYesterday++;
    if (info.status === "active") {
      s.active++;
      if (info.daysLeft <= 7) s.expiring7++;
      if (info.daysLeft <= 3) s.expiring3Names.push(firstName(m.name));
    } else if (info.status === "expired") {
      s.expired++;
      if (info.daysLeft >= -7) s.expiredThisWeekNames.push(firstName(m.name));
    } else {
      s.naye++;
    }
    if (info.baaki > 0) {
      s.paymentBaaki++;
      s.pendingAmount += info.baaki;
      s.baakiNames.push(firstName(m.name));
    }
    for (const p of m.periods) {
      if (!p.paid || !p.paidOn) continue;
      if (p.paidOn.slice(0, 7) === month) s.monthCollection += p.amount;
      if (p.paidOn === yesterday) s.yesterdayCollection += p.amount;
    }
  }
  return s;
}

const withNames = (n: number, names: string[], prefix = "") =>
  names.length > 0 ? `${n} (${prefix}${names.join(", ")})` : String(n);

export function dailyReport(
  members: Member[],
  today: string,
  s = gymStats(members, today),
): string {
  return [
    `${GYM.name} daily report — ${formatDate(today)}`,
    "",
    `Active members: ${s.active}`,
    `Expiring within 3 days: ${withNames(s.expiring3Names.length, s.expiring3Names)}`,
    `Expired: ${withNames(s.expired, s.expiredThisWeekNames, "this week: ")}`,
    `Payments due: ${s.paymentBaaki} / ${formatRs(s.pendingAmount)}${
      s.baakiNames.length > 0 ? ` (${s.baakiNames.join(", ")})` : ""
    }`,
    `Yesterday’s collection: ${formatRs(s.yesterdayCollection)}`,
    `Yesterday’s attendance: ${s.presentYesterday} members`,
  ].join("\n");
}
