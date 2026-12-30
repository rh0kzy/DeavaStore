import { NextResponse } from "next/server";
import { cert, getApps, initializeApp, type App, type ServiceAccount } from "firebase-admin/app";
import { FieldValue, getFirestore, type Firestore } from "firebase-admin/firestore";
import nodemailer from "nodemailer";
import { buildOrderNotificationEmail } from "@/lib/orderEmail";
import type { Order } from "@/lib/types";

export const runtime = "nodejs";

const ORDER_ID_RE = /^[A-Za-z0-9_-]{8,64}$/;

interface MailConfig {
  host: string;
  port: number;
  secure: boolean;
  user: string;
  pass: string;
  to: string;
}

function parseServiceAccount(): ServiceAccount | null {
  const raw = process.env.FIREBASE_SERVICE_ACCOUNT;
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw) as {
      project_id?: string;
      client_email?: string;
      private_key?: string;
    };
    if (!parsed?.project_id || !parsed?.client_email || !parsed?.private_key) return null;
    return {
      projectId: parsed.project_id,
      clientEmail: parsed.client_email,
      privateKey: parsed.private_key,
    };
  } catch {
    return null;
  }
}

function firestore(): Firestore | null {
  const credentials = parseServiceAccount();
  if (!credentials) return null;
  let app: App;
  if (getApps().length) {
    app = getApps()[0];
  } else {
    app = initializeApp({ credential: cert(credentials) });
  }
  return getFirestore(app);
}

function mailConfig(): MailConfig | null {
  const user = process.env.SMTP_USER;
  const pass = process.env.SMTP_PASS;
  const to = process.env.ORDER_NOTIFY_TO || user;
  if (!user || !pass || !to) return null;
  const rawPort = Number(process.env.SMTP_PORT || "465");
  const port = Number.isFinite(rawPort) && rawPort > 0 ? rawPort : 465;
  const secure = process.env.SMTP_SECURE ? process.env.SMTP_SECURE === "true" : port === 465;
  return {
    host: process.env.SMTP_HOST || "smtp.gmail.com",
    port,
    secure,
    user,
    pass,
    to,
  };
}

/**
 * Email the store owner about a newly placed order.
 *
 * The order is verified in Firestore with the Admin SDK and reserved with a
 * `notifiedAt` marker so the same order can never email twice. Missing order
 * ids are rejected, which prevents arbitrary unauthenticated spam.
 */
export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }
  const orderId = body && typeof body === "object" && typeof (body as { orderId?: unknown }).orderId === "string"
    ? (body as { orderId: string }).orderId.trim()
    : "";
  if (!ORDER_ID_RE.test(orderId)) {
    return NextResponse.json({ error: "Invalid order id." }, { status: 400 });
  }

  const mail = mailConfig();
  const db = firestore();
  if (!mail || !db) {
    return NextResponse.json({ error: "Order notifications are not configured." }, { status: 503 });
  }

  const ref = db.collection("orders").doc(orderId);
  let reservation: "missing" | "already" | { order: Order };
  try {
    reservation = await db.runTransaction(async tx => {
      const snap = await tx.get(ref);
      if (!snap.exists) return "missing" as const;
      const data = snap.data() as Record<string, unknown> | undefined;
      if (!data) return "missing" as const;
      if (data.notifiedAt) return "already" as const;
      tx.update(ref, { notifiedAt: FieldValue.serverTimestamp() });
      return { order: { id: snap.id, ...data } as Order };
    });
  } catch {
    return NextResponse.json({ error: "Could not read the order." }, { status: 500 });
  }
  if (reservation === "missing") {
    return NextResponse.json({ error: "Order not found." }, { status: 404 });
  }
  if (reservation === "already") {
    return NextResponse.json({ sent: false, reason: "already-notified" });
  }

  const email = buildOrderNotificationEmail(
    reservation.order,
    process.env.NEXT_PUBLIC_SITE_URL || "https://deava.store",
  );
  const transporter = nodemailer.createTransport({
    host: mail.host,
    port: mail.port,
    secure: mail.secure,
    auth: { user: mail.user, pass: mail.pass },
  });
  try {
    await transporter.sendMail({
      from: `Deava Store <${mail.user}>`,
      to: mail.to,
      subject: email.subject,
      text: email.text,
      html: email.html,
    });
  } catch {
    // Release the reservation so a later retry can send the email.
    await ref.update({ notifiedAt: FieldValue.delete() }).catch(() => undefined);
    return NextResponse.json({ error: "Could not send notification email." }, { status: 502 });
  }

  return NextResponse.json({ sent: true });
}
