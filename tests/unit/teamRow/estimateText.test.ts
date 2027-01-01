import { describe, expect, it } from "vitest";
import { EstimateKind } from "../../../src/estimates/model/enums/estimateKind";
import type { ReachedStrength } from "../../../src/estimates/model/interfaces/reachedStrength";
import type { Language } from "../../../src/game/data/model/types/language";
import { toEstimateText } from "../../../src/teamRow/ui/estimateText";

function toPlainText(chance: number, seconds: number, language: Language = "en"): string {
  return toEstimateText({ kind: EstimateKind.Wins, chance, seconds }, language).replaceAll("\u00a0", " ");
}

describe("toEstimateText", () => {
  it.each([
    [1, "> 99%"],
    [0.995, "> 99%"],
    [0.9949, "~99%"],
    [0.924, "~92%"],
    [0.005, "~1%"],
  ])("never promises everything or nothing: %f is %s", (chance: number, text: string) => {
    expect(toPlainText(chance, 100)).toBe(`Success: ${text} · ~1:40 min`);
  });

  it("has no time for a team that hardly ever wins, because that would be read as the time of a win", () => {
    expect(toPlainText(0.0049, 100)).toBe("Success: < 1%");
    expect(toPlainText(0, 10, "de")).toBe("Erfolg: < 1 %");
    expect(toEstimateText({ kind: EstimateKind.Wins, chance: 0 }, "ja")).toBe("成功率：<\u00a01%");
  });

  it.each([
    [1, "~5 s"],
    [42, "~40 s"],
    [58, "~1:00 min"],
    [63, "~1:05 min"],
    [912, "~15:10 min"],
  ])("rounds %i seconds to %s", (seconds: number, text: string) => {
    expect(toPlainText(0.5, seconds)).toBe(`Success: ~50% · ${text}`);
  });

  it.each([
    ["fr", "Réussite : ~92 % · ~1:05 min", "Réussite : > 99 % · ~40 s"],
    ["en", "Success: ~92% · ~1:05 min", "Success: > 99% · ~40 s"],
    ["es", "Éxito: ~92 % · ~1:05 min", "Éxito: > 99 % · ~40 s"],
    ["de", "Erfolg: ~92 % · ~1:05 Min.", "Erfolg: > 99 % · ~40 Sek."],
    ["zh-Hans", "成功率：约92% · 约1分05秒", "成功率：> 99% · 约40秒"],
    ["zh-Hant", "成功率：約92% · 約1分05秒", "成功率：> 99% · 約40秒"],
    ["ko", "성공률: 약 92% · 약 1분 05초", "성공률: > 99% · 약 40초"],
    ["ja", "成功率：約92% · 約1分05秒", "成功率：> 99% · 約40秒"],
  ] as const)("is written as usual in %s", (language: Language, usual: string, sure: string) => {
    expect(toPlainText(0.92, 65, language)).toBe(usual);
    expect(toPlainText(1, 40, language)).toBe(sure);
  });

  // As the game writes them after a fight, looked up in its language files.
  it.each([
    ["fr", "~ Nv. 85", "~ Rang V"],
    ["en", "~ Lv. 85", "~ Rank V"],
    ["es", "~ Nv. 85", "~ Rango V"],
    ["de", "~ Lv. 85", "~ Rang V"],
    ["zh-Hans", "Lv.85左右", "等阶V左右"],
    ["zh-Hant", "Lv.85左右", "等階V左右"],
    ["ko", "Lv.85 정도", "랭크 V 정도"],
    ["ja", "Lv.85前後", "ランクV前後"],
  ] as const)(
    "names the level or the rank that a boss reaches in %s",
    (language: Language, level: string, rank: string) => {
      const texts: string[] = [
        { kind: EstimateKind.Strength, level: 85, rank: 0 },
        { kind: EstimateKind.Strength, level: 100, rank: 5 },
      ].map((reached: ReachedStrength) => toEstimateText(reached, language).replaceAll("\u00a0", " "));

      expect(texts).toEqual([level, rank]);
    },
  );

  it("names the floors in the game's words, and only one when it is always the same", () => {
    expect(toEstimateText({ kind: EstimateKind.Falls, lowestFall: 60, highestFall: 68 }, "de")).toBe("Ebene 60–68");
    expect(toEstimateText({ kind: EstimateKind.Falls, lowestFall: 7, highestFall: 7 }, "ja")).toBe("7階");
  });
});
