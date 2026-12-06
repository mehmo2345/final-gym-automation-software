import { useState } from "react";
import { Button } from "@/components/ui/button";
import { findMemberLogin, type Member } from "@/lib/gym";
import { loginMember } from "@/lib/gym-store";
import { BrandMark, cardClass, Field, inputClass } from "./ui";

/** Member sign in: Mobile number + Gym ID, checked against saved member records. */
export function MemberLoginCard({
  members,
  initialCode = "",
  onSuccess,
}: {
  members: Member[];
  initialCode?: string;
  onSuccess: (m: Member) => void;
}) {
  const [phone, setPhone] = useState("");
  const [code, setCode] = useState(initialCode);
  const [error, setError] = useState("");

  return (
    <form
      noValidate
      className={`${cardClass} mx-auto max-w-sm space-y-4 p-6`}
      onSubmit={(e) => {
        e.preventDefault();
        const found = findMemberLogin(members, phone, code);
        if (!found) return setError("The mobile number and Gym ID do not match our records.");
        loginMember(found.code);
        onSuccess(found);
      }}
    >
      <div className="flex items-center gap-3">
        <BrandMark />
        <div>
          <h1 className="text-lg font-bold">Member sign in</h1>
          <p className="text-sm text-muted-foreground">
            View your membership, plan validity, and payment history.
          </p>
        </div>
      </div>
      <Field label="Mobile number" htmlFor="ml-phone">
        <input
          id="ml-phone"
          type="tel"
          inputMode="tel"
          autoComplete="tel"
          placeholder="03XX-XXXXXXX"
          maxLength={20}
          className={inputClass}
          value={phone}
          onChange={(e) => {
            setPhone(e.target.value);
            setError("");
          }}
        />
      </Field>
      <Field label="Gym ID" htmlFor="ml-code">
        <input
          id="ml-code"
          autoComplete="off"
          autoCapitalize="characters"
          placeholder="K12345"
          maxLength={12}
          className={`${inputClass} uppercase tracking-wider`}
          value={code}
          onChange={(e) => {
            setCode(e.target.value);
            setError("");
          }}
        />
      </Field>
      <p className="text-xs text-muted-foreground">
        Your Gym ID is printed on your membership card.
      </p>
      {error ? (
        <p role="alert" className="text-sm font-medium text-danger">
          {error}
        </p>
      ) : null}
      <Button type="submit" className="h-11 w-full text-base font-semibold">
        Sign in
      </Button>
    </form>
  );
}
