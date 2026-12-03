// @vitest-environment jsdom
import { describe, expect, it } from "vitest";
import { applyUiVariant, DEFAULT_UI_VARIANT, resolveUiVariant, UI_VARIANT_IDS } from "./ui-variants";

describe("UI variants", () => {
  it("registers classic and refined with refined as the default", () => {
    expect(UI_VARIANT_IDS).toEqual(["classic", "refined"]);
    expect(DEFAULT_UI_VARIANT).toBe("refined");
  });

  it("falls back to refined for missing or future ids", () => {
    expect(resolveUiVariant(undefined)).toBe("refined");
    expect(resolveUiVariant("future-ui")).toBe("refined");
    expect(resolveUiVariant("classic")).toBe("classic");
  });

  it("writes the resolved variant to the root data attribute", () => {
    const root = document.createElement("html");

    expect(applyUiVariant("classic", root)).toBe("classic");
    expect(root.dataset.uiVariant).toBe("classic");

    expect(applyUiVariant("future-ui", root)).toBe("refined");
    expect(root.dataset.uiVariant).toBe("refined");
  });
});
