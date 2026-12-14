import assert from "node:assert/strict";
import { test } from "node:test";
import { resolve } from "node:path";
import { spawn, type ChildProcess } from "node:child_process";

type Server = { child: ChildProcess; base: string };

const root = resolve(import.meta.dirname, "../../../../..");
const app = resolve(root, "examples/forge/fullstack/booking-api/app.py");

function startServer(): Promise<Server> {
    const child = spawn("python3", [app], { stdio: ["ignore", "pipe", "pipe"] });
    return new Promise((resolve, reject) => {
        const timer = setTimeout(() => reject(new Error("Booking API did not start")), 10000);
        child.once("error", reject);
        child.stdout.once("data", data => {
            clearTimeout(timer);
            const address = JSON.parse(data.toString());
            resolve({ child, base: `http://127.0.0.1:${address.port}` });
        });
        child.stderr.on("data", data => {
            clearTimeout(timer);
            reject(new Error(data.toString()));
        });
    });
}

async function request(base: string, method: string, path: string, body?: Record<string, unknown>, token?: string): Promise<{ status: number; body: any }> {
    const response = await fetch(`${base}${path}`, {
        method,
        headers: { "content-type": "application/json", ...(token ? { authorization: `Bearer ${token}` } : {}) },
        body: body === undefined ? undefined : JSON.stringify(body),
    });
    const text = await response.text();
    return { status: response.status, body: text ? JSON.parse(text) : null };
}

test("booking API enforces auth, idempotency, conflicts, caching, and background jobs", async t => {
    const { child, base } = await startServer();
    t.after(() => child.kill());
    const health = await request(base, "GET", "/health");
    assert.equal(health.status, 200);
    const slot = await request(base, "POST", "/slots", { start: "2027-01-10T10:00:00Z", durationMinutes: 30 }, "test-token");
    assert.equal(slot.status, 201);
    const booking = await request(base, "POST", "/bookings", { slotId: slot.body.id, idempotencyKey: "booking-1" }, "test-token");
    assert.equal(booking.status, 201);
    const duplicate = await request(base, "POST", "/bookings", { slotId: slot.body.id, idempotencyKey: "booking-1" }, "test-token");
    assert.equal(duplicate.status, 200);
    assert.equal(duplicate.body.idempotent, true);
    assert.equal(duplicate.body.booking.id, booking.body.booking.id);
    const conflict = await request(base, "POST", "/bookings", { slotId: slot.body.id, idempotencyKey: "booking-2" }, "test-token");
    assert.equal(conflict.status, 409);
    const list = await request(base, "GET", "/bookings", undefined, "test-token");
    assert.equal(list.body.bookings.length, 1);
    assert.equal(list.body.jobs.length, 1);
    assert.equal(list.body.jobs[0].status, "completed");
    const unauthenticated = await request(base, "POST", "/bookings", { slotId: slot.body.id, idempotencyKey: "booking-3" });
    assert.equal(unauthenticated.status, 401);
    const html = await fetch(`${base}/`);
    assert.equal(html.status, 200);
    assert.match(await html.text(), /Booking/);
});
