import { describe, expect, it } from "vitest";
import nextConfig from "../../next.config";

describe("Next image configuration", () => {
  it("lets next/image optimize Cloudinary product photos", () => {
    const patterns = nextConfig.images?.remotePatterns ?? [];
    expect(patterns).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          protocol: "https",
          hostname: "res.cloudinary.com",
        }),
      ]),
    );
  });
});
