import { describe, expect, it } from "vitest";
import { signCloudinaryUpload } from "@/lib/cloudinary";

const SECRET = "test-cloudinary-api-secret";

describe("signCloudinaryUpload", () => {
  it("produces the expected SHA1 signature for known params and secret", () => {
    expect(signCloudinaryUpload({ timestamp: 1700000000, folder: "deavastore/products" }, SECRET))
      .toBe("7dc643c8e9c18001137e24b20580b58cde5e20dd");
  });

  it("changes when a param changes", () => {
    const original = signCloudinaryUpload({ timestamp: 1700000000, folder: "deavastore/products" }, SECRET);
    const modified = signCloudinaryUpload({ timestamp: 1700000001, folder: "deavastore/products" }, SECRET);
    expect(modified).not.toBe(original);
  });

  it("sorts params regardless of input order", () => {
    const inOrder = signCloudinaryUpload(
      { folder: "deavastore/products", public_id: "collier", timestamp: 1700000001 },
      SECRET,
    );
    const shuffled = signCloudinaryUpload(
      { timestamp: 1700000001, folder: "deavastore/products", public_id: "collier" },
      SECRET,
    );
    expect(shuffled).toBe(inOrder);
    expect(shuffled).toBe("5f856dba4d8d8027bd22652a4a7cd5c6b632da42");
  });
});
