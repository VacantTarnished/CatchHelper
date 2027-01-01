import type { TeamEstimate } from "../estimates/model/types/teamEstimate";
import type { OwnedPokemon } from "../game/save/model/interfaces/ownedPokemon";
import type { FightSave } from "../game/save/model/interfaces/fightSave";
import { readSave } from "../game/save/save";
import { logOnce } from "../logging/logOnce";
import { Portions } from "../pacing/portions";
import { ThreadedFights } from "../threads/threadedFights";
import { createEmptyContent } from "./emptyContent";
import { describeFightSave } from "./fightSaveDescription";
import type { LastRow } from "./lastRow";
import type { ImprovementAdvice } from "./model/interfaces/improvementAdvice";
import type { OpenFight } from "./model/interfaces/openFight";
import type { OpenedFight } from "./model/interfaces/openedFight";
import type { RowContent } from "./model/interfaces/rowContent";
import type { RowTask } from "./model/interfaces/rowTask";
import type { RowWork } from "./model/interfaces/rowWork";
import type { ShownRow } from "./model/interfaces/shownRow";
import type { WorkedOutRow } from "./model/interfaces/workedOutRow";
import { showTeamOnly } from "./teamOnly";

const NO_ADVICE: ImprovementAdvice = { improvements: [] };

/**
 * Works out the team for a fight, then how well it does, and then whom to improve. `show` gets what the row shows, each time that there is more of it. It gets
 * nothing when there is no team to recommend. What `lastRow` knows about the same fight isn't worked out again.
 */
export async function findRowContent(
  opened: OpenedFight,
  lastRow: LastRow,
  signal: AbortSignal,
  show: (row: ShownRow | undefined) => void,
): Promise<void> {
  const portions: Portions = new Portions(signal);
  // Nothing is started before a fight against a boss asks for it, and the end of the signal closes it too.
  const fights: ThreadedFights = new ThreadedFights(portions, signal);

  try {
    await workOut(opened, lastRow, { signal, portions, fights }, show);
  } finally {
    fights.close();
  }
}

async function workOut(
  { fight: openFight, saveText, settings }: OpenedFight,
  lastRow: LastRow,
  { signal, portions, fights }: RowWork,
  show: (row: ShownRow | undefined) => void,
): Promise<void> {
  const save: FightSave | undefined = await readSave(saveText, portions);
  signal.throwIfAborted();

  if (save === undefined) {
    show({ ...createEmptyContent(openFight, false), owned: [] });
    return;
  }

  const askedFight: OpenFight = openFight.showsTeamOnly?.(save) === true ? showTeamOnly(openFight) : openFight;
  const asked: RowTask = { fight: askedFight, save: await describeFightSave(save, portions), settings };
  const known: WorkedOutRow | undefined = lastRow.find(asked);
  // The fight from the last time goes on where it stopped, because it can know more than the team.
  const task: RowTask = known?.task ?? asked;
  const { fight }: RowTask = task;

  // Ends the work when the popup was closed meanwhile. A pause of the portions looks at that only when it really waits.
  const showIfOpen: (content: RowContent | undefined) => void = (content: RowContent | undefined) => {
    signal.throwIfAborted();
    lastRow.remember(task, content);
    show(content && { ...content, owned: save.pokemon });
  };

  if (known !== undefined) {
    showIfOpen(known.content);

    if (isComplete(known.content, fight)) {
      return;
    }
  }

  let content: RowContent | undefined =
    known?.content ?? (await findTeam(task, save, { signal, portions, fights }, showIfOpen));

  if (content === undefined) {
    return;
  }

  const { team }: RowContent = content;

  if (content.estimate === undefined) {
    const estimate: TeamEstimate | undefined = await tryToWorkOut(
      () => fight.estimateTeam?.(save, team, portions, fights),
      "How well the recommended team does could not be worked out.",
      portions,
    );

    if (estimate !== undefined) {
      content = { ...content, estimate };
      showIfOpen(content);
    }
  }

  if (fight.findImprovements !== undefined && content.advice === undefined) {
    const advice: ImprovementAdvice | undefined = await tryToWorkOut(
      () => fight.findImprovements?.(save, team, portions, fights),
      "Whom to improve for this fight could not be worked out.",
      portions,
    );
    showIfOpen({ ...content, advice: advice ?? NO_ADVICE });
  }
}

function isComplete({ estimate, advice }: RowContent, { estimateTeam, findImprovements }: OpenFight): boolean {
  const estimated: boolean = estimate !== undefined || estimateTeam === undefined;

  return estimated && (advice !== undefined || findImprovements === undefined);
}

/** Shows the row while the team is searched for, and then with it. Nothing when there is nobody to send. */
async function findTeam(
  { fight, settings }: RowTask,
  save: FightSave,
  { portions, fights }: RowWork,
  show: (content: RowContent | undefined) => void,
): Promise<RowContent | undefined> {
  const showSearch: () => void = () => {
    show(createEmptyContent(fight, true));
  };
  const team: readonly OwnedPokemon[] = await fight.findTeam(save, portions, showSearch, settings, fights);
  const content: RowContent | undefined = team.length === 0 ? undefined : { ...createEmptyContent(fight, true), team };
  show(content);

  return content;
}

/** The team is worth showing without it, so a failure here takes nothing away. Only when nobody waits any more does all the work end. */
async function tryToWorkOut<Result>(
  workOut: () => Promise<Result> | undefined,
  failure: string,
  portions: Portions,
): Promise<Result | undefined> {
  try {
    return await workOut();
  } catch (error) {
    if (portions.aborted) {
      throw error;
    }

    logOnce(failure, error);

    return undefined;
  }
}
