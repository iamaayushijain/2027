import { describe, expect, it } from "vitest";
import { findVagueWords, scoreClarity } from "./clarity";

describe("findVagueWords", () => {
  it("flags vague words with no number nearby", () => {
    expect(findVagueWords("I want to get fit and be happy").map((m) => m.word)).toEqual(["fit", "happy"]);
  });
  it("ignores vague words next to a number", () => {
    expect(findVagueWords("Grow revenue to ₹1,50,000 a month")).toEqual([]);
  });
  it("does not treat a year or date as a measurable number", () => {
    expect(findVagueWords("By 30 Sep 2027, I want to be more fit").map((m) => m.word)).toEqual(["more", "fit"]);
  });
  it("matches multi-word phrases", () => {
    expect(findVagueWords("I will try to work on it").map((m) => m.word)).toEqual(["try to", "work on"]);
  });
});

describe("scoreClarity", () => {
  it("scores a vague goal low", () => {
    const r = scoreClarity({ title: "Get fit", outcome: "be more fit" });
    expect(r.score).toBe(0);
    expect(r.label).toBe("Vague");
  });

  it("scores a fully sharpened goal at 100", () => {
    const r = scoreClarity({
      title: "Sub-55 10K",
      outcome: "By 30 Sep 2027, I run 10 km in under 55 minutes, measured on Strava.",
      metric_name: "10 km time",
      metric_direction: "decrease",
      baseline_value: 68,
      target_value: 55,
      definition_of_done: "Strava activity shows a 10 km run under 55:00",
      target_date: "2027-09-30",
      why: "Energy",
      why_deeper: "I want to keep up with my kids",
      not_sacrificing: "Sleep",
      if_then_plan: "If I miss Tuesday, then I run Wednesday morning",
      milestones: [
        { title: "5K under 30", done_when: "Strava" },
        { title: "8K under 45", done_when: "Strava" },
        { title: "10K under 60", done_when: "Strava" },
      ],
    });
    expect(r.score).toBe(100);
    expect(r.label).toBe("Crystal clear");
  });

  it("binary goals use definition of done for the metric rule", () => {
    const r = scoreClarity({ metric_direction: "binary", definition_of_done: "App store page is live" });
    expect(r.rules.find((x) => x.id === "metric")?.passed).toBe(true);
  });
});
