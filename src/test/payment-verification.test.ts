import { expect, it } from "vitest";
import { canVerifyPayment } from "@/lib/payment-verification";

it("never permits sandbox payments to mark an order paid or verify payment", () => {
  expect(canVerifyPayment("sandbox", false)).toBe(false);
  expect(canVerifyPayment("sandbox", true)).toBe(false);
});

it("permits only an actual live payment in the live environment", () => {
  expect(canVerifyPayment("live", true)).toBe(true);
  expect(canVerifyPayment("live", false)).toBe(false);
  expect(canVerifyPayment("live", undefined)).toBe(false);
});