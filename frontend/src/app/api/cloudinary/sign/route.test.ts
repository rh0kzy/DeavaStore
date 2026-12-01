import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const { checkMock } = vi.hoisted(() => ({ checkMock: vi.fn() }));

vi.mock("@/lib/firebase-admin-check", () => ({
  bearerToken: (header: string | null) => /^Bearer\s+(\S+)$/i.exec(header?.trim() ?? "")?.[1] ?? null,
  checkFirebaseAdmin: checkMock,
}));

import { POST } from "./route";

const ENV = {
  CLOUDINARY_CLOUD_NAME: "test-cloud",
  CLOUDINARY_API_KEY: "123456789",
  CLOUDINARY_API_SECRET: "super-secret-value",
  NEXT_PUBLIC_FIREBASE_API_KEY: "web-key",
  NEXT_PUBLIC_FIREBASE_PROJECT_ID: "test-project",
};

function request(header: string | null = "Bearer valid-token") {
  return new Request("https://example.test/api/cloudinary/sign", {
    method: "POST",
    headers: header === null ? {} : { Authorization: header },
  });
}

async function body(res: Response) {
  return await res.json() as Record<string, unknown>;
}

beforeEach(() => {
  for (const [key, value] of Object.entries(ENV)) process.env[key] = value;
  checkMock.mockReset();
  checkMock.mockResolvedValue("admin");
  vi.useFakeTimers();
  vi.setSystemTime(new Date("2026-01-01T00:00:00Z"));
});

afterEach(() => {
  vi.useRealTimers();
  for (const key of Object.keys(ENV)) delete process.env[key];
});

describe("POST /api/cloudinary/sign", () => {
  it("returns 500 when the server is not configured", async () => {
    delete process.env.CLOUDINARY_API_SECRET;
    const res = await POST(request());
    expect(res.status).toBe(500);
    expect((await body(res)).error).toMatch(/not configured/);
    expect(checkMock).not.toHaveBeenCalled();
  });

  it("returns 401 when the Authorization header is absent or malformed", async () => {
    for (const header of [null, "Basic abc", "Bearer"]) {
      const res = await POST(request(header));
      expect(res.status).toBe(401);
    }
    expect(checkMock).not.toHaveBeenCalled();
  });

  it("returns 401 for an invalid or expired Firebase token", async () => {
    checkMock.mockResolvedValueOnce("invalid-token");
    const res = await POST(request());
    expect(res.status).toBe(401);
    expect((await body(res)).error).toMatch(/Invalid or expired/);
  });

  it("returns 403 for a signed-in non-admin", async () => {
    checkMock.mockResolvedValueOnce("not-admin");
    const res = await POST(request());
    expect(res.status).toBe(403);
    expect((await body(res)).error).toMatch(/Admin access/);
  });

  it("returns 502 when the identity provider is unreachable", async () => {
    checkMock.mockResolvedValueOnce("upstream-error");
    const res = await POST(request());
    expect(res.status).toBe(502);
  });

  it("signs the products folder and never leaks the API secret", async () => {
    const res = await POST(request());
    expect(res.status).toBe(200);
    expect(res.headers.get("Cache-Control")).toBe("no-store");
    const payload = await body(res);
    expect(payload).toMatchObject({
      cloudName: ENV.CLOUDINARY_CLOUD_NAME,
      apiKey: ENV.CLOUDINARY_API_KEY,
      folder: "deavastore/products",
      timestamp: Math.floor(Date.now() / 1000),
    });
    expect(payload.secret).toBeUndefined();
    expect(JSON.stringify(payload)).not.toContain(ENV.CLOUDINARY_API_SECRET);
    expect(typeof payload.signature).toBe("string");
    expect(payload.signature).toMatch(/^[a-f0-9]{40}$/);
  });

  it("rejects a caller whose token cannot be verified as an admin", async () => {
    checkMock.mockResolvedValueOnce("not-admin");
    const res = await POST(request("Bearer non-admin"));
    expect(res.status).toBe(403);
    expect((await body(res)).signature).toBeUndefined();
  });
});
