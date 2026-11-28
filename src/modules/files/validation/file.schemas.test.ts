import { describe, expect, it } from "vitest";

import {
  MAX_FILE_SIZE_BYTES,
  parseUploadAuthRequest,
} from "@/modules/files/validation/file.schemas";

const validRequest = {
  fileName: "reference.png",
  mimeType: "image/png",
  size: 1024,
  resourceType: "job",
  resourceId: "job-1",
};

describe("upload authorization validation", () => {
  it("accepts allowed file types", () => {
    expect(parseUploadAuthRequest(validRequest)).toMatchObject({
      fileName: "reference.png",
    });
  });

  it("rejects disallowed MIME types", () => {
    expect(() =>
      parseUploadAuthRequest({
        ...validRequest,
        mimeType: "text/html",
      }),
    ).toThrow("File name, type, size");
  });

  it("rejects oversized files", () => {
    expect(() =>
      parseUploadAuthRequest({
        ...validRequest,
        size: MAX_FILE_SIZE_BYTES + 1,
      }),
    ).toThrow("File name, type, size");
  });
});
