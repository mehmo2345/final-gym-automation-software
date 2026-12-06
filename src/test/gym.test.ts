import { describe, expect, it } from "vitest";
import {
  applyCheckIn,
  applyPaid,
  applyRenew,
  attendanceSummary,
  buildMember,
  findMemberLogin,
  gymStats,
  joinTotal,
  memberInfo,
  normalizePhone,
  planById,
  todayISO,
  visits,
} from "@/lib/gym";

const TODAY = "2026-12-02";

function makeMember(paid = true) {
  return buildMember(
    {
      name: "Test Member",
      phone: "0300-1234567",
      gender: null,
      age: null,
      goal: null,
      planId: "monthly",
      start: "2026-11-13",
      joiningFee: false,
      paid,
      mode: paid ? "Cash" : null,
    },
    "K12345",
    TODAY,
  );
}

describe("gym membership rules", () => {
  it("calculates joining totals", () => {
    expect(joinTotal(planById("monthly"), true)).toBe(2500);
    expect(joinTotal(planById("monthly"), false)).toBe(1500);
  });

  it("adds the cardio monthly fee for every month in the selected plan", () => {
    expect(joinTotal(planById("monthly"), true, true)).toBe(3500);
    expect(joinTotal(planById("quarterly"), true, true)).toBe(8000);
    expect(joinTotal(planById("yearly"), true, true)).toBe(26000);
    expect(joinTotal(planById("monthly"), true, false)).toBe(2500);
  });

  it("normalizes Pakistani mobile numbers", () => {
    expect(normalizePhone("03001234567")).toBe("0300-1234567");
    expect(normalizePhone("+92 300 1234567")).toBe("0300-1234567");
    expect(normalizePhone("12345")).toBeNull();
  });

  it("keeps a new member pending until their first payment", () => {
    const member = makeMember(false);
    expect(memberInfo(member, TODAY)).toMatchObject({ status: "pending", baaki: 1500 });
    expect(memberInfo(applyPaid(member, TODAY), TODAY).status).toBe("active");
  });

  it("matches member login by both phone number and Gym ID", () => {
    const member = makeMember();
    expect(findMemberLogin([member], "0300 1234567", "k12345")?.name).toBe("Test Member");
    expect(findMemberLogin([member], "0301-2345678", "K12345")).toBeNull();
  });

  it("records one owner check-in per day and summarizes attendance", () => {
    const member = { ...makeMember(), attendance: ["2026-12-01"] };
    const checkedIn = applyCheckIn(member, TODAY);
    expect(visits(checkedIn)).toEqual(["2026-12-01", TODAY]);
    expect(applyCheckIn(checkedIn, TODAY).attendance).toEqual(checkedIn.attendance);
    expect(attendanceSummary(checkedIn, TODAY)).toMatchObject({
      presentToday: true,
      thisMonth: 2,
      streak: 2,
      total: 2,
    });
    expect(gymStats([checkedIn], TODAY).presentToday).toBe(1);
  });

  it("renews from the day after validity and updates dues after payment", () => {
    const renewed = applyRenew(makeMember(), "monthly", false, null, TODAY);
    expect(memberInfo(renewed, TODAY).baaki).toBe(1500);
    expect(memberInfo(applyPaid(renewed, TODAY), TODAY).baaki).toBe(0);
  });

  it("stores cardio selection and includes it in future renewals", () => {
    const member = buildMember(
      {
        name: "Cardio Member",
        phone: "0300-1234567",
        gender: null,
        age: null,
        goal: null,
        planId: "monthly",
        start: "2026-11-13",
        joiningFee: true,
        cardio: true,
        paid: true,
        mode: "Cash",
      },
      "K12346",
      TODAY,
    );

    expect(member.cardio).toBe(true);
    expect(member.periods[0]?.amount).toBe(3500);
    expect(applyRenew(member, "quarterly", false, null, TODAY).periods.at(-1)?.amount).toBe(7000);
  });

  it("returns today's local date in ISO format", () => {
    expect(todayISO(new Date(2026, 11, 2))).toBe(TODAY);
  });
});
