import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  getApps: vi.fn(),
  initializeApp: vi.fn(() => ({ name: "app" })),
  cert: vi.fn((value: unknown) => value),
  getFirestore: vi.fn(),
  runTransaction: vi.fn(),
  txGet: vi.fn(),
  txUpdate: vi.fn(),
  refUpdate: vi.fn(),
  createTransport: vi.fn(),
  sendMail: vi.fn(),
  serverTimestamp: vi.fn(() => ({ __serverTimestamp: true })),
  fieldDelete: vi.fn(() => ({ __delete: true })),
}));

vi.mock("firebase-admin/app", () => ({
  getApps: mocks.getApps,
  initializeApp: mocks.initializeApp,
  cert: mocks.cert,
}));
vi.mock("firebase-admin/firestore", () => ({
  getFirestore: mocks.getFirestore,
  FieldValue: { serverTimestamp: mocks.serverTimestamp, delete: mocks.fieldDelete },
}));
vi.mock("nodemailer", () => ({
  default: { createTransport: mocks.createTransport },
}));

import { POST } from "./route";

const orderId = "order-12345678abcdefgh";
const orderData = {
  customerId: "guest",
  customer: { name: "Amina", phone: "0550123456" },
  items: [{ productId: "p1", name: "Silver Choker", price: 1500, qty: 1, color: "Black" }],
  subtotal: 1500,
  delivery: 400,
  total: 1900,
  status: "pending",
  wilaya: "Alger",
  address: "12 rue des Fleurs",
  deliveryMethod: "domicile",
};

const ref = { id: orderId, update: mocks.refUpdate };

function request(body: unknown): Request {
  return new Request("http://localhost/api/orders/notify", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: typeof body === "string" ? body : JSON.stringify(body),
  });
}

beforeEach(() => {
  vi.clearAllMocks();
  process.env.FIREBASE_SERVICE_ACCOUNT = JSON.stringify({
    project_id: "will-bc33c",
    client_email: "firebase-adminsdk@test.iam.gserviceaccount.com",
    private_key: "-----BEGIN PRIVATE KEY-----\ntest\n-----END PRIVATE KEY-----\n",
  });
  process.env.SMTP_USER = "store@gmail.com";
  process.env.SMTP_PASS = "app-password";
  process.env.ORDER_NOTIFY_TO = "owner@personal.com";
  process.env.NEXT_PUBLIC_SITE_URL = "https://deava.store";

  mocks.getApps.mockReturnValue([]);
  mocks.getFirestore.mockReturnValue({
    collection: vi.fn(() => ({ doc: vi.fn(() => ref) })),
    runTransaction: mocks.runTransaction,
  });
  mocks.createTransport.mockReturnValue({ sendMail: mocks.sendMail });
  mocks.sendMail.mockResolvedValue({});
  mocks.refUpdate.mockResolvedValue(undefined);
  mocks.runTransaction.mockImplementation(async (fn: (tx: unknown) => Promise<unknown>) =>
    fn({ get: mocks.txGet, update: mocks.txUpdate }));
});

afterEach(() => {
  delete process.env.FIREBASE_SERVICE_ACCOUNT;
  delete process.env.SMTP_USER;
  delete process.env.SMTP_PASS;
  delete process.env.ORDER_NOTIFY_TO;
  delete process.env.NEXT_PUBLIC_SITE_URL;
});

describe("POST /api/orders/notify", () => {
  it("rejects invalid bodies and order ids", async () => {
    expect((await POST(request("not json"))).status).toBe(400);
    expect((await POST(request({ orderId: "short" }))).status).toBe(400);
    expect(mocks.runTransaction).not.toHaveBeenCalled();
  });

  it("returns 503 when email or Firebase credentials are not configured", async () => {
    delete process.env.SMTP_PASS;
    const res = await POST(request({ orderId }));
    expect(res.status).toBe(503);
    expect(mocks.runTransaction).not.toHaveBeenCalled();

    process.env.SMTP_PASS = "app-password";
    delete process.env.FIREBASE_SERVICE_ACCOUNT;
    const res2 = await POST(request({ orderId }));
    expect(res2.status).toBe(503);
  });

  it("returns 404 for an order that does not exist", async () => {
    mocks.txGet.mockResolvedValue({ exists: false });
    const res = await POST(request({ orderId }));
    expect(res.status).toBe(404);
    expect(mocks.sendMail).not.toHaveBeenCalled();
  });

  it("does not email the same order twice", async () => {
    mocks.txGet.mockResolvedValue({
      exists: true, id: orderId, data: () => ({ ...orderData, notifiedAt: { seconds: 1 } }),
    });
    const res = await POST(request({ orderId }));
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ sent: false, reason: "already-notified" });
    expect(mocks.txUpdate).not.toHaveBeenCalled();
    expect(mocks.sendMail).not.toHaveBeenCalled();
  });

  it("marks the order notified and sends the owner email", async () => {
    mocks.txGet.mockResolvedValue({
      exists: true, id: orderId, data: () => orderData,
    });
    const res = await POST(request({ orderId }));
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ sent: true });
    expect(mocks.txUpdate).toHaveBeenCalledWith(ref, { notifiedAt: { __serverTimestamp: true } });
    expect(mocks.createTransport).toHaveBeenCalledWith({
      host: "smtp.gmail.com", port: 465, secure: true,
      auth: { user: "store@gmail.com", pass: "app-password" },
    });
    const mail = mocks.sendMail.mock.calls[0][0];
    expect(mail.to).toBe("owner@personal.com");
    expect(mail.from).toBe("Deava Store <store@gmail.com>");
    expect(mail.subject).toContain("New order #order-12");
    expect(mail.text).toContain("Amina");
    expect(mail.text).toContain("Silver Choker (Black)");
    expect(mail.text).toContain("https://deava.store/admin/orders");
  });

  it("releases the notification marker when the SMTP send fails", async () => {
    mocks.txGet.mockResolvedValue({
      exists: true, id: orderId, data: () => orderData,
    });
    mocks.sendMail.mockRejectedValueOnce(new Error("smtp down"));
    const res = await POST(request({ orderId }));
    expect(res.status).toBe(502);
    expect(mocks.refUpdate).toHaveBeenCalledWith({ notifiedAt: { __delete: true } });
  });
});
