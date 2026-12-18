import { beforeEach, describe, expect, it } from "vitest";
import { app } from "../src/app";
import { db, resetDb } from "../src/db";

beforeEach(() => resetDb());

const post = (path: string, body: unknown, headers: Record<string, string> = {}) =>
  app.request(path, {
    method: "POST",
    headers: { "content-type": "application/json", ...headers },
    body: JSON.stringify(body),
  });

describe("API", () => {
  it("lists products", async () => {
    const res = await app.request("/products");
    expect(res.status).toBe(200);
    const json = (await res.json()) as { data: unknown[] };
    expect(json.data.length).toBe(4);
  });

  it("refuses to place an order without a user", async () => {
    const res = await post("/orders", { lines: [{ productId: 1, quantity: 1 }] });
    expect(res.status).toBe(401);
  });

  it("places an order at the standard price for a first-time customer", async () => {
    const res = await post(
      "/orders",
      { lines: [{ productId: 1, quantity: 1 }] },
      { "x-user-id": "u_alice" },
    );
    expect(res.status).toBe(201);
    const json = (await res.json()) as { data: { total: string; status: string } };
    expect(json.data.status).toBe("pending");
    expect(json.data.total).toBe("153.99");
  });

  it("rejects an unknown product", async () => {
    const res = await post(
      "/orders",
      { lines: [{ productId: 999, quantity: 1 }] },
      { "x-user-id": "u_alice" },
    );
    expect(res.status).toBe(400);
  });

  it("does not let a customer read another customer's order", async () => {
    const created = await post(
      "/orders",
      { lines: [{ productId: 1, quantity: 1 }] },
      { "x-user-id": "u_alice" },
    );
    const { data } = (await created.json()) as { data: { id: number } };
    const res = await app.request(`/orders/${data.id}`, {
      headers: { "x-user-id": "u_bob" },
    });
    expect(res.status).toBe(404);
  });

  it.each([0, -1, 1.5])("rejects invalid order quantity %s", async (quantity) => {
    const res = await post(
      "/orders",
      { lines: [{ productId: 1, quantity }] },
      { "x-user-id": "u_alice" },
    );
    expect(res.status).toBe(400);
  });

  it("awards referral credit once despite webhook retries and later orders", async () => {
    const headers = { "x-user-id": "u_bob" };
    const first = await post(
      "/orders",
      { lines: [{ productId: 1, quantity: 1 }] },
      headers,
    );
    const { data: firstOrder } = (await first.json()) as { data: { id: number } };
    const payment = (orderId: number, paymentId: string) =>
      post(
        "/webhooks/payment",
        { orderId, paymentId, status: "paid" },
        { "x-webhook-secret": "test-secret" },
      );

    await payment(firstOrder.id, "pay-first");
    await payment(firstOrder.id, "pay-first");
    expect(db.users.find((user) => user.id === "u_alice")?.credit).toBe("5.00");

    const second = await post(
      "/orders",
      { lines: [{ productId: 1, quantity: 1 }] },
      headers,
    );
    const { data: secondOrder } = (await second.json()) as { data: { id: number } };
    await payment(secondOrder.id, "pay-second");
    expect(db.users.find((user) => user.id === "u_alice")?.credit).toBe("5.00");
  });

});
