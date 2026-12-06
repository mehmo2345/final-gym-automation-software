import { useEffect, useState, type FormEvent } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  formatDate,
  formatRs,
  membershipPrice,
  nextStart,
  normalizePhone,
  PAYMENT_MODES,
  planById,
  todayISO,
  type Member,
  type PlanId,
} from "@/lib/gym";
import { addMember, renewMember } from "@/lib/gym-store";
import { Field, inputClass, PlanSelect } from "./ui";

export function WalkInDialog({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (o: boolean) => void;
}) {
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [planId, setPlanId] = useState<PlanId>("monthly");
  const [start, setStart] = useState("");
  const [fee, setFee] = useState("yes");
  const [payment, setPayment] = useState("paid");
  const [mode, setMode] = useState<string>(PAYMENT_MODES[0]);
  const [goal, setGoal] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    if (open) {
      setName("");
      setPhone("");
      setPlanId("monthly");
      setStart(todayISO());
      setFee("yes");
      setPayment("paid");
      setMode(PAYMENT_MODES[0]);
      setGoal("");
      setError("");
    }
  }, [open]);

  function submit(e: FormEvent) {
    e.preventDefault();
    const cleanName = name.trim();
    const cleanPhone = normalizePhone(phone);
    if (!cleanName) return setError("Please enter the member name.");
    if (!cleanPhone)
      return setError("Enter a valid Pakistani mobile number, for example 0300-1234567.");
    if (!start) return setError("Please select a start date.");
    const paid = payment === "paid";
    const m = addMember({
      name: cleanName.slice(0, 80),
      phone: cleanPhone,
      gender: null,
      age: null,
      goal: goal.trim().slice(0, 80) || null,
      planId,
      start,
      joiningFee: fee === "yes",
      paid,
      mode: paid ? mode : null,
    });
    toast.success(`${m.name} added successfully`, {
      description: paid
        ? "Payment received. Member record updated."
        : `Gym ID ${m.code} created. Payment is pending.`,
    });
    onOpenChange(false);
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[92vh] overflow-y-auto rounded-2xl sm:max-w-xl">
        <DialogHeader>
          <DialogTitle>Add a member</DialogTitle>
          <DialogDescription>Create a membership for a new or walk-in member.</DialogDescription>
        </DialogHeader>
        <form onSubmit={submit} className="grid gap-4 sm:grid-cols-2" noValidate>
          <Field label="Full name" htmlFor="w-name">
            <input
              id="w-name"
              className={inputClass}
              value={name}
              onChange={(e) => setName(e.target.value)}
              maxLength={80}
            />
          </Field>
          <Field label="Mobile number" htmlFor="w-phone">
            <input
              id="w-phone"
              type="tel"
              inputMode="tel"
              placeholder="03XX-XXXXXXX"
              className={inputClass}
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              maxLength={20}
            />
          </Field>
          <Field label="Membership plan" htmlFor="w-plan">
            <PlanSelect id="w-plan" value={planId} onChange={setPlanId} />
          </Field>
          <Field label="Start date" htmlFor="w-start">
            <input
              id="w-start"
              type="date"
              className={inputClass}
              value={start}
              onChange={(e) => setStart(e.target.value)}
            />
          </Field>
          <Field label="Joining fee" htmlFor="w-fee">
            <select
              id="w-fee"
              className={inputClass}
              value={fee}
              onChange={(e) => setFee(e.target.value)}
            >
              <option value="yes">Yes (Rs 1,000)</option>
              <option value="no">No</option>
            </select>
          </Field>
          <Field label="Payment" htmlFor="w-payment">
            <select
              id="w-payment"
              className={inputClass}
              value={payment}
              onChange={(e) => setPayment(e.target.value)}
            >
              <option value="paid">Paid</option>
              <option value="baaki">Pending</option>
            </select>
          </Field>
          <Field label="Payment method" htmlFor="w-mode">
            <select
              id="w-mode"
              className={inputClass}
              value={mode}
              onChange={(e) => setMode(e.target.value)}
            >
              {PAYMENT_MODES.map((m) => (
                <option key={m}>{m}</option>
              ))}
            </select>
          </Field>
          <Field label="Fitness goal" htmlFor="w-goal">
            <input
              id="w-goal"
              className={inputClass}
              placeholder="Strength, conditioning…"
              value={goal}
              onChange={(e) => setGoal(e.target.value)}
              maxLength={80}
            />
          </Field>
          {error ? (
            <p role="alert" className="text-sm font-medium text-danger sm:col-span-2">
              {error}
            </p>
          ) : null}
          <Button
            type="submit"
            size="lg"
            className="h-11 w-full text-base font-semibold sm:col-span-2"
          >
            Add member
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}

export function RenewDialog({ member, onClose }: { member: Member | null; onClose: () => void }) {
  const [planId, setPlanId] = useState<PlanId>("monthly");
  const [payment, setPayment] = useState("paid");
  const [mode, setMode] = useState<string>(PAYMENT_MODES[0]);

  useEffect(() => {
    if (member) {
      const last = member.periods[member.periods.length - 1];
      setPlanId(last ? last.planId : "monthly");
      setPayment("paid");
      setMode(PAYMENT_MODES[0]);
    }
  }, [member]);

  const start = member ? nextStart(member, todayISO()) : "";
  const plan = planById(planId);
  const total = membershipPrice(plan, member?.cardio);

  return (
    <Dialog open={member !== null} onOpenChange={(o) => (o ? undefined : onClose())}>
      <DialogContent className="rounded-2xl sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Renew membership — {member?.name}</DialogTitle>
          <DialogDescription>
            Your new plan starts {start ? formatDate(start) : ""} • {formatRs(total)} • {plan.days}{" "}
            days
            {member?.cardio ? " • includes Cardio" : ""}
          </DialogDescription>
        </DialogHeader>
        <form
          className="grid gap-4 sm:grid-cols-2"
          onSubmit={(e) => {
            e.preventDefault();
            if (!member) return;
            const paid = payment === "paid";
            renewMember(member.code, planId, paid, paid ? mode : null);
            toast.success(`${member.name} membership renewed`, {
              description: paid
                ? "Payment received. Member record updated."
                : "Payment is pending. Mark it as paid to activate the membership.",
            });
            onClose();
          }}
        >
          <Field label="Membership plan" htmlFor="r-plan" className="sm:col-span-2">
            <PlanSelect id="r-plan" value={planId} onChange={setPlanId} />
          </Field>
          <Field label="Payment" htmlFor="r-payment">
            <select
              id="r-payment"
              className={inputClass}
              value={payment}
              onChange={(e) => setPayment(e.target.value)}
            >
              <option value="paid">Paid</option>
              <option value="baaki">Pending</option>
            </select>
          </Field>
          <Field label="Payment method" htmlFor="r-mode">
            <select
              id="r-mode"
              className={inputClass}
              value={mode}
              onChange={(e) => setMode(e.target.value)}
            >
              {PAYMENT_MODES.map((m) => (
                <option key={m}>{m}</option>
              ))}
            </select>
          </Field>
          <Button
            type="submit"
            size="lg"
            className="h-11 w-full text-base font-semibold sm:col-span-2"
          >
            Save renewal
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}
