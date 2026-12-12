import { describe, expect, it } from "vitest";
import { analyzeSourceName } from "./source-name-analyzer";

describe("source name analyzer", () => {
  it.each([
    ["Nowa Woda", "新"],
    ["Stara Woda", "旧"],
    ["Czarna Woda", "黑"],
    ["Biała Woda", "白"],
    ["Wielka Woda", "大"],
    ["Mała Woda", "小"]
  ])("translates the Polish modifier in %s", (source, translation) => {
    const analyzed = analyzeSourceName(source, "river");

    expect(analyzed.modifiers).toEqual([source.split(" ")[0].toLowerCase()]);
    expect(analyzed.modifierTranslations).toEqual([translation]);
  });

  it("separates Polish modifiers, head words and structural type words", () => {
    const analyzed = analyzeSourceName("Nowa Włość", "province");

    expect(analyzed).toMatchObject({
      normalized: "nowa włość",
      language: "polish",
      modifiers: ["nowa"],
      modifierTranslations: ["新"],
      head: "włość",
      structuralWords: ["włość"],
      typeWords: ["włość"]
    });
    expect(analyzed.rootFamilyKey).toBe("polish:nowa:włość");
  });

  it("removes route type words before building the head and root family", () => {
    const analyzed = analyzeSourceName("Nowa Droga path", "route");

    expect(analyzed.modifiers).toEqual(["nowa"]);
    expect(analyzed.typeWords).toEqual(["path"]);
    expect(analyzed.head).toBe("droga");
    expect(analyzed.morphology.language).toBe("polish");
  });

  it("groups Polish derivational suffixes by stable root family", () => {
    const city = analyzeSourceName("Dobrowice", "burg");
    const village = analyzeSourceName("Dobrów", "burg");

    expect(city.morphology.derivationalSuffix).toBe("owice");
    expect(village.morphology.derivationalSuffix).toBe("ów");
    expect(city.morphology.stem).toBe("dobr");
    expect(village.morphology.stem).toBe("dobr");
    expect(city.rootFamilyKey).toBe("polish:*:dobr");
    expect(village.rootFamilyKey).toBe(city.rootFamilyKey);
  });

  it.each([
    ["Mindaugiškis", "Mindaugava", "iškis", "ava", "mindaug"],
    ["Kivijärvi", "Kivinen", "järvi", "nen", "kivi"]
  ])("groups related morphology for %s and %s", (left, right, leftSuffix, rightSuffix, stem) => {
    const first = analyzeSourceName(left, "burg");
    const second = analyzeSourceName(right, "burg");

    expect(first.morphology.derivationalSuffix).toBe(leftSuffix);
    expect(second.morphology.derivationalSuffix).toBe(rightSuffix);
    expect(first.morphology.stem).toBe(stem);
    expect(second.morphology.stem).toBe(stem);
    expect(first.rootFamilyKey).toBe(second.rootFamilyKey);
  });

  it("returns deterministic output", () => {
    const source = "Czarna Wielka Kraina - route";
    expect(analyzeSourceName(source, "route")).toEqual(analyzeSourceName(source, "route"));
  });
});
