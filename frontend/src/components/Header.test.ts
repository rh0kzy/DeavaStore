import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

describe("desktop navigation", () => {
  it("shows a login icon next to the cart when logged out", () => {
    const source = readFileSync(new URL("./Header.tsx", import.meta.url), "utf8");
    expect(source).toContain('href="/login" className="nav-icon" aria-label="Log in"');
    expect(source).toContain('{isAdmin ? <><Link href="/orders">Orders</Link><button onClick={() => logout()}>Log out</button></> : (');
  });
});

describe("mobile navigation", () => {
  it("labels the login link simply Login", () => {
    const source = readFileSync(new URL("./Header.tsx", import.meta.url), "utf8");
    expect(source).toContain('href="/login" onClick={() => setOpen(false)}>Login</Link>');
    expect(source).not.toContain("Admin log in");
  });
});

describe("contact and categories navigation", () => {
  it("links to contact and categories without instagram", () => {
    const source = readFileSync(new URL("./Header.tsx", import.meta.url), "utf8");
    expect(source).toContain('href="/contact"');
    expect(source).toContain(">Categories</Link>");
    expect(source.toLowerCase()).not.toContain("instagram");
  });
});
