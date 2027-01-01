import { describe, expect, it } from "vitest";
import { MOVES, SPECIES, STATUS_MOVES } from "../../../src/game/data/gameData";
import type { Move } from "../../../src/game/data/model/interfaces/move";
import type { StatusMove } from "../../../src/game/data/model/interfaces/statusMove";
import type { Language } from "../../../src/game/data/model/types/language";
import {
  LANGUAGES,
  toLanguage,
  getCandyName,
  getCardLevelText,
  getDayCareName,
  getFloorText,
  getLevelText,
  getMoveName,
  getPokemonName,
  getStartText,
} from "../../../src/game/data/names";
import data from "../../../src/game/generated/names.json";
import { UNREADABLE_SENTENCE } from "../../../src/ui/texts";
import { CHARIZARD, HEAT_ROTOM, MEGA_CHARIZARD_X } from "../madeUp/pokemonIds";

describe("the names", () => {
  it("are there in the languages that the extension knows", () => {
    expect(data.languages).toEqual([...LANGUAGES]);
  });

  it.each(LANGUAGES)("name every Pokémon in %s", (language: Language) => {
    const names: string[] = [...SPECIES.keys()].map((id: number) => getPokemonName(id, language));

    expect(names.filter((name: string) => name.trim() === "")).toEqual([]);
    expect(new Set(names).size).toBeGreaterThan(SPECIES.size * 0.95);
  });

  // As the game shows them, looked up in its language files.
  it.each([
    ["fr", "Dracaufeu", "Méga-Dracaufeu X", "Motisma (Forme Chaleur)", "Niv. 5", "Départ : étage 5", "Étage 60–68"],
    ["en", "Charizard", "Mega Charizard X", "Rotom (Heat Form)", "Lv. 5", "Start: floor 5", "Floor 60–68"],
    ["es", "Charizard", "Mega-Charizard X", "Rotom (Forma Calor)", "Nv. 5", "Salida: piso 5", "Piso 60–68"],
    ["de", "Glurak", "Mega-Glurak X", "Rotom (Hitzeform)", "Lv. 5", "Start: Ebene 5", "Ebene 60–68"],
    ["zh-Hans", "喷火龙", "超级喷火龙X", "洛托姆 (加热形态)", "Lv.5", "起点：第5层", "第60–68层"],
    ["zh-Hant", "噴火龍", "超級噴火龍X", "洛托姆 (加熱形態)", "Lv.5", "起點：第5層", "第60–68層"],
    ["ko", "리자몽", "메가리자몽X", "로토무 (히트폼)", "Lv.5", "시작: 5층", "60–68층"],
    ["ja", "リザードン", "メガリザードンX", "ロトム (ヒートロトム)", "Lv.5", "スタート：5階", "60–68階"],
  ] as const)(
    "are those of the game in %s",
    (language: Language, plain: string, mega: string, form: string, level: string, start: string, floors: string) => {
      expect([CHARIZARD, MEGA_CHARIZARD_X, HEAT_ROTOM].map((id: number) => getPokemonName(id, language))).toEqual([
        plain,
        mega,
        form,
      ]);
      expect(getLevelText(5, language)).toBe(level);
      expect(getStartText(5, language)).toBe(start);
      expect(getFloorText("60–68", language)).toBe(floors);
    },
  );

  it.each(LANGUAGES)("name every move in %s", (language: Language) => {
    const names: string[] = [...MOVES, ...STATUS_MOVES].map(({ key }: Move | StatusMove) => getMoveName(key, language));

    expect(names.filter((name: string) => name.trim() === "")).toEqual([]);
  });

  it("name a move as the game does, and that of a form like the one it comes from", () => {
    expect(["sleep-powder", "judgment-fire"].map((key: string) => getMoveName(key, "de"))).toEqual([
      "Schlafpuder",
      "Urteilskraft",
    ]);
    expect(getMoveName("sleep-powder", "fr")).toBe("Poudre Dodo");
  });

  // The same, for what stands on the card of a Pokémon.
  it.each([
    ["fr", "Bonbon Exp. Big", "Super Bonbon", "Pension", "Nv. 62 → 88"],
    ["en", "Exp. Candy Big", "Rare Candy", "Day Care", "Lv. 62 → 88"],
    ["es", "Caramelo Exp. Big", "Caramelo Raro", "Guardería", "Nv. 62 → 88"],
    ["de", "EP-Bonbon XXL", "Sonderbonbon", "Pension", "Lv. 62 → 88"],
    ["zh-Hans", "经验糖果特大", "神奇糖果", "培育屋", "Lv.62 → 88"],
    ["zh-Hant", "經驗糖果特大", "神奇糖果", "培育屋", "Lv.62 → 88"],
    ["ko", "경험사탕특대", "이상한사탕", "키우미집", "Lv.62 → 88"],
    ["ja", "けいけんアメXXL", "ふしぎなアメ", "育て屋", "Lv.62 → 88"],
  ] as const)(
    "are those of the game for candies and the day care in %s",
    (language: Language, expCandy: string, rareCandy: string, dayCare: string, levels: string) => {
      expect(getCandyName("exp-candy-big", language)).toBe(expCandy);
      expect(getCandyName("rare-candy", language)).toBe(rareCandy);
      expect(getDayCareName(language)).toBe(dayCare);
      expect(getCardLevelText("62 → 88", language)).toBe(levels);
    },
  );

  it("are English for a language that isn't known", () => {
    expect(["de", "it", "", "zh"].map(toLanguage)).toEqual(["de", "en", "en", "en"]);
  });
});

describe("our own texts", () => {
  it.each(LANGUAGES)("are there in %s, without an exclamation mark", (language: Language) => {
    expect(UNREADABLE_SENTENCE[language]).toMatch(/^[^!！¡]*CatchHelper[^!！¡]*$/);
  });
});
