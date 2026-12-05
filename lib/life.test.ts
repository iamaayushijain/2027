import { describe, expect, it } from "vitest";
import { carriedForward, emptyEntry, weekOfMonth, type WheelEntry } from "./life";

const entry = (month: number, fields: Partial<WheelEntry>): WheelEntry => ({ ...emptyEntry(month, "body"), ...fields });

describe("carriedForward", () => {
  it("falls back to the 2027 goal when no month has one", () => {
    expect(carriedForward([], [{ area: "body", goal: "Lose 5 kg" }], 3, "body")).toEqual({ goal: "Lose 5 kg", why: "" });
  });

  it("uses the month's own goal and why", () => {
    const entries = [entry(3, { goal: "Swim weekly", why: "Fun" })];
    expect(carriedForward(entries, [{ area: "body", goal: "Lose 5 kg" }], 3, "body")).toEqual({ goal: "Swim weekly", why: "Fun" });
  });

  it("carries the latest earlier month forward, not later ones", () => {
    const entries = [entry(1, { goal: "Jan goal", why: "Jan why" }), entry(2, { goal: "Feb goal" }), entry(5, { goal: "May goal" })];
    expect(carriedForward(entries, [], 4, "body")).toEqual({ goal: "Feb goal", why: "Jan why" });
  });

  it("ignores other areas", () => {
    const entries = [{ ...emptyEntry(1, "mind"), goal: "Meditate" }];
    expect(carriedForward(entries, [], 2, "body").goal).toBe("");
  });
});

describe("weekOfMonth", () => {
  it("maps days to four weeks, with the month's tail in week 4", () => {
    expect([1, 7, 8, 15, 22, 28, 31].map(weekOfMonth)).toEqual(["week1", "week1", "week2", "week3", "week4", "week4", "week4"]);
  });
});
