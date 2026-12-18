import { describe, expect, it } from "vitest";
import { nextDispatchDate } from "../src/lib/dispatch";

const XMAS = [
  "2026-12-23", "2026-12-24", "2026-12-25", "2026-12-26", "2026-12-27", "2026-12-28",
  "2026-12-31", "2027-01-01", "2027-01-02",
];

describe("nextDispatchDate (Part 2)", () => {
  it("same day when approved on a weekday morning (winter, GMT)", () => {
    expect(nextDispatchDate(new Date("2027-01-11T09:00:00Z"))).toBe("2027-01-11");
  });
  it("next day when approved in the afternoon", () => {
    expect(nextDispatchDate(new Date("2027-01-11T12:30:00Z"))).toBe("2027-01-12");
  });
  it("uses UK local time for the noon cutoff during BST", () => {
    expect(nextDispatchDate(new Date("2027-07-12T10:59:00Z"))).toBe("2027-07-12");
    expect(nextDispatchDate(new Date("2027-07-12T11:00:00Z"))).toBe("2027-07-13");
  });
  it("sends an order approved at exactly noon on the next dispatch day", () => {
    expect(nextDispatchDate(new Date("2027-01-11T12:00:00Z"))).toBe("2027-01-12");
  });
  it("Friday afternoon goes out on Monday", () => {
    expect(nextDispatchDate(new Date("2027-01-15T13:00:00Z"))).toBe("2027-01-18");
  });
  it("weekend approvals go out on Monday", () => {
    expect(nextDispatchDate(new Date("2027-01-16T09:00:00Z"))).toBe("2027-01-18");
  });
  it("skips closure dates", () => {
    expect(nextDispatchDate(new Date("2026-12-22T13:00:00Z"), XMAS)).toBe("2026-12-29");
  });
  it("skips a closure on the same day as a morning approval", () => {
    expect(nextDispatchDate(new Date("2027-01-11T09:00:00Z"), ["2027-01-11"])).toBe("2027-01-12");
  });
  // Add your own tests below (summer time, exactly 12:00, ...).
});
