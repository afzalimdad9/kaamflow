import { createHmac } from "node:crypto";
import { afterEach, describe, expect, it } from "vitest";

import { createImageKitUploadAuth } from "@/modules/files/server/imagekit-upload-auth";

afterEach(() => {
  delete process.env.IMAGEKIT_PUBLIC_KEY;
  delete process.env.IMAGEKIT_PRIVATE_KEY;
});

describe("ImageKit upload authorization", () => {
  it("signs a short-lived upload token", () => {
    process.env.IMAGEKIT_PUBLIC_KEY = "public-key";
    process.env.IMAGEKIT_PRIVATE_KEY = "private-key";

    const auth = createImageKitUploadAuth();
    const expectedSignature = createHmac("sha1", "private-key")
      .update(auth.token + auth.expire)
      .digest("hex");

    expect(auth.publicKey).toBe("public-key");
    expect(auth.signature).toBe(expectedSignature);
    expect(auth.expire).toBeGreaterThan(Math.floor(Date.now() / 1000));
  });

  it("fails closed when credentials are missing", () => {
    expect(() => createImageKitUploadAuth()).toThrow(
      "File storage is not configured.",
    );
  });
});
