import { describe, expect, it } from "vitest";
import { parsePercentage } from "../../../src/settings/percentage";

describe("parsePercentage", () => {
  it.each([
    ["0", 0],
    ["5", 5],
    ["100", 100],
    [" 42 ", 42],
    ["007", 7],
    ["\uff11\uff15", 15],
  ])("reads %j", (text: string, percentage: number) => {
    expect(parsePercentage(text)).toBe(percentage);
  });

  it.each(["", " ", "abc", "101", "-1", "-0", "+5", "2.5", "2,5", "5%", "1e1", "0x10", "1 0", "9".repeat(400)])(
    "doesn't take %j",
    (text: string) => {
      expect(parsePercentage(text)).toBeUndefined();
    },
  );
});
