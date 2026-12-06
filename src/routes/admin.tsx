import { useEffect, useMemo, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { toast } from "sonner";
import { Check, KeyRound, Plus, Search, Settings2, UserCheck, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Brand, BrandMark, cardClass, Field, inputClass, StatusBadge } from "@/components/gym/ui";
import { RenewDialog, WalkInDialog } from "@/components/gym/dialogs";
import {
  attendanceSummary,
  dailyReport,
  FILTER_IDS,
  formatDate,
  formatRs,
  gymStats,
  matchesFilter,
  memberInfo,
  todayISO,
  type FilterId,
  type Member,
  type MemberInfo,
} from "@/lib/gym";
import {
  changeOwnerPin,
  checkIn,
  markPaid,
  undoCheckIn,
  useMembers,
  verifyOwnerPin,
} from "@/lib/gym-store";
import { cn } from "@/lib/utils";

const TITLE = "Owner dashboard — Fit Pro Gym";
const DESCRIPTION = "Members, payments, renewals and attendance in one place.";

export const Route = createFileRoute("/admin")({
  validateSearch: (search: Record<string, unknown>): { f?: FilterId } => {
    const f = search["f"];
    const match = FILTER_IDS.find((id) => id === f);
    return match ? { f: match } : {};
  },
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
  component: AdminPage,
});

function AdminPage() {
  const members = useMembers();
  const [authed, setAuthed] = useState<boolean>(false);
  const [loading, setLoading] = useState<boolean>(true);

  useEffect(() => {
    setLoading(false);
  }, []);

  if (loading || members === null) {
    return (
      <div className="min-h-screen bg-background">
        <div className="h-16 bg-header" />
      </div>
    );
  }

  if (!authed) {
    return (
      <PinGate
        onUnlock={() => {
          setAuthed(true);
        }}
      />
    );
  }

  return (
    <Dashboard
      members={members}
      onLogout={() => {
        setAuthed(false);
      }}
    />
  );
}

function PinGate({ onUnlock }: { onUnlock: () => void }) {
  const [pin, setPin] = useState("");
  const [error, setError] = useState("");

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (verifyOwnerPin(pin.trim())) {
      setError("");
      onUnlock();
    } else {
      setError("Incorrect Owner PIN. Please try again.");
    }
  };

  return (
    <div className="min-h-screen bg-background">
      <header className="sticky top-0 z-30 border-b border-white/10 bg-header/95 backdrop-blur-xl">
        <div className="mx-auto max-w-6xl px-4 py-3.5">
          <Brand suffix="Owner" />
        </div>
      </header>
      <main className="mx-auto max-w-sm px-4 py-14">
        <form noValidate className={`${cardClass} space-y-4 p-6`} onSubmit={handleSubmit}>
          <div className="flex items-center gap-3">
            <BrandMark />
            <div>
              <h1 className="text-lg font-bold">Owner sign in</h1>
            </div>
          </div>
          <Field label="Owner PIN" htmlFor="pin">
            <input
              id="pin"
              type="password"
              inputMode="numeric"
              autoComplete="off"
              maxLength={8}
              className={inputClass}
              value={pin}
              onChange={(e) => {
                setPin(e.target.value);
                setError("");
              }}
            />
          </Field>
          {error ? (
            <p role="alert" className="text-sm font-medium text-danger">
              {error}
            </p>
          ) : null}
          <Button type="submit" className="h-11 w-full text-base font-semibold">
            Sign in
          </Button>
        </form>
      </main>
    </div>
  );
}
const FILTER_LABELS: Record<FilterId, string> = {
  active: "Active",
  expiring: "Expiring within 7 days",
  expired: "Expired",
  baaki: "Payment due",
  naye: "Awaiting first payment",
  present: "Checked in today",
};

function Dashboard({ members, onLogout }: { members: Member[]; onLogout: () => void }) {
  const { f } = Route.useSearch();
  const navigate = Route.useNavigate();
  const [query, setQuery] = useState("");
  const [walkIn, setWalkIn] = useState(false);
  const [renewing, setRenewing] = useState<Member | null>(null);
  const [pinSettingsOpen, setPinSettingsOpen] = useState(false);

  const today = todayISO();
  const stats = useMemo(() => gymStats(members, today), [members, today]);
  const report = useMemo(() => dailyReport(members, today, stats), [members, today, stats]);
  const rows = useMemo(
    () => members.map((m) => ({ m, info: memberInfo(m, today), att: attendanceSummary(m, today) })),
    [members, today],
  );

  const q = query.trim().toLowerCase();
  const qDigits = q.replace(/\D/g, "");
  const visible = rows.filter(({ m, info }) => {
    if (f && !matchesFilter(info, f)) return false;
    if (!q) return true;
    return (
      m.name.toLowerCase().includes(q) ||
      m.code.toLowerCase().includes(q) ||
      (qDigits.length > 0 && m.phone.replace(/\D/g, "").includes(qDigits))
    );
  });

  const setFilter = (next: FilterId | null) =>
    void navigate({ to: ".", search: next ? { f: next } : {}, replace: true });

  const cards: { key: string; filter: FilterId | null; label: string; value: string }[] = [
    { key: "total", filter: null, label: "Total members", value: String(stats.total) },
    { key: "active", filter: "active", label: "Active", value: String(stats.active) },
    {
      key: "present",
      filter: "present",
      label: "Checked in today",
      value: String(stats.presentToday),
    },
    {
      key: "expiring",
      filter: "expiring",
      label: "Expiring within 7 days",
      value: String(stats.expiring7),
    },
    {
      key: "expired",
      filter: "expired",
      label: "Expired memberships",
      value: String(stats.expired),
    },
    {
      key: "baaki",
      filter: "baaki",
      label: "Members with a balance",
      value: String(stats.paymentBaaki),
    },
    { key: "naye", filter: "naye", label: "Awaiting first payment", value: String(stats.naye) },
    {
      key: "amount",
      filter: "baaki",
      label: "Outstanding balance",
      value: formatRs(stats.pendingAmount),
    },
    {
      key: "month",
      filter: null,
      label: "Collected this month",
      value: formatRs(stats.monthCollection),
    },
  ];

  return (
    <div className="min-h-screen bg-background">
      <header className="sticky top-0 z-30 border-b border-white/10 bg-header/95 backdrop-blur-xl">
        <div className="mx-auto grid max-w-7xl grid-cols-[minmax(0,1fr)_auto] items-center gap-3 px-4 py-3.5">
          <Brand suffix="Owner" />
          <div className="flex items-center gap-2">
            <Button
              onClick={() => setWalkIn(true)}
              className="bg-brand text-brand-foreground hover:bg-brand-strong"
            >
              <Plus /> Add member
            </Button>
            <Button
              variant="onDark"
              aria-label="Change owner PIN"
              onClick={() => setPinSettingsOpen(true)}
            >
              <Settings2 /> <span className="hidden sm:inline">Settings</span>
            </Button>
            <Button variant="onDark" onClick={onLogout}>
              Sign out
            </Button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-7xl space-y-7 px-4 py-8 sm:px-6 lg:px-8">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.18em] text-primary">Overview</p>
            <h1 className="mt-1 text-3xl font-extrabold tracking-tight sm:text-4xl">
              Member operations
            </h1>
            <p className="mt-1 text-sm text-muted-foreground">
              Memberships, payments, and daily attendance.
            </p>
          </div>
          <p className="rounded-full bg-card px-4 py-2 text-sm font-semibold text-muted-foreground shadow-card">
            {formatDate(today)}
          </p>
        </div>
        <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
          {cards.map((c) => {
            const selected = c.filter !== null && c.filter === f && c.key !== "amount";
            const body = (
              <>
                <span className="block text-xs font-medium text-muted-foreground">{c.label}</span>
                <span
                  className={cn(
                    "mt-1.5 block truncate text-2xl font-extrabold tracking-tight",
                    c.key === "active" && "text-primary",
                  )}
                >
                  {c.value}
                </span>
              </>
            );
            const base = cn(
              cardClass,
              "block h-full w-full rounded-2xl p-5 text-left transition-all duration-200 hover:-translate-y-0.5 hover:shadow-lg",
              c.key === "active" && "border-l-4 border-l-teal-bright",
              selected && "border-teal-bright ring-2 ring-teal-bright/40",
            );
            return (
              <li key={c.key}>
                {c.filter ? (
                  <button
                    type="button"
                    aria-pressed={selected}
                    className={cn(
                      base,
                      "cursor-pointer transition-colors hover:border-teal-bright",
                    )}
                    onClick={() => setFilter(f === c.filter ? null : c.filter)}
                  >
                    {body}
                  </button>
                ) : (
                  <div className={base}>{body}</div>
                )}
              </li>
            );
          })}
        </ul>

        <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_300px]">
          <section
            className={`${cardClass} min-w-0 overflow-hidden rounded-2xl`}
            aria-label="Members"
          >
            <div className="flex flex-wrap items-center gap-3 border-b border-border p-4">
              <button
                type="button"
                onClick={() => setFilter(null)}
                className={cn(
                  "cursor-pointer rounded-full px-3.5 py-1.5 text-sm font-semibold transition-colors",
                  f
                    ? "bg-muted text-foreground hover:bg-accent"
                    : "bg-primary text-primary-foreground",
                )}
              >
                All members ({stats.total})
              </button>
              {f ? (
                <button
                  type="button"
                  onClick={() => setFilter(null)}
                  className="inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-primary px-3.5 py-1.5 text-sm font-semibold text-primary-foreground"
                >
                  {FILTER_LABELS[f]} ({rows.filter((r) => matchesFilter(r.info, f)).length})
                  <X className="size-3.5" aria-label="Clear filter" />
                </button>
              ) : null}
              <div className="relative ml-auto w-full sm:w-60">
                <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
                <input
                  type="search"
                  aria-label="Search name, phone, or Gym ID"
                  placeholder="Name, phone, or Gym ID"
                  className={cn(inputClass, "pl-9")}
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                />
              </div>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[620px] text-xs sm:text-sm">
                <thead>
                  <tr className="border-b border-border text-left text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                    <th className="px-3 py-3">Member</th>
                    <th className="px-2 py-2.5">Plan</th>
                    <th className="px-2 py-2.5">Expires</th>
                    <th className="px-2 py-2.5">Status</th>
                    <th className="px-2 py-2.5">Balance</th>
                    <th className="px-2 py-2.5">Attendance</th>
                    <th className="px-2 py-2.5 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {visible.map(({ m, info, att }) => (
                    <tr key={m.code} className="hover:bg-muted/60">
                      <td className="px-2 py-2.5">
                        <p className="font-semibold">{m.name}</p>
                        <p className="text-xs text-muted-foreground">{m.phone}</p>
                        <p className="text-xs font-medium text-primary">Gym ID: {m.code}</p>
                      </td>
                      <td className="whitespace-nowrap px-2 py-2.5">
                        {info.plan.name}
                        {m.cardio ? (
                          <p className="text-xs text-muted-foreground">Cardio add-on</p>
                        ) : null}
                      </td>
                      <td className="whitespace-nowrap px-2 py-2.5">
                        <p className="font-medium">
                          {info.validTill ? formatDate(info.validTill) : "—"}
                        </p>
                        <DaysNote info={info} />
                      </td>
                      <td className="whitespace-nowrap px-2 py-2.5">
                        <StatusBadge status={info.status} />
                      </td>
                      <td className="whitespace-nowrap px-2 py-2.5 font-semibold">
                        {info.baaki > 0 ? (
                          <span className="text-warning">{formatRs(info.baaki)}</span>
                        ) : (
                          "—"
                        )}
                      </td>
                      <td className="whitespace-nowrap px-2 py-2.5">
                        {att.presentToday ? (
                          <p className="font-semibold text-success">Checked in today ✓</p>
                        ) : (
                          <p className="text-muted-foreground">Not checked in today</p>
                        )}
                        <p className="text-xs text-muted-foreground">
                          This month: {att.thisMonth} visits
                        </p>
                      </td>
                      <td className="px-2 py-2.5">
                        <div className="ml-auto flex max-w-40 flex-wrap justify-end gap-1">
                          {att.presentToday ? (
                            <Button
                              size="sm"
                              variant="outline"
                              className="h-7 px-2 text-xs"
                              aria-label={`Undo check-in — ${m.name}`}
                              onClick={() => {
                                undoCheckIn(m.code);
                                toast.success(`${m.name}: today’s check-in was removed`);
                              }}
                            >
                              <X className="size-3.5" /> Undo
                            </Button>
                          ) : (
                            <Button
                              size="sm"
                              variant="outline"
                              className="h-7 px-2 text-xs"
                              aria-label={`Check in — ${m.name}`}
                              disabled={info.status !== "active"}
                              title={
                                info.status !== "active"
                                  ? "Only active memberships can check in"
                                  : undefined
                              }
                              onClick={() => {
                                if (checkIn(m.code)) toast.success(`${m.name}: checked in today`);
                              }}
                            >
                              <UserCheck className="size-3.5" /> Check in
                            </Button>
                          )}
                          {info.baaki > 0 ? (
                            <Button
                              size="sm"
                              className="h-7 px-2 text-xs"
                              aria-label={`Paid — ${m.name}`}
                              onClick={() => {
                                markPaid(m.code);
                                toast.success(`${m.name}: ${formatRs(info.baaki)} paid`, {
                                  description: "Membership payment marked as received.",
                                });
                              }}
                            >
                              <Check className="size-3.5" /> Paid
                            </Button>
                          ) : null}
                          <Button
                            size="sm"
                            variant="outline"
                            className="h-7 px-2 text-xs"
                            aria-label={`Renew — ${m.name}`}
                            disabled={info.status === "pending"}
                            title={
                              info.status === "pending"
                                ? "Record the first payment before renewing"
                                : undefined
                            }
                            onClick={() => setRenewing(m)}
                          >
                            Renew
                          </Button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {visible.length === 0 ? (
                <div className="px-4 py-10 text-center">
                  <p className="text-sm font-semibold">
                    {members.length === 0 ? "No members yet" : "No matching members"}
                  </p>
                  <p className="mt-1 text-sm text-muted-foreground">
                    {members.length === 0
                      ? "Add a member to create their Gym ID and start tracking attendance."
                      : "Try a different name, phone number, or Gym ID."}
                  </p>
                  {members.length === 0 ? (
                    <Button className="mt-4" onClick={() => setWalkIn(true)}>
                      <Plus /> Add first member
                    </Button>
                  ) : null}
                </div>
              ) : null}
            </div>
          </section>

          <aside className="space-y-6">
            <section className="rounded-2xl bg-header p-6 text-header-foreground shadow-card">
              <h2 className="text-sm font-bold">Owner report</h2>
              <p className="mt-2 text-xs text-header-foreground/70">
                Current member and attendance totals
              </p>
              <p
                data-testid="daily-report"
                className="mt-4 whitespace-pre-line rounded-xl rounded-tl-sm bg-header-raised p-4 text-sm leading-relaxed text-header-foreground/90"
              >
                {report}
              </p>
            </section>
          </aside>
        </div>
      </main>

      <WalkInDialog open={walkIn} onOpenChange={setWalkIn} />
      <RenewDialog member={renewing} onClose={() => setRenewing(null)} />
      <ChangePinDialog open={pinSettingsOpen} onOpenChange={setPinSettingsOpen} />
    </div>
  );
}

function DaysNote({ info }: { info: MemberInfo }) {
  if (info.status === "pending")
    return <p className="text-xs text-warning">Membership activates after payment</p>;
  if (typeof info.daysLeft !== "number" || Number.isNaN(info.daysLeft)) return null;
  if (info.status === "expired")
    return <p className="text-xs text-danger">Expired {Math.abs(info.daysLeft)} days ago</p>;
  return (
    <p
      className={cn(
        "text-xs",
        info.daysLeft <= 3 ? "font-semibold text-warning" : "text-muted-foreground",
      )}
    >
      {info.daysLeft} days remaining
    </p>
  );
}

function ChangePinDialog({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const [currentPin, setCurrentPin] = useState("");
  const [newPin, setNewPin] = useState("");
  const [confirmPin, setConfirmPin] = useState("");
  const [error, setError] = useState("");

  function submit(event: React.FormEvent) {
    event.preventDefault();
    if (!/^\d{4,8}$/.test(newPin)) return setError("Choose an owner PIN containing 4 to 8 digits.");
    if (newPin !== confirmPin) return setError("The new PINs do not match.");
    if (!changeOwnerPin(currentPin, newPin))
      return setError("The current PIN is incorrect, or this browser could not save the change.");
    toast.success("Owner PIN updated");
    setCurrentPin("");
    setNewPin("");
    setConfirmPin("");
    setError("");
    onOpenChange(false);
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="rounded-3xl sm:max-w-md">
        <DialogHeader>
          <div className="mb-2 flex size-12 items-center justify-center rounded-2xl bg-brand-soft text-primary">
            <KeyRound />
          </div>
          <DialogTitle>Change owner PIN</DialogTitle>
          <DialogDescription>
            Choose a new 4–8 digit PIN. It will be saved in this browser.
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={submit} className="space-y-4">
          <Field label="Current PIN" htmlFor="current-owner-pin">
            <input
              id="current-owner-pin"
              type="password"
              inputMode="numeric"
              autoComplete="current-password"
              className={inputClass}
              value={currentPin}
              onChange={(event) => {
                setCurrentPin(event.target.value);
                setError("");
              }}
            />
          </Field>
          <Field label="New PIN" htmlFor="new-owner-pin">
            <input
              id="new-owner-pin"
              type="password"
              inputMode="numeric"
              autoComplete="new-password"
              maxLength={8}
              className={inputClass}
              value={newPin}
              onChange={(event) => {
                setNewPin(event.target.value);
                setError("");
              }}
            />
          </Field>
          <Field label="Confirm new PIN" htmlFor="confirm-owner-pin">
            <input
              id="confirm-owner-pin"
              type="password"
              inputMode="numeric"
              autoComplete="new-password"
              maxLength={8}
              className={inputClass}
              value={confirmPin}
              onChange={(event) => {
                setConfirmPin(event.target.value);
                setError("");
              }}
            />
          </Field>
          {error ? (
            <p role="alert" className="text-sm font-medium text-danger">
              {error}
            </p>
          ) : null}
          <Button type="submit" className="h-11 w-full">
            Update PIN
          </Button>
          <p className="text-xs leading-relaxed text-muted-foreground">
            This PIN is saved in this browser only. Server-side authentication is required for
            secure access across devices.
          </p>
        </form>
      </DialogContent>
    </Dialog>
  );
}
