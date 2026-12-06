// Member records are saved in this browser and shared by the join and owner pages.
import { useSyncExternalStore } from "react";
import {
  applyCheckIn,
  applyPaid,
  applyRenew,
  applyUndoCheckIn,
  buildMember,
  canCheckIn,
  todayISO,
  type Member,
  type NewMemberInput,
  type PlanId,
} from "./gym";

const KEY = "powerzone-members-v2";
const LEGACY_KEY = "powerzone-demo-v1";
let cache: Member[] | null = null;
const listeners = new Set<() => void>();

function isDemoMember(member: Member): boolean {
  // These IDs were used by the original seeded dashboard. Real member IDs are
  // generated randomly and never use the KDEMO prefix.
  return (
    /^KDEMO\d+$/i.test(member.code) ||
    ["Member One", "Member Two", "Rohit Sharma", "Manish Gupta"].includes(member.name)
  );
}

function read(): Member[] {
  if (cache) return cache;
  try {
    const raw = window.localStorage.getItem(KEY) ?? window.localStorage.getItem(LEGACY_KEY);
    const parsed: unknown = raw ? JSON.parse(raw) : null;
    if (Array.isArray(parsed)) {
      // Remove old seeded examples from saved browsers as well as new installs.
      cache = (parsed as Member[]).filter((m) => !isDemoMember(m));
      persist();
      window.localStorage.removeItem(LEGACY_KEY);
      return cache;
    }
  } catch {
    // Unreadable storage starts empty.
  }
  cache = [];
  persist();
  return cache;
}

function persist() {
  try {
    window.localStorage.setItem(KEY, JSON.stringify(cache));
  } catch {
    // storage full or blocked: keep working from memory
  }
}

function write(next: Member[]) {
  cache = next;
  persist();
  listeners.forEach((l) => l());
}

function subscribe(l: () => void) {
  listeners.add(l);
  const syncFromOtherTab = (event: StorageEvent) => {
    if (event.key !== KEY) return;
    try {
      const parsed: unknown = event.newValue ? JSON.parse(event.newValue) : [];
      cache = Array.isArray(parsed) ? (parsed as Member[]) : [];
      l();
    } catch {
      cache = [];
      l();
    }
  };
  window.addEventListener("storage", syncFromOtherTab);
  return () => {
    listeners.delete(l);
    window.removeEventListener("storage", syncFromOtherTab);
  };
}

const serverSnapshot = (): Member[] | null => null;

/** Members, or null while the page is still loading in the browser. */
export function useMembers(): Member[] | null {
  return useSyncExternalStore<Member[] | null>(subscribe, read, serverSnapshot);
}

function newCode(existing: Member[]): string {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  for (;;) {
    let c = "K";
    for (let i = 0; i < 5; i++) c += chars[Math.floor(Math.random() * chars.length)] ?? "X";
    if (!existing.some((m) => m.code === c)) return c;
  }
}

export function addMember(input: NewMemberInput): Member {
  const all = read();
  const m = buildMember(input, newCode(all), todayISO());
  write([m, ...all]);
  return m;
}

export function markPaid(code: string, mode = "Cash") {
  write(read().map((m) => (m.code === code ? applyPaid(m, todayISO(), mode) : m)));
}

export function renewMember(code: string, planId: PlanId, paid: boolean, mode: string | null) {
  write(read().map((m) => (m.code === code ? applyRenew(m, planId, paid, mode, todayISO()) : m)));
}

/** Marks today's attendance; false when the plan is not active or today is already marked. */
export function checkIn(code: string): boolean {
  const today = todayISO();
  const all = read();
  const m = all.find((x) => x.code === code);
  if (!m || !canCheckIn(m, today) || (m.attendance ?? []).includes(today)) return false;
  write(all.map((x) => (x.code === code ? applyCheckIn(x, today) : x)));
  return true;
}

export function undoCheckIn(code: string) {
  const today = todayISO();
  write(read().map((m) => (m.code === code ? applyUndoCheckIn(m, today) : m)));
}

// ---------- member login ----------
const MEMBER_SESSION_KEY = "powerzone-member";

function readSession(): string | null {
  try {
    return window.localStorage.getItem(MEMBER_SESSION_KEY);
  } catch {
    return null;
  }
}
const serverSession = (): string | null | undefined => undefined;

/** Logged-in member's code, null when logged out, undefined while the browser is still loading. */
export function useMemberSession(): string | null | undefined {
  return useSyncExternalStore<string | null | undefined>(subscribe, readSession, serverSession);
}

export function loginMember(code: string) {
  try {
    window.localStorage.setItem(MEMBER_SESSION_KEY, code);
  } catch {
    // blocked storage: the member simply stays logged out
  }
  listeners.forEach((l) => l());
}

export function logoutMember() {
  try {
    window.localStorage.removeItem(MEMBER_SESSION_KEY);
  } catch {
    // nothing to clear
  }
  listeners.forEach((l) => l());
}

const OWNER_PIN_KEY = "fit-pro-owner-pin-v1";
const INITIAL_OWNER_PIN = "1234";

/** Local browser PIN for this demo app. Replace with server-side authentication for production. */
export function verifyOwnerPin(pin: string): boolean {
  try {
    return pin === (window.localStorage.getItem(OWNER_PIN_KEY) ?? INITIAL_OWNER_PIN);
  } catch {
    return pin === INITIAL_OWNER_PIN;
  }
}

export function changeOwnerPin(current: string, next: string): boolean {
  if (!verifyOwnerPin(current) || !/^\d{4,8}$/.test(next)) return false;
  try {
    window.localStorage.setItem(OWNER_PIN_KEY, next);
    return true;
  } catch {
    return false;
  }
}
