import "server-only";
import { promises as fs } from "node:fs";
import path from "node:path";
import { isLate } from "@/lib/ship-date";
import { applyFulfillment, OPEN_STAGES, byShipDate, clampPage, type OrderFilter, type OrderStore, type StoredOrder } from "@/lib/orders";

/** Local-development order store: a single JSON file, writes serialised in-process. */

interface DB {
  events: Record<string, { type: string; receivedAt: string }>;
  orders: Record<string, StoredOrder>;
}

/** Fill fields added after an order was first written, so older dev data keeps working. */
function normalise(o: StoredOrder): StoredOrder {
  return {
    ...o,
    trackingToken: o.trackingToken ?? "",
    stage: o.stage ?? "received",
    stageHistory: o.stageHistory ?? [],
    trackingUrl: o.trackingUrl ?? null,
    paidAt: o.paidAt ?? null,
    shipBy: o.shipBy ?? null,
  };
}

const matches = (o: StoredOrder, filter: OrderFilter) => {
  if (filter === "all") return o.status !== "payment_failed";
  if (filter === "unpaid") return o.status === "pending_payment";
  return o.status === "paid" && (filter === "open" ? OPEN_STAGES.includes(o.stage) : o.stage === filter);
};

export function fileStore(): OrderStore {
  // Dev-only store; tell Turbopack not to trace this runtime path.
  const file = path.resolve(/*turbopackIgnore: true*/ process.cwd(), process.env.ORDERS_FILE ?? ".data/orders.json");

  let queue: Promise<unknown> = Promise.resolve();
  const withLock = <T,>(fn: () => Promise<T>): Promise<T> => {
    const run = queue.then(fn, fn);
    queue = run.catch(() => undefined);
    return run;
  };

  async function load(): Promise<DB> {
    try {
      const db = JSON.parse(await fs.readFile(file, "utf8")) as DB;
      for (const id of Object.keys(db.orders)) db.orders[id] = normalise(db.orders[id]);
      return db;
    } catch (err) {
      if ((err as NodeJS.ErrnoException).code === "ENOENT") return { events: {}, orders: {} };
      throw err;
    }
  }

  async function save(db: DB) {
    await fs.mkdir(path.dirname(file), { recursive: true });
    const tmp = `${file}.${process.pid}.tmp`;
    await fs.writeFile(tmp, JSON.stringify(db, null, 2));
    await fs.rename(tmp, file);
  }

  return {
    claimEvent: (id, type) =>
      withLock(async () => {
        const db = await load();
        if (db.events[id]) return false;
        db.events[id] = { type, receivedAt: new Date().toISOString() };
        await save(db);
        return true;
      }),

    releaseEvent: (id) =>
      withLock(async () => {
        const db = await load();
        delete db.events[id];
        await save(db);
      }),

    saveOrder: (details) =>
      withLock(async () => {
        const db = await load();
        const now = new Date().toISOString();
        const existing = db.orders[details.sessionId];
        db.orders[details.sessionId] = {
          ...details,
          // Payment and fulfilment state are owned by transitionStatus / updateFulfillment.
          status: existing?.status ?? "pending_payment",
          stage: existing?.stage ?? "received",
          stageHistory: existing?.stageHistory ?? [],
          trackingUrl: existing?.trackingUrl ?? null,
          paidAt: existing?.paidAt ?? null,
          shipBy: existing?.shipBy ?? null,
          createdAt: existing?.createdAt ?? now,
          updatedAt: now,
        };
        await save(db);
      }),

    transitionStatus: (sessionId, to, shipBy = null) =>
      withLock(async () => {
        const db = await load();
        const order = db.orders[sessionId];
        if (!order || order.status === to || order.status === "paid") return false;
        const now = new Date().toISOString();
        order.status = to;
        order.updatedAt = now;
        if (to === "paid") {
          order.paidAt = now;
          order.shipBy = shipBy?.toISOString() ?? null;
          order.stage = "received";
          order.stageHistory = [{ stage: "received", at: now }];
        }
        await save(db);
        return true;
      }),

    getOrder: async (sessionId) => (await load()).orders[sessionId] ?? null,

    getOrderByToken: async (token) => {
      if (!token) return null;
      return Object.values((await load()).orders).find((o) => o.trackingToken === token) ?? null;
    },

    countOrders: async () => {
      const counts = { open: 0, received: 0, making: 0, packing: 0, unpaid: 0, late: 0 };
      for (const o of Object.values((await load()).orders)) {
        if (matches(o, "unpaid")) counts.unpaid++;
        if (!matches(o, "open")) continue;
        counts.open++;
        counts[o.stage as "received" | "making" | "packing"]++;
        if (o.shipBy && isLate(o.shipBy)) counts.late++;
      }
      return counts;
    },

    pageOrders: async (filter, page, size, search = "") => {
      const text = search.toLowerCase();
      const all = Object.values((await load()).orders)
        .filter((o) => matches(o, filter) && [o.customerName, o.email, o.sessionId].some((v) => (v ?? "").toLowerCase().includes(text)))
        .sort((a, b) =>
          (byShipDate(filter) ? (a.shipBy ?? "").localeCompare(b.shipBy ?? "") : b.createdAt.localeCompare(a.createdAt)) ||
          a.sessionId.localeCompare(b.sessionId),
        );
      const p = clampPage(page, all.length, size);
      return { orders: all.slice((p - 1) * size, p * size), page: p, total: all.length };
    },

    updateFulfillment: (sessionId, update) =>
      withLock(async () => {
        const db = await load();
        const order = db.orders[sessionId];
        if (!order || order.status !== "paid") return null;
        const result = applyFulfillment(order, update);
        db.orders[sessionId] = result.order;
        await save(db);
        return result;
      }),
  };
}
