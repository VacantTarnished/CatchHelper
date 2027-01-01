import type { OpenCard } from "../game/screens/model/interfaces/openCard";
import type { OwnedPokemon } from "../game/save/model/interfaces/ownedPokemon";
import type { Save } from "../game/save/model/interfaces/save";
import { readSave } from "../game/save/save";
import { Portions } from "../pacing/portions";
import { adviseForAll } from "./logic/levelingAdvice";
import { findOpenPokemon, keepSameXp } from "./logic/openPokemon";
import { showsSamePokemon } from "./logic/samePokemon";
import type { LevelingAdvice } from "./model/interfaces/levelingAdvice";
import type { ShownPokemon } from "./model/types/shownPokemon";

const WITHOUT_SAVE: LevelingAdvice = { readable: false, losesEvolution: false };

/** Knows whose card is open, for as long as it is the same one. */
export class LevelingAdvisor {
  private card?: WeakRef<Element>;
  private shown?: ShownPokemon;
  private uids: ReadonlySet<string> = new Set();

  /** Reading the save ends with an error once nobody waits for the advice any more. */
  async advise(card: OpenCard, saveText: string | null, signal: AbortSignal): Promise<LevelingAdvice | undefined> {
    const save: Save | undefined = await readSave(saveText, new Portions(signal));

    if (save === undefined) {
      return WITHOUT_SAVE;
    }

    const candidates: OwnedPokemon[] = this.findCandidates(card, save);
    this.card = new WeakRef(card.element);
    this.shown = { speciesId: card.speciesId, shiny: card.shiny, rank: card.rank, level: card.level };
    this.uids = new Set(candidates.map(({ uid }: OwnedPokemon) => uid));

    return adviseForAll(candidates, save, card.canRankUp);
  }

  /**
   * After a candy the card runs through the levels for a moment, while the save is ahead of it. So it is only looked for once, and among
   * several the candy shows which one it is.
   */
  private findCandidates(card: OpenCard, { pokemon, journey }: Save): OwnedPokemon[] {
    const known: boolean =
      this.shown !== undefined && this.card?.deref() === card.element && showsSamePokemon(card, this.shown);

    if (!known) {
      return findOpenPokemon(card, pokemon, journey);
    }

    return keepSameXp(
      pokemon.filter(({ uid }: OwnedPokemon) => this.uids.has(uid)),
      card.xp,
    );
  }
}
