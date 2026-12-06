import { useState } from "react";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { toast } from "sonner";
import { AlertTriangle, CalendarCheck, Clock, Copy, LogOut, MessageCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Brand, cardClass, PlanSelect, StatusBadge } from "@/components/gym/ui";
import { MemberLoginCard } from "@/components/gym/member-login";
import {
  attendanceSummary,
  formatDate,
  formatRs,
  GYM,
  membershipPrice,
  memberInfo,
  nextStart,
  periodEnd,
  planById,
  planProgress,
  recentDays,
  todayISO,
  type Member,
  type PlanId,
} from "@/lib/gym";
import { logoutMember, renewMember, useMembers, useMemberSession } from "@/lib/gym-store";
import { cn } from "@/lib/utils";

const TITLE = "Member portal — Fit Pro Gym";
const DESCRIPTION = "View your membership, plan validity, attendance, and renewals.";

export const Route = createFileRoute("/member/$code")({
  head: () => ({
    meta: [
      { title: TITLE },
      { name: "description", content: DESCRIPTION },
      { property: "og:title", content: TITLE },
      { property: "og:description", content: DESCRIPTION },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: MemberPage,
});

function MemberPage() {
  const { code } = Route.useParams();
  const navigate = useNavigate();
  const members = useMembers();
  const session = useMemberSession();
  const loading = members === null || session === undefined;
  const isOwnPage = typeof session === "string" && session.toLowerCase() === code.toLowerCase();
  const member = isOwnPage
    ? members?.find((m) => m.code.toLowerCase() === code.toLowerCase())
    : undefined;

  return (
    <div className="min-h-screen bg-background">
      <header className="bg-header">
        <div className="mx-auto grid max-w-2xl grid-cols-[minmax(0,1fr)_auto] items-center gap-3 px-4 py-3">
          <Brand />
          {isOwnPage ? (
            <Button
              variant="onDark"
              size="sm"
              onClick={() => {
                logoutMember();
                toast.success("You have signed out.");
              }}
            >
              <LogOut /> Logout
            </Button>
          ) : null}
        </div>
      </header>
      <main className="mx-auto max-w-2xl space-y-5 px-4 py-6">
        {loading ? (
          <div className="h-64 rounded-2xl bg-teal-deep" />
        ) : !isOwnPage ? (
          <div className="py-6">
            <MemberLoginCard
              key={code}
              members={members}
              initialCode={code.toUpperCase()}
              onSuccess={(m) => {
                if (m.code.toLowerCase() !== code.toLowerCase())
                  void navigate({ to: "/member/$code", params: { code: m.code } });
              }}
            />
          </div>
        ) : member ? (
          <MemberView member={member} />
        ) : (
          <div className={`${cardClass} p-8 text-center`}>
            <h1 className="text-lg font-bold">Member not found</h1>
            <p className="mt-2 text-sm text-muted-foreground">
              Member record is not available in this browser. Contact the gym owner to check your
              Gym ID.
            </p>
          </div>
        )}
        <footer className="flex flex-wrap items-center justify-between gap-3 pt-2 text-sm text-muted-foreground">
          <Button asChild variant="outline">
            <Link to="/">← Home</Link>
          </Button>
          <p>Fit Pro Gym member portal</p>
        </footer>
      </main>
    </div>
  );
}

function waLink(text: string) {
  const digits = GYM.whatsapp.replace(/\D/g, "");
  return `https://wa.me/92${digits.slice(1)}?text=${encodeURIComponent(text)}`;
}

function MemberView({ member }: { member: Member }) {
  const today = todayISO();
  const info = memberInfo(member, today);
  const progress = planProgress(member, today);
  const [planId, setPlanId] = useState<PlanId>(info.plan.id);
  const plan = planById(planId);
  const hasDue = info.baaki > 0;
  const payable = hasDue ? info.baaki : membershipPrice(plan, member.cardio);
  const renewalPrice = membershipPrice(plan, member.cardio);
  const start = nextStart(member, today);
  const newEnd = periodEnd(start, plan.days);

  return (
    <>
      <section className="rounded-2xl bg-linear-to-br from-teal-deep to-primary p-6 text-primary-foreground shadow-card sm:p-7">
        <div className="flex items-center justify-between gap-3">
          <p className="text-xs font-semibold uppercase tracking-widest text-primary-foreground/75">
            {GYM.name} • Member
          </p>
          <StatusBadge status={info.status} />
        </div>
        <h1 className="mt-4 text-2xl font-bold tracking-tight sm:text-3xl">{member.name}</h1>
        <p className="text-sm text-primary-foreground/75">
          {info.plan.name}
          {member.cardio ? " • Cardio add-on" : ""}
          {member.goal ? ` • Goal: ${member.goal}` : ""}
        </p>
        <div className="mt-5" data-testid="days-counter">
          {info.status === "active" ? (
            <>
              <p className="text-6xl font-extrabold leading-none tracking-tight text-brand">
                {info.daysLeft} days
              </p>
              <p className="mt-1 text-sm font-medium text-primary-foreground/80">remaining</p>
            </>
          ) : info.status === "expired" ? (
            <>
              <p className="text-5xl font-extrabold leading-none tracking-tight text-brand">
                Expired
              </p>
              <p className="mt-1 text-sm font-medium text-primary-foreground/80">
                {-info.daysLeft} days ago
              </p>
            </>
          ) : (
            <>
              <p className="text-5xl font-extrabold leading-none tracking-tight text-brand">
                {formatRs(info.baaki)}
              </p>
              <p className="mt-1 text-sm font-medium text-primary-foreground/80">
                Payment due — your plan will activate when payment is confirmed
              </p>
            </>
          )}
        </div>
        {progress ? (
          <div className="mt-5">
            <div
              role="progressbar"
              aria-label="Plan days used"
              aria-valuemin={0}
              aria-valuemax={progress.total}
              aria-valuenow={progress.used}
              className="h-2 overflow-hidden rounded-full bg-primary-foreground/20"
            >
              <div
                className="h-full rounded-full bg-brand"
                style={{ width: `${progress.percent}%` }}
              />
            </div>
            <p className="mt-1.5 text-xs text-primary-foreground/75">
              {progress.used} / {progress.total} days used
            </p>
          </div>
        ) : null}
        <dl className="mt-6 grid grid-cols-2 gap-x-4 gap-y-3 border-t border-primary-foreground/20 pt-4 text-sm sm:grid-cols-4">
          <Meta label="Expires" value={formatDate(info.validTill)} />
          <Meta label="Member since" value={formatDate(member.joinedOn)} />
          <Meta label="Phone" value={member.phone} />
          <Meta label="Gym ID" value={member.code} />
        </dl>
      </section>

      <Notice info={info} />

      <AttendanceCard member={member} canMark={info.status === "active"} today={today} />

      <section className={`${cardClass} p-5 sm:p-6`}>
        <h2 className="text-base font-bold">Payment details</h2>
        <div className="mt-4 grid gap-5 sm:grid-cols-[auto_minmax(0,1fr)]">
          <div className="flex min-h-28 items-center justify-center rounded-xl bg-muted p-4 text-center text-sm text-muted-foreground sm:max-w-44">
            Ask the gym team for payment instructions.
          </div>
          <dl className="min-w-0 divide-y divide-border text-sm">
            <CopyRow
              label="Payable amount"
              value={formatRs(payable)}
              copy={String(payable)}
              strong
            />
            {GYM.raastId ? <CopyRow label="Raast ID" value={GYM.raastId} /> : null}
            {GYM.iban ? (
              <CopyRow label={`${GYM.bankName} • ${GYM.accountTitle}`} value={GYM.iban} />
            ) : null}
            {GYM.jazzcash ? <CopyRow label="JazzCash" value={GYM.jazzcash} /> : null}
            {GYM.easypaisa ? <CopyRow label="Easypaisa" value={GYM.easypaisa} /> : null}
          </dl>
        </div>
        <p className="mt-4 rounded-xl bg-brand-soft px-4 py-3 text-sm leading-relaxed">
          After payment, share your receipt with the gym team or confirm at the front desk. Your
          membership activates when payment is confirmed.
        </p>
        {GYM.whatsapp ? (
          <Button asChild variant="outline" className="mt-4 h-10 w-full font-semibold sm:w-auto">
            <a
              href={waLink(
                `Hello, this is ${member.name} (Gym ID ${member.code}). I have paid ${formatRs(payable)}. My receipt is attached.`,
              )}
              target="_blank"
              rel="noopener noreferrer"
            >
              <MessageCircle /> Send receipt via WhatsApp
            </a>
          </Button>
        ) : null}
      </section>

      <section id="renew" className={`${cardClass} scroll-mt-6 p-5 sm:p-6`}>
        <h2 className="text-base font-bold">Renew your membership</h2>
        {hasDue ? (
          <p className="mt-2 text-sm text-muted-foreground">
            {formatRs(info.baaki)} is due. Your next renewal will be available after payment is
            confirmed.
          </p>
        ) : (
          <>
            <p className="mt-1 text-sm text-muted-foreground">
              Your new plan starts {formatDate(start)}
            </p>
            <div className="mt-4 grid gap-3 sm:grid-cols-[minmax(0,1fr)_auto]">
              <PlanSelect id="m-plan" value={planId} onChange={setPlanId} />
              <Button
                className="h-10 px-6 font-semibold"
                onClick={() => {
                  renewMember(member.code, planId, false, null);
                  toast.success("Renewal request submitted", {
                    description: `${formatRs(renewalPrice)} is due. Your membership updates when payment is confirmed.`,
                  });
                }}
              >
                Renew membership
              </Button>
            </div>
            <label htmlFor="m-plan" className="sr-only">
              Plan
            </label>
            <p className="mt-3 text-sm" data-testid="renew-summary">
              <strong className="font-extrabold">{formatRs(renewalPrice)}</strong>{" "}
              <span className="text-muted-foreground">
                • {plan.days} days{member.cardio ? " • Cardio included" : ""} • valid until{" "}
                {formatDate(newEnd)}
              </span>
            </p>
          </>
        )}
      </section>

      <section className={`${cardClass} overflow-hidden`}>
        <h2 className="p-5 pb-3 text-base font-bold sm:px-6">Payment history</h2>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[480px] text-sm">
            <thead>
              <tr className="border-y border-border text-left text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                <th className="px-5 py-2.5 sm:px-6">Plan</th>
                <th className="px-3 py-2.5">Period</th>
                <th className="px-3 py-2.5">Amount</th>
                <th className="px-5 py-2.5 sm:px-6">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {[...member.periods].reverse().map((p) => (
                <tr key={p.id}>
                  <td className="px-5 py-3 font-semibold sm:px-6">{planById(p.planId).name}</td>
                  <td className="px-3 py-3 text-muted-foreground">
                    {formatDate(p.start)} – {formatDate(p.end)}
                  </td>
                  <td className="px-3 py-3 font-semibold">{formatRs(p.amount)}</td>
                  <td className="px-5 py-3 sm:px-6">
                    <StatusBadge status={p.paid ? "paid" : "pending"} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </>
  );
}

function AttendanceCard({
  member,
  canMark,
  today,
}: {
  member: Member;
  canMark: boolean;
  today: string;
}) {
  const att = attendanceSummary(member, today);
  const days = recentDays(member, today, 14);
  return (
    <section className={`${cardClass} p-5 sm:p-6`} aria-labelledby="attendance-title">
      <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3">
        <div className="min-w-0">
          <h2 id="attendance-title" className="text-base font-bold">
            Attendance
          </h2>
          <p className="text-sm text-muted-foreground">
            {att.lastVisit ? `Last visit: ${formatDate(att.lastVisit)}` : "No visits recorded yet"}
          </p>
        </div>
        {att.presentToday ? (
          <p
            data-testid="checked-in"
            className="inline-flex items-center gap-1.5 rounded-full bg-success-soft px-3 py-1.5 text-sm font-semibold text-success"
          >
            <CalendarCheck className="size-4" aria-hidden /> Checked in today
          </p>
        ) : null}
      </div>
      {!att.presentToday ? (
        <p className="mt-3 text-sm text-muted-foreground">
          {canMark
            ? "You have not checked in today. Ask the gym team to record your visit."
            : "Attendance is available with an active membership."}
        </p>
      ) : null}
      <dl className="mt-4 grid grid-cols-3 gap-3 text-center">
        {[
          ["This month", `${att.thisMonth} days`],
          ["Visit streak", `${att.streak} days`],
          ["Total", `${att.total} days`],
        ].map(([label, value]) => (
          <div key={label} className="rounded-xl bg-muted px-2 py-3">
            <dt className="text-xs text-muted-foreground">{label}</dt>
            <dd className="text-lg font-extrabold">{value}</dd>
          </div>
        ))}
      </dl>
      <p className="mt-5 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
        Last 14 days
      </p>
      <ol className="mt-2 grid grid-cols-7 gap-1.5">
        {days.map((d) => (
          <li
            key={d.date}
            aria-label={`${formatDate(d.date)} — ${d.present ? "Visited" : "No visit"}`}
            className={cn(
              "rounded-lg py-2 text-center text-xs font-semibold",
              d.present ? "bg-success-soft text-success" : "bg-muted text-muted-foreground",
              d.date === today && "ring-2 ring-teal-bright/50",
            )}
          >
            {Number(d.date.slice(8))}
          </li>
        ))}
      </ol>
    </section>
  );
}

function Notice({ info }: { info: ReturnType<typeof memberInfo> }) {
  let tone: "warning" | "danger";
  let text: string;
  let action: string | null = "Renew membership";
  if (info.baaki > 0) {
    tone = "warning";
    text = `${formatRs(info.baaki)} is due. Contact the gym to arrange payment.`;
    action = null;
  } else if (info.status === "expired") {
    tone = "danger";
    text = "Your membership has expired. Renew your plan to continue training.";
  } else if (info.status === "active" && info.daysLeft <= 3) {
    tone = "warning";
    text =
      info.daysLeft === 0
        ? "Your membership expires today."
        : `Your membership expires in ${info.daysLeft} days.`;
  } else {
    return null;
  }
  const Icon = tone === "danger" ? AlertTriangle : Clock;
  return (
    <div
      role="status"
      className={cn(
        "grid grid-cols-[auto_minmax(0,1fr)] items-center gap-3 rounded-2xl px-4 py-3 text-sm font-medium sm:grid-cols-[auto_minmax(0,1fr)_auto]",
        tone === "danger" ? "bg-danger-soft text-danger" : "bg-warning-soft text-warning",
      )}
    >
      <Icon className="size-5 shrink-0" aria-hidden />
      <p>{text}</p>
      {action ? (
        <Button asChild variant="brand" size="sm" className="col-span-2 sm:col-span-1">
          <a href="#renew">{action}</a>
        </Button>
      ) : null}
    </div>
  );
}

function Meta({ label, value }: { label: string; value: string }) {
  return (
    <div className="min-w-0">
      <dt className="text-xs text-primary-foreground/65">{label}</dt>
      <dd className="truncate font-semibold">{value}</dd>
    </div>
  );
}

function CopyRow({
  label,
  value,
  copy,
  strong,
}: {
  label: string;
  value: string;
  copy?: string;
  strong?: boolean;
}) {
  return (
    <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 py-2.5">
      <div className="min-w-0">
        <dt className="text-xs text-muted-foreground">{label}</dt>
        <dd className={strong ? "text-lg font-extrabold" : "break-all font-semibold"}>{value}</dd>
      </div>
      <Button
        type="button"
        variant="outline"
        size="sm"
        aria-label={`Copy ${label}`}
        onClick={() => {
          void navigator.clipboard
            .writeText(copy ?? value)
            .then(() => toast.success(`${label} copied`))
            .catch(() => toast.error("Could not copy. Please copy it manually."));
        }}
      >
        <Copy /> Copy
      </Button>
    </div>
  );
}
