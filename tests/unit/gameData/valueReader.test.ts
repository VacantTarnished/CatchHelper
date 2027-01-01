import { describe, expect, it } from "vitest";
import { parseScript } from "../../../scripts/gameData/gameCode/codeSearch";
import type { GameValue } from "../../../scripts/gameData/gameCode/model/types/gameValue";
import { readAssignedValue } from "../../../scripts/gameData/gameCode/valueReader";

function readValueIn(code: string): GameValue {
  return readAssignedValue(parseScript(code), "DATA");
}

describe("the script that reads the game's code", () => {
  it("works out data that is written as lists and simple functions", () => {
    const code: string = "t.DATA=[{id:1,on:!0},...[2,3].map(n=>({id:n*10,on:!1}))]";

    expect(readValueIn(code)).toEqual([
      { id: 1, on: true },
      { id: 20, on: false },
      { id: 30, on: false },
    ]);
  });

  it("never runs code, and stops at what it doesn't understand", () => {
    expect(() => readValueIn("t.DATA=[fetch('https://example.org')]")).toThrow();
    expect(() => readValueIn("t.DATA=(()=>1)()")).toThrow();
    expect(() => readValueIn("t.OTHER=1")).toThrow("DATA");
  });

  it("fills the gaps of a template text, and takes the names of a parameter from a list", () => {
    expect(readValueIn("t.DATA=[[1,'a'],[2,'b']].map(([n,l])=>`${l}-${n*2}!`)")).toEqual(["a-2!", "b-4!"]);
  });

  it("reads only what an object itself has, and not what every object inherits", () => {
    expect(readValueIn("t.DATA=[{name:'a'}].map(e=>e.name)")).toEqual(["a"]);

    for (const name of ["constructor", "toString", "__proto__", "missing"]) {
      expect(() => readValueIn(`t.DATA=[{name:'a'}].map(e=>e.${name})`)).toThrow(`There is no "${name}"`);
    }
  });

  it("stops at a list with a gap, an expression for texts and a list in the middle of a text", () => {
    expect(() => readValueIn("t.DATA=[1,,2]")).toThrow("A list with a gap");
    expect(() => readValueIn("t.DATA=[/a/]")).toThrow("/a/ is not understood");
    expect(() => readValueIn("t.DATA=`${[1]}`")).toThrow("in the middle of a text");
  });
});
