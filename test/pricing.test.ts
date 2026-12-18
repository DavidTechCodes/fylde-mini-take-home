import { describe, expect, it } from "vitest";
import { db, resetDb } from "../src/db";
import {
  computeTotals,
  isPriceLockActive,
  lastSinglePenDispatch,
} from "../src/lib/pricing";
import type { Order } from "../src/types";

const DAY = 24 * 60 * 60 * 1000;
const now = new Date("2027-01-20T10:00:00Z");

describe("isPriceLockActive", () => {
  it("is off when there was no previous single pen", () => {
    expect(isPriceLockActive(null, now)).toBe(false);
  });
  it("is on 24 days after dispatch", () => {
    expect(isPriceLockActive(new Date(now.getTime() - 24 * DAY), now)).toBe(true);
  });
  it("is off 25 days and 1 hour after dispatch", () => {
    const dispatched = new Date(now.getTime() - 25 * DAY - 60 * 60 * 1000);
    expect(isPriceLockActive(dispatched, now)).toBe(false);
  });
  it("expires exactly 25 days after dispatch", () => {
    expect(isPriceLockActive(new Date(now.getTime() - 25 * DAY), now)).toBe(false);
  });
  it("does not activate before the dispatch timestamp", () => {
    expect(isPriceLockActive(new Date(now.getTime() + 1), now)).toBe(false);
  });
});

describe("lastSinglePenDispatch", () => {
  it("returns the latest dispatch timestamp regardless of array order", () => {
    const order = (id: number, dispatchedAt: string): Order => ({
      id,
      userId: "u_alice",
      status: "dispatched",
      lines: [{ productId: 1, quantity: 1, unitPrice: "149.00" }],
      subtotal: "149.00",
      vat: "0.00",
      delivery: "4.99",
      total: "153.99",
      createdAt: new Date(dispatchedAt),
      dispatchedAt: new Date(dispatchedAt),
      paymentId: `pay-${id}`,
    });
    const latest = new Date("2027-01-19T10:00:00Z");
    expect(
      lastSinglePenDispatch(
        [order(2, "2027-01-19T10:00:00Z"), order(1, "2027-01-01T10:00:00Z")],
        db.products,
      ),
    ).toEqual(latest);
  });
});

describe("computeTotals", () => {
  resetDb();

  it("adds delivery to a zero-VAT order", () => {
    const t = computeTotals(
      [{ productId: 1, quantity: 1, unitPrice: "109.00" }],
      db.products,
      "4.99",
    );
    expect(t).toEqual({
      subtotal: "109.00",
      vat: "0.00",
      delivery: "4.99",
      total: "113.99",
    });
  });

  it("works out the VAT included in a 20% item", () => {
    const t = computeTotals(
      [{ productId: 3, quantity: 1, unitPrice: "12.00" }],
      db.products,
      "4.99",
    );
    expect(t.vat).toBe("2.00");
    expect(t.total).toBe("16.99");
  });

  it("formats totals to two decimal places", () => {
    const t = computeTotals(
      [{ productId: 4, quantity: 1, unitPrice: "0.10" }],
      db.products,
      "0.20",
    );
    expect(t.total).toBe("0.30");
  });

});
