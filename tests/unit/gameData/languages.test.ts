import { describe, expect, it } from "vitest";
import { readLanguage, readLanguageFiles } from "../../../scripts/gameData/languages/languages";
import type { Language } from "../../../scripts/gameData/languages/model/interfaces/language";

describe("the script that reads the game's languages", () => {
  const file: string =
    'w.D["zh-Hans"]={pokemon:{1:["妙蛙种子","种子宝可梦"]},moves:{"sleep-powder":"催眠粉"}},w.T["zh-Hans"]={"Anciens":"远古",Roche:"大石","Roche (type)":"岩石"}';

  it("finds the names and texts, and shows French where a text is missing", () => {
    const language: Language = readLanguage("zh-Hans", [file]);

    expect(language.getPokemonName(1, "Bulbizarre")).toBe("妙蛙种子");
    expect(language.translate("Anciens")).toBe("远古");
    expect(language.translate("Troizépi")).toBe("Troizépi");
    expect([language.translateType("Roche"), language.translate("Roche")]).toEqual(["岩石", "大石"]);
    expect(() => language.getPokemonName(2, "Herbizarre")).toThrow("the name of 2 in zh-Hans");
    expect(language.getMoveName("sleep-powder", "Poudre Dodo")).toBe("催眠粉");
    expect(() => language.getMoveName("tackle", "Charge")).toThrow('the name of the move "tackle" in zh-Hans');
  });

  it("knows the files from the start of the game, and needs none for French", () => {
    const files: Map<string, string[]> = readLanguageFiles(
      'window.LANG_FILES={fr:[],de:["https://example.org/lang-de.1.js"]}',
    );

    expect([...files]).toEqual([
      ["fr", []],
      ["de", ["https://example.org/lang-de.1.js"]],
    ]);
    expect(readLanguage("fr", []).getPokemonName(1, "Bulbizarre")).toBe("Bulbizarre");
    expect(readLanguage("fr", []).getMoveName("sleep-powder", "Poudre Dodo")).toBe("Poudre Dodo");
    expect(() => readLanguage("de", [])).toThrow("de");
  });
});
