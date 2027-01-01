import type { ContentScriptContext } from "wxt/utils/content-script-context";
import { getSaveText } from "../game/save/saveText";
import type { OpenCard } from "../game/screens/model/interfaces/openCard";
import { PokemonCard } from "../game/screens/pokemonCard";
import { LoadedOnce } from "../loading/loadedOnce";
import { logOnce } from "../logging/logOnce";
import { RepeatedWork } from "../pacing/repeatedWork";
import { showsSamePokemon } from "./logic/samePokemon";
import type { LevelingAdvice } from "./model/interfaces/levelingAdvice";
import type { LevelingAdvisor } from "./levelingAdvisor";
import type { LevelingPanel } from "./ui/levelingPanel";

/**
 * While the player holds the button of a candy, there are up to 20 changes a second. Each work reads the whole save again, so it is done less
 * often then, but often enough that the numbers seem to follow every candy.
 */
const SHORTEST_INTERVAL_MILLISECONDS: number = 150;

/**
 * Says on the game's card of a Pokémon what the best way is to level that one. It is worked out when the card is opened, and
 * anew whenever the player has used a candy on it.
 */
export class LevelingTips {
  private readonly card: PokemonCard = new PokemonCard(() => {
    this.handleChange();
  });
  private readonly work: RepeatedWork = new RepeatedWork(() => this.showAdvice(), SHORTEST_INTERVAL_MILLISECONDS);
  private readonly loadedParts: LoadedOnce<[LevelingAdvisor, LevelingPanel]> = new LoadedOnce(() => this.loadParts());
  private panel?: LevelingPanel;
  private reading: AbortController = new AbortController();
  /** The one that the advice is for, whether it is still being worked out or shown already. Nothing while no card is open. */
  private advised?: OpenCard;

  constructor(private readonly context: ContentScriptContext) {}

  start(): void {
    this.context.onInvalidated(() => {
      this.card.stop();
      this.stopShowing();
    });
    this.card.start();
  }

  private handleChange(): void {
    const card: OpenCard | undefined = this.card.getOpenCard();

    if (!this.isAdvised(card)) {
      this.stopShowing();
    }

    if (card !== undefined) {
      this.work.request();
    }
  }

  /** Whether what is worked out or shown is about the Pokémon on this card. */
  private isAdvised(card: OpenCard | undefined): boolean {
    return (
      card !== undefined &&
      this.advised !== undefined &&
      card.element === this.advised.element &&
      showsSamePokemon(card, this.advised)
    );
  }

  private stopShowing(): void {
    this.advised = undefined;
    this.reading.abort();
    this.panel?.hide();
  }

  private async showAdvice(): Promise<void> {
    const card: OpenCard | undefined = this.card.getOpenCard();

    // It can have been closed since the work was asked for.
    if (card === undefined || this.context.isInvalid) {
      return;
    }

    this.advised = card;
    this.reading = new AbortController();
    const { signal }: AbortController = this.reading;

    try {
      const [advisor, panel]: [LevelingAdvisor, LevelingPanel] = await this.loadedParts.get();
      this.panel = panel;
      const advice: LevelingAdvice | undefined = await advisor.advise(card, getSaveText(), signal);
      signal.throwIfAborted();

      // The player can have gone on to another one meanwhile.
      if (advice === undefined || !this.isAdvised(this.card.getOpenCard())) {
        panel.hide();
      } else {
        panel.show(advice, card);
      }
    } catch (error) {
      if (!signal.aborted) {
        logOnce("The best way to level a Pokémon could not be worked out.", error);
        this.panel?.hide();
      }
    }
  }

  /** What works with the game's data waits until a card is opened for the first time. */
  private async loadParts(): Promise<[LevelingAdvisor, LevelingPanel]> {
    const [advisorFile, panelFile]: [typeof import("./levelingAdvisor"), typeof import("./ui/levelingPanel")] =
      await Promise.all([import("./levelingAdvisor"), import("./ui/levelingPanel")]);

    return [new advisorFile.LevelingAdvisor(), await panelFile.LevelingPanel.create(this.context)];
  }
}
