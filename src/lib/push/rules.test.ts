import { describe, expect, it } from "vitest";
import {
  isPushEndpoint,
  manilaClock,
  morningMessage,
  parseSubscription,
} from "@/lib/push/rules";

const keys = { p256dh: "B".repeat(87), auth: "a".repeat(22) };
const endpoint = "https://web.push.apple.com/abc";

describe("push subscriptions", () => {
  it("accepts only real push services", () => {
    expect(isPushEndpoint(endpoint)).toBe(true);
    expect(isPushEndpoint("https://fcm.googleapis.com/fcm/send/x")).toBe(true);
    for (const bad of [
      "http://web.push.apple.com/abc",
      "https://web.push.apple.com:8080/abc",
      "https://push.apple.com.evil.test/abc",
      "https://evilpush.apple.com/abc",
      "https://localhost/abc",
      42,
    ]) {
      expect(isPushEndpoint(bad)).toBe(false);
    }
  });

  it("keeps the address and keys and drops everything else", () => {
    expect(parseSubscription({ endpoint, keys, name: "Mia" })).toEqual({
      endpoint,
      keys,
    });
    expect(parseSubscription({ endpoint })).toBeNull();
    expect(
      parseSubscription({ endpoint, keys: { ...keys, auth: "" } }),
    ).toBeNull();
    expect(parseSubscription(null)).toBeNull();
  });
});

describe("the morning reminder", () => {
  it("uses Philippine time", () => {
    expect(manilaClock(new Date("2026-12-28T00:10:00Z"))).toEqual({
      day: "2026-12-28",
      hour: 8,
    });
    expect(manilaClock(new Date("2026-12-27T16:00:00Z")).day).toBe(
      "2026-12-28",
    );
  });

  it("changes its line from day to day", () => {
    expect(morningMessage("2026-12-28").body).not.toBe(
      morningMessage("2026-12-29").body,
    );
  });
});
