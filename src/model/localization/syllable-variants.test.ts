import { describe, expect, it } from "vitest";

import { buildPartialSyllableMoveVariants, buildSyllableVariants } from "./syllable-variants";

const options = {
  styleId: "western-medieval",
  entityType: "burg" as const,
  sourceName: "Przystań",
  entityKey: "burg:42"
};

describe("syllable variants", () => {
  it("produces deterministic one- and two-character variants", () => {
    const first = buildSyllableVariants("普尔泽伊", options);
    const second = buildSyllableVariants("普尔泽伊", options);

    expect(first.length).toBeGreaterThan(0);
    expect(first).toEqual(second);
    expect(first.some(text => text !== "普尔泽伊" && text.includes("伊"))).toBe(true);
    expect(first.some(text => text !== "普尔泽伊" && !text.includes("伊"))).toBe(true);
  });

  it("prefers less-used characters when frequencies differ", () => {
    const lowFrequency = new Map([
      ["塞", 0],
      ["希", 20],
      ["索", 40],
      ["斯", 50]
    ]);
    const variants = buildSyllableVariants("斯特", {
      ...options,
      sourceName: "Steska",
      characterUse: lowFrequency
    });

    expect(variants[0]).toMatch(/^[塞希索]/u);
    expect(variants[0]).toBe("塞特");
  });

  it("never returns the original stem, adjacent repeats or non-Han text", () => {
    for (const text of buildSyllableVariants("普尔泽伊", { ...options, limit: 100 })) {
      expect(text).not.toBe("普尔泽伊");
      expect(text).toMatch(/^\p{Script=Han}+$/u);
      expect(text).not.toMatch(/(.)\1/u);
    }
  });
});

describe("partial syllable movement", () => {
  it("produces deterministic adjacent swaps and a tail move with an anchor", () => {
    const first = buildPartialSyllableMoveVariants("普尔泽伊", options);
    const second = buildPartialSyllableMoveVariants("普尔泽伊", options);

    expect(first).toEqual(second);
    expect(first.length).toBeGreaterThan(0);
    expect(first).toContain("尔普泽伊");
    for (const text of first) {
      expect(text).not.toBe("普尔泽伊");
      expect(text).toMatch(/^\p{Script=Han}+$/u);
      expect(text).not.toMatch(/(.)\1/u);
      expect([...text].some((character, index) => character === [..."普尔泽伊"][index])).toBe(true);
    }
  });

  it("does not shuffle or reverse the complete stem", () => {
    const variants = buildPartialSyllableMoveVariants("甲乙丙丁", { ...options, limit: 100 });
    expect(variants).not.toContain("丁丙乙甲");
    expect(variants.length).toBeLessThanOrEqual(4);
  });

  it("is deterministic across 1000 generated sources", () => {
    const characters = ["普", "尔", "泽", "伊", "斯", "特", "阿"];
    for (let index = 0; index < 1000; index++) {
      const stem = Array.from({ length: 4 }, (_, offset) => characters[(index + offset * 3) % characters.length]).join(
        ""
      );
      const input = { ...options, sourceName: `Generated ${index}`, entityKey: `burg:${index}` };
      expect(buildPartialSyllableMoveVariants(stem, input)).toEqual(buildPartialSyllableMoveVariants(stem, input));
    }
  });
});
