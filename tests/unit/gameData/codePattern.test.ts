import { describe, expect, it } from "vitest";
import { toCodePattern } from "../../../scripts/gameData/gameCode/codePattern";

describe("toCodePattern", () => {
  it("finds the code whatever its names are, a dollar sign among them", () => {
    const pattern: RegExp = toCodePattern("Math.floor(@stat*@level/100)+5");

    expect(pattern.exec("a=Math.floor($e*x_1/100)+5;")?.[0]).toBe("Math.floor($e*x_1/100)+5");
    expect(pattern.test("Math.floor(a*b/100)+6")).toBe(false);
    expect(pattern.test("Math.floor(a+b/100)+5")).toBe(false);
  });

  it("takes every sign of the code for itself, and not for a part of an expression", () => {
    const code: string = "[...a.b||[]].filter(c=>c?.d>=1&&{e:!0})^$\\";

    expect(toCodePattern(code).exec(` ${code} `)?.[0]).toBe(code);
    expect(toCodePattern("a.b").test("a-b")).toBe(false);
  });

  it("wants the same name wherever the same placeholder stands", () => {
    const pattern: RegExp = toCodePattern("Math.max(@save.top,@save.best)");

    expect(pattern.test("Math.max(a.top,a.best)")).toBe(true);
    expect(pattern.test("Math.max(a.top,b.best)")).toBe(false);
  });

  it("gives what it found under the name of the placeholder, also where something else than a name has to stand", () => {
    const pattern: RegExp = toCodePattern("@list.push([@level,@move])", { level: /\d+/, move: /"[^"]+"/ });

    expect({ ...pattern.exec('$l.push([12,"ember"])')?.groups }).toEqual({ list: "$l", level: "12", move: '"ember"' });
    expect(pattern.test('$l.push([n,"ember"])')).toBe(false);
  });
});
