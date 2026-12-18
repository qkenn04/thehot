import { describe, expect, it } from "vitest";
import { findMenuAnchor } from "./menuAnchor";

describe("menu category links", () => {
  it("opens Premium for the Combo anchor", () => {
    expect(findMenuAnchor("#combo")).toEqual({ groupId: "premium", anchor: "combo" });
  });

  it.each(["", "#unknown"])("keeps the default tab for %j", (hash) => {
    expect(findMenuAnchor(hash)).toBeUndefined();
  });
});
