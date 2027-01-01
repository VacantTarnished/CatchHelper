import { describe, expect, it } from "vitest";
import { calculateGain, calculatePossibleGain, isMoreThanLuck, isSure } from "../../../src/improvements/logic/gains";
import type { Gain } from "../../../src/improvements/logic/model/interfaces/gain";
import type { TeamRecord } from "../../../src/improvements/logic/model/interfaces/teamRecord";
import { addValue, createSample } from "../../../src/improvements/logic/sample";

const FIGHTS: number = 1000;

/** Each win took so many seconds, and one second more or less by turns. */
function createTeamRecord(chance: number, seconds: number, success: number = chance): TeamRecord {
  const measured: TeamRecord = {
    team: [],
    wins: Math.round(chance * FIGHTS),
    success: createSample(),
    seconds: createSample(),
  };

  for (let fight: number = 0; fight < FIGHTS; fight++) {
    addValue(measured.success, success);
  }

  for (let win: number = 0; win < measured.wins; win++) {
    addValue(measured.seconds, seconds + (win % 2 === 0 ? 1 : -1));
  }

  return measured;
}

describe("isSure", () => {
  it("begins at 99 of 100", () => {
    expect(isSure(createTeamRecord(0.99, 60))).toBe(true);
    expect(isSure(createTeamRecord(0.989, 60))).toBe(false);
  });
});

describe("calculateGain", () => {
  it("goes by how well the fights went below 99 percent, whatever the time does", () => {
    expect(calculateGain(createTeamRecord(0.5, 60), createTeamRecord(0.53, 90)).size).toBeCloseTo(0.03);
    expect(calculateGain(createTeamRecord(0.5, 60), createTeamRecord(0.5, 10)).size).toBeCloseTo(0);
  });

  it("still tells teams apart that never win", () => {
    expect(calculateGain(createTeamRecord(0, 0, 0.02), createTeamRecord(0, 0, 0.05)).size).toBeCloseTo(0.03);
  });

  it("goes by the time from 99 percent on", () => {
    const { size, error }: Gain = calculateGain(createTeamRecord(1, 100), createTeamRecord(1, 97));

    expect(size).toBeCloseTo(3);
    expect(error).toBeCloseTo(Math.sqrt(2 / FIGHTS));
    expect(calculateGain(createTeamRecord(0.99, 100), createTeamRecord(1, 100)).size).toBeCloseTo(0, 1);
  });

  it("gives nothing for a fast team that no longer wins surely", () => {
    expect(calculateGain(createTeamRecord(1, 100), createTeamRecord(0.98, 50)).size).toBe(0);
    expect(calculateGain(createTeamRecord(1, 100), createTeamRecord(0, 0)).size).toBe(0);
  });
});

describe("calculatePossibleGain", () => {
  it("still counts the time of a team that can only have had bad luck in so few fights", () => {
    const before: TeamRecord = createTeamRecord(1, 100);
    const unlucky: TeamRecord = createTeamRecord(0.985, 90);

    expect(calculateGain(before, unlucky).size).toBe(0);
    expect(calculatePossibleGain(before, unlucky).size).toBeCloseTo(10);
    expect(calculatePossibleGain(before, createTeamRecord(0.95, 50)).size).toBe(0);
  });

  it("is the gain itself below 99 percent", () => {
    const [before, after]: [TeamRecord, TeamRecord] = [createTeamRecord(0.5, 60), createTeamRecord(0.53, 90)];

    expect(calculatePossibleGain(before, after)).toEqual(calculateGain(before, after));
  });
});

describe("isMoreThanLuck", () => {
  it("needs more than three standard deviations, and is never true without a gain", () => {
    expect(isMoreThanLuck({ size: 0.031, error: 0.01 })).toBe(true);
    expect(isMoreThanLuck({ size: 0.029, error: 0.01 })).toBe(false);
    expect(isMoreThanLuck({ size: 0, error: 0 })).toBe(false);
  });
});
