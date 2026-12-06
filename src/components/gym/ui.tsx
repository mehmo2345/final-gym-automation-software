import type { ReactNode } from "react";
import { Link } from "@tanstack/react-router";
import { cn } from "@/lib/utils";
import { GYM, PLANS, planLabel, type MemberStatus, type PlanId } from "@/lib/gym";

export const inputClass =
  "h-11 w-full rounded-xl border border-input bg-card px-3.5 text-sm text-foreground outline-hidden transition-all placeholder:text-muted-foreground/75 focus-visible:border-primary focus-visible:ring-4 focus-visible:ring-ring/15";

export const cardClass = "rounded-2xl border border-border/80 bg-card shadow-card";

export function Field({
  label,
  htmlFor,
  children,
  className,
}: {
  label: string;
  htmlFor: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("min-w-0 space-y-1.5", className)}>
      <label htmlFor={htmlFor} className="block text-xs font-semibold text-foreground">
        {label}
      </label>
      {children}
    </div>
  );
}

export function PlanSelect({
  id,
  value,
  onChange,
}: {
  id: string;
  value: PlanId;
  onChange: (id: PlanId) => void;
}) {
  return (
    <select
      id={id}
      className={inputClass}
      value={value}
      onChange={(e) => onChange(e.target.value as PlanId)}
    >
      {PLANS.map((p) => (
        <option key={p.id} value={p.id}>
          {planLabel(p)}
        </option>
      ))}
    </select>
  );
}

export function BrandMark({ className }: { className?: string }) {
  return (
    <span
      aria-hidden
      className={cn(
        "inline-flex size-10 shrink-0 items-center justify-center rounded-2xl bg-brand text-brand-foreground shadow-sm",
        className,
      )}
    >
      <svg viewBox="0 0 40 40" className="size-7" fill="none" aria-hidden="true">
        <path
          d="M10 20h20M13 14v12M9 16v8M27 14v12M31 16v8"
          stroke="currentColor"
          strokeWidth="3"
          strokeLinecap="round"
        />
        <path d="M17 27h6" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" />
      </svg>
    </span>
  );
}

export function Brand({ suffix }: { suffix?: string }) {
  return (
    <Link to="/" className="flex min-w-0 items-center gap-2.5 text-header-foreground">
      <BrandMark />
      <span className="truncate text-base font-bold tracking-tight sm:text-lg">
        {GYM.name}
        {suffix ? <span className="font-medium text-header-foreground/60"> — {suffix}</span> : null}
      </span>
    </Link>
  );
}

const badgeStyles: Record<MemberStatus | "paid", string> = {
  active: "bg-success-soft text-success",
  paid: "bg-success-soft text-success",
  pending: "bg-warning-soft text-warning",
  expired: "bg-danger-soft text-danger",
};
const badgeLabels: Record<MemberStatus | "paid", string> = {
  active: "Active",
  paid: "Paid",
  pending: "Pending",
  expired: "Expired",
};

export function StatusBadge({
  status,
  className,
}: {
  status: MemberStatus | "paid";
  className?: string;
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold",
        badgeStyles[status],
        className,
      )}
    >
      <span className="size-1.5 rounded-full bg-current" />
      {badgeLabels[status]}
    </span>
  );
}
