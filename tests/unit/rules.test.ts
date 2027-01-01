import { describe, expect, it } from "vitest";
import { nairaToKobo, slugify } from "@/lib/money";
import { createSession, verifySession } from "@/lib/session";
import { isOurMediaUrl, sniff } from "@/lib/storage";

describe("money", () => {
  it("converts Naira to kobo, including vehicle prices", () => {
    expect(nairaToKobo("₦42,000,000")).toBe(4_200_000_000);
    expect(nairaToKobo("6500.50")).toBe(650_050);
    for (const bad of ["", "0", "-5", "12abc", "1.234"]) expect(nairaToKobo(bad)).toBeNull();
  });
  it("makes slugs", () => expect(slugify("55-inch 4K TV!")).toBe("55-inch-4k-tv"));
});

describe("security", () => {
  it("rejects tampered and expired sessions", async () => {
    const token = await createSession("s".repeat(40));
    expect(await verifySession(token, "s".repeat(40))).toBe(true);
    expect(await verifySession(token + "x", "s".repeat(40))).toBe(false);
    expect(await verifySession(token, "t".repeat(40))).toBe(false);
    expect(await verifySession(token, "s".repeat(40), Date.now() + 8 * 24 * 3600_000)).toBe(false);
  });
  it("only accepts media we stored", () => {
    const name = "a".repeat(32);
    expect(isOurMediaUrl(`/uploads/${name}.jpg`, "image")).toBe(true);
    expect(isOurMediaUrl(`/uploads/${name}.mp4`, "image")).toBe(false);
    expect(isOurMediaUrl("https://example.com/x.jpg", "image")).toBe(false);
    expect(isOurMediaUrl("/uploads/../.env", "image")).toBe(false);
  });
  it("reads the real file type", () => {
    expect(sniff(new Uint8Array([0xff, 0xd8, 0xff, 0]))?.ext).toBe("jpg");
    expect(sniff(new TextEncoder().encode("<svg></svg>"))).toBeNull();
  });
});
