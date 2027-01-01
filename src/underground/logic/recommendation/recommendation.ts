import type { OwnedPokemon } from "../../../game/save/model/interfaces/ownedPokemon";
import type { Save } from "../../../game/save/model/interfaces/save";
import { readSave } from "../../../game/save/save";
import { logOnce } from "../../../logging/logOnce";
import { Portions } from "../../../pacing/portions";
import { estimateFloors } from "../floors/floorEstimate";
import type { FloorEstimate } from "../floors/model/interfaces/floorEstimate";
import type { FreeSlot } from "../teams/model/interfaces/freeSlot";
import type { TeamRecommendation } from "../teams/model/interfaces/teamRecommendation";
import { recommendTeams } from "../teams/teams";
import { getKeptTeams } from "./keptTeams";
import type { Choice } from "./model/interfaces/choice";
import type { Situation } from "./model/interfaces/situation";
import type { SlotSearch } from "./model/interfaces/slotSearch";
import type { TeamAdvice } from "./model/interfaces/teamAdvice";
import type { UndergroundAdvice } from "./model/types/undergroundAdvice";
import { describeSituation, differsOnlyInLootLoss, getSituation } from "./situation";
import { TeamsAway } from "./teamsAway";

const UNREADABLE: UndergroundAdvice = { readable: false };

/**
 * Works out what to show from the save, but only when it has to. The game writes its save every few seconds, mostly without
 * a change that matters here, and choosing the teams is by far the most work.
 */
export class UndergroundAdvisor {
  private readonly teamsAway: TeamsAway = new TeamsAway();
  private lastText: string | null | undefined;
  private lastDay: string = "";
  private lastLootLossPercent?: number;
  private ownedPokemon: readonly OwnedPokemon[] = [];
  /** Empty when the save couldn't be read, so that no situation is known. */
  private lastSituation: string = "";
  private lastAdvice: Promise<UndergroundAdvice | undefined> = Promise.resolve(UNREADABLE);
  /** Whether working out the advice for the last situation has failed. */
  private failed: boolean = false;
  private lastChoice?: Choice;
  private search?: SlotSearch;
  private reading: AbortController = new AbortController();
  private choice: AbortController = new AbortController();

  /**
   * The first function is called when there is more to show than the last advice had, without a change of the save. The second one is
   * called when a search for teams begins, which can take a while.
   */
  constructor(
    private readonly onMoreAdvice: () => void,
    private readonly onSearch?: () => void,
  ) {}

  /**
   * Gives the same object as before when nothing had to be worked out again. Gives nothing when a newer call came meanwhile: then
   * that one brings the answer. What has failed would fail again, so it is only tried again in another situation or after `allowRetry`.
   */
  async getAdvice(
    saveText: string | null,
    today: string,
    highestLootLossPercent: number,
  ): Promise<UndergroundAdvice | undefined> {
    this.reading.abort();
    this.reading = new AbortController();
    const { signal }: AbortController = this.reading;

    try {
      const sameSave: boolean = saveText === this.lastText && today === this.lastDay;

      if (!sameSave || highestLootLossPercent !== this.lastLootLossPercent) {
        await this.readAgain(saveText, today, highestLootLossPercent, signal);
      }

      const advice: UndergroundAdvice | undefined = await this.lastAdvice;

      return signal.aborted ? undefined : advice;
    } catch (error) {
      if (signal.aborted) {
        return undefined;
      }

      this.choice.abort();
      this.lastText = saveText;
      this.lastDay = today;
      this.lastLootLossPercent = highestLootLossPercent;
      this.ownedPokemon = [];
      this.lastSituation = "";
      this.lastAdvice = Promise.resolve(UNREADABLE);
      this.search = undefined;
      logOnce("Reading the save has failed.", error);

      return UNREADABLE;
    }
  }

  /** Makes the next call read the save even when it is the same. What didn't fail is not worked out again because of that. */
  allowRetry(): void {
    this.lastText = undefined;

    if (this.failed) {
      this.lastSituation = "";
    }
  }

  /**
   * All that the player owns, by the save that was read last. This isn't part of the advice, which stays the same object when
   * something has changed about those who can't go.
   */
  getOwnedPokemon(): readonly OwnedPokemon[] {
    return this.ownedPokemon;
  }

  /** Nothing when no search for teams is running. */
  getSearch(): SlotSearch | undefined {
    return this.search;
  }

  /** Ends what is being worked out, for good. */
  stop(): void {
    this.reading.abort();
    this.choice.abort();
  }

  private async readAgain(
    saveText: string | null,
    today: string,
    highestLootLossPercent: number,
    signal: AbortSignal,
  ): Promise<void> {
    const portions: Portions = new Portions(signal);
    await portions.pauseWhenDue();
    const save: Save | undefined = await readSave(saveText, portions);
    await portions.pauseWhenDue();
    const situation: Situation | undefined = save && getSituation(save, today, highestLootLossPercent);
    await portions.pauseWhenDue();
    const description: string = situation === undefined ? "" : describeSituation(situation);
    // A pause looks at the signal only when it really waits, and a newer call can have come during any of them.
    signal.throwIfAborted();
    this.lastText = saveText;
    this.lastDay = today;
    this.lastLootLossPercent = highestLootLossPercent;
    this.ownedPokemon = save?.pokemon ?? [];

    if (description !== this.lastSituation) {
      this.choice.abort();
      this.choice = new AbortController();
      this.lastSituation = description;
      this.failed = false;
      this.search = situation && createSearch(situation);
      this.lastAdvice =
        situation === undefined ? Promise.resolve(UNREADABLE) : this.workOutAdvice(situation, this.choice.signal);

      if (this.search !== undefined) {
        this.onSearch?.();
      }
    }
  }

  private async workOutAdvice(situation: Situation, signal: AbortSignal): Promise<UndergroundAdvice | undefined> {
    try {
      const portions: Portions = new Portions(signal);
      const lastTeams: readonly TeamAdvice[] = this.lastChoice?.teams ?? [];
      this.teamsAway.update(situation.teamsAway, lastTeams);
      await portions.pauseWhenDue();
      const recommended: TeamAdvice[] = await this.chooseAgain(situation, portions);
      signal.throwIfAborted();
      this.lastChoice = { situation, teams: recommended };
      this.search = undefined;
      const complete: Promise<UndergroundAdvice> = this.addTeamsAway(recommended, situation, portions);
      const known: TeamAdvice[] = this.teamsAway.getKnown(situation.teamsAway);
      // After the last START of the day the other slots still show teams, which must not stay until the sent one is estimated.
      const popupsChange: boolean = recommended.length > 0 || lastTeams.length > 0;

      if (popupsChange && known.length < situation.teamsAway.length) {
        void this.showLater(complete, signal);

        return createAdvice(recommended, known, situation);
      }

      return await complete;
    } catch (error) {
      return this.answerFailure(error, signal);
    }
  }

  /** The teams stay when the player did what was recommended, and when only another start may be recommended for them. */
  private async chooseAgain(situation: Situation, portions: Portions): Promise<TeamAdvice[]> {
    if (this.lastChoice !== undefined && differsOnlyInLootLoss(this.lastChoice.situation, situation)) {
      return addFloors(this.lastChoice.teams, situation, portions);
    }

    const keptTeams: TeamAdvice[] | undefined = this.lastChoice && getKeptTeams(this.lastChoice, situation);

    return keptTeams ?? addFloors(await recommendTeamsFor(situation, portions), situation, portions);
  }

  /** The situation stays the last one, so that the next save without a change that matters doesn't start the same work again. */
  private answerFailure(error: unknown, signal: AbortSignal): UndergroundAdvice | undefined {
    if (signal.aborted) {
      return undefined;
    }

    this.failed = true;
    this.search = undefined;
    logOnce("Working out the teams has failed.", error);

    return UNREADABLE;
  }

  /** The teams for the free slots don't wait for the others, because the player needs them to go on. */
  private async showLater(complete: Promise<UndergroundAdvice>, signal: AbortSignal): Promise<void> {
    let advice: UndergroundAdvice | undefined;

    try {
      advice = await complete;
    } catch (error) {
      advice = this.answerFailure(error, signal);
    }

    if (!signal.aborted) {
      this.lastAdvice = Promise.resolve(advice);
      this.onMoreAdvice();
    }
  }

  private async addTeamsAway(
    recommended: readonly TeamAdvice[],
    situation: Situation,
    portions: Portions,
  ): Promise<UndergroundAdvice> {
    const away: TeamAdvice[] = await this.teamsAway.getAll(situation.teamsAway, portions);

    return createAdvice(recommended, away, situation);
  }
}

/** Every slot gets a team as long as an expedition is left, and only too few Pokémon are a reason against it. */
function createAdvice(
  recommended: readonly TeamAdvice[],
  away: readonly TeamAdvice[],
  { slots, expeditionsLeft }: Situation,
): UndergroundAdvice {
  const withTeam: Set<number> = new Set(recommended.map(({ slot }: TeamAdvice) => slot));
  const withoutTeam: number[] = slots.map(({ slot }: FreeSlot) => slot).filter((slot: number) => !withTeam.has(slot));

  return { readable: true, recommended, slotsWithoutTeam: expeditionsLeft === 0 ? [] : withoutTeam, away };
}

/** Nothing when no team can leave today, because then nothing is looked for. */
function createSearch({ slots, expeditionsLeft }: Situation): SlotSearch | undefined {
  if (slots.length === 0 || expeditionsLeft === 0) {
    return undefined;
  }

  return { searchedSlots: slots.map(({ slot }: FreeSlot) => slot) };
}

function recommendTeamsFor(
  { pokemon, slots, expeditionsLeft }: Situation,
  portions: Portions,
): Promise<TeamRecommendation[]> {
  return recommendTeams(pokemon, slots, expeditionsLeft, portions);
}

async function addFloors(
  recommendations: readonly TeamRecommendation[],
  { startFloors, highestLootLossPercent }: Situation,
  portions: Portions,
): Promise<TeamAdvice[]> {
  const teams: TeamAdvice[] = [];

  for (const recommendation of recommendations) {
    const { theme, team }: TeamRecommendation = recommendation;
    const floors: FloorEstimate = await estimateFloors(theme, team, startFloors, highestLootLossPercent, portions);
    teams.push({ ...recommendation, floors });
  }

  return teams;
}
