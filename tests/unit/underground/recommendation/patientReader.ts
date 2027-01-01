import type { TeamAdvice } from "../../../../src/underground/logic/recommendation/model/interfaces/teamAdvice";
import type { UndergroundAdvice } from "../../../../src/underground/logic/recommendation/model/types/undergroundAdvice";
import { UndergroundAdvisor } from "../../../../src/underground/logic/recommendation/recommendation";
import type { PlainSave } from "../../../testPage/saves/model/interfaces/plainSave";
import type { SavedExpedition } from "../../../testPage/saves/model/interfaces/savedExpedition";
import { getAllTeams } from "./allTeams";
import { LOOT_LOSS } from "./lootLoss";
import { TODAY } from "../../madeUp/days";

/** Asks an advisor as the extension does: once more when it has more to say. */
export class PatientReader {
  /** Every advice so far, in the order in which it would be shown. */
  readonly shown: (readonly TeamAdvice[] | undefined)[] = [];
  private tellAboutMore: () => void = () => undefined;
  private readonly advisor: UndergroundAdvisor = new UndergroundAdvisor(() => {
    this.tellAboutMore();
  });

  async read(save: PlainSave, today: string = TODAY): Promise<readonly TeamAdvice[]> {
    return this.readText(JSON.stringify(save), today);
  }

  async readText(text: string, today: string = TODAY): Promise<readonly TeamAdvice[]> {
    const more: Promise<void> = new Promise<void>((resolve: () => void) => {
      this.tellAboutMore = resolve;
    });
    const first: readonly TeamAdvice[] = await this.ask(text, today);

    if (hasEveryExpedition(first, text)) {
      return first;
    }

    await more;

    return this.ask(text, today);
  }

  async ask(text: string, today: string = TODAY): Promise<readonly TeamAdvice[]> {
    const advice: UndergroundAdvice | undefined = await this.advisor.getAdvice(text, today, LOOT_LOSS);
    const teams: readonly TeamAdvice[] | undefined = getAllTeams(advice);
    this.shown.push(teams);

    return teams ?? [];
  }

  allowRetry(): void {
    this.advisor.allowRetry();
  }
}

function hasEveryExpedition(teams: readonly TeamAdvice[], text: string): boolean {
  const { under }: PlainSave = JSON.parse(text) as PlainSave;

  return under.slots.every(({ bay }: SavedExpedition) => teams.some(({ slot }: TeamAdvice) => slot === bay));
}
