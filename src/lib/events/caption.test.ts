import { expect, it } from "vitest";
import { withoutContactFooter } from "./caption";

it("drops the contact footer copied from Instagram", () => {
  const caption = "Hẹn gặp bạn trong đêm hội!\n\n——————————————\n📍 The Hot Beer Garden\n⏰ Giờ mở cửa: 17h30 – Late\n\n#TheHot";
  expect(withoutContactFooter(caption)).toBe("Hẹn gặp bạn trong đêm hội!");
});

it("keeps text after a divider that is not a contact footer", () => {
  const caption = "Line-up tối nay\n———\nDJ Annie\n📍 Sân khấu chính";
  expect(withoutContactFooter(caption)).toBe(caption);
});

it("returns undefined when nothing is left", () => {
  expect(withoutContactFooter(undefined)).toBeUndefined();
  expect(withoutContactFooter("\n———\n📍 The Hot")).toBeUndefined();
});
