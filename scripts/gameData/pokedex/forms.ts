import type { AnyNode } from "acorn";
import { toFields, toList, toListOfFields, toNumber, toText } from "../gameCode/checkedConversions.ts";
import { findAssignedValue, findFirstDeclaredValues, findOwnerNames, findProperty } from "../gameCode/codeSearch.ts";
import type { Fields } from "../gameCode/model/types/fields.ts";
import type { GameValue } from "../gameCode/model/types/gameValue.ts";
import type { Scope } from "../gameCode/model/types/scope.ts";
import { readAssignedValue, readValue } from "../gameCode/valueReader.ts";
import type { Language } from "../languages/model/interfaces/language.ts";
import { FormField } from "./model/enums/formField.ts";
import type { PokedexEntry } from "./model/interfaces/pokedexEntry.ts";
import type { TypedMove } from "./model/interfaces/typedMove.ts";
import type { LearnedMove } from "./model/types/learnedMove.ts";
import { getEntry, getLearnedMoves, getStats, getTypes } from "./pokedexValues.ts";

const FORM_MOVE_LEVEL: number = 50;
/** The mark of a mega whose name begins in another way, such as Primal Kyogre. */
const PRIMAL_TAG: string = "P";
/** The game has them for its other screens. None of them changes how the form fights. */
const FIELDS_WITHOUT_EFFECT: readonly string[] = [
  ...["slug", "drive", "egg", "season", "weather", "female", "kalos", "region", "height", "weight", "game"],
];
const KNOWN_FIELDS: ReadonlySet<string> = new Set([...Object.values(FormField), ...FIELDS_WITHOUT_EFFECT]);

/** The forms of the Pokémon, with megas among them. It also marks the Pokémon of which a team holds only one. */
export function readForms(game: AnyNode, pokedex: Fields[], byId: ReadonlyMap<number, PokedexEntry>): PokedexEntry[] {
  const [megaMoves, ownMoves, list]: AnyNode[] = findFirstDeclaredValues(findAssignedValue(game, "FORMS"));

  if (megaMoves === undefined || ownMoves === undefined || list === undefined) {
    throw new Error("The forms are not where they used to be in the game's code.");
  }

  const extraMegaMoves: Fields = toFields(readValue(megaMoves), "the extra moves of megas");
  const types: Fields = toFields(readAssignedValue(game, "TYPES"), "the types");
  const movesOfItsOwn: Fields = toFields(readValue(ownMoves), "the moves of forms that learn alone");
  const forms: Fields[] = toListOfFields(readValue(list, createFormScope(game, list, pokedex)), "the forms", "a form");

  for (const form of forms.filter((candidate: Fields) => candidate[FormField.Single] === true)) {
    getBase(form, byId).single = true;
  }

  return forms.map((form: Fields) => {
    checkFields(form);
    const id: number = toNumber(form[FormField.Id], "a form's id");
    const base: PokedexEntry = getBase(form, byId);
    const stats: GameValue = form[FormField.Stats];
    const ownList: GameValue = movesOfItsOwn[id];
    const learned: LearnedMove[] = ownList === undefined ? getMovesOfForm(form, base) : getLearnedMoves(ownList);

    return {
      ...base,
      id,
      baseId: base.id,
      getName: (language: Language) => getFormName(form, base.getName(language), types, language),
      types: getTypes(form[FormField.Types]),
      stats: stats === undefined ? base.stats : getStats(stats),
      learned: [...learned, ...getLearnedMoves(extraMegaMoves[id] ?? [])],
      learnsAlone: ownList !== undefined,
      laterStages: readLaterStages(form),
      mega: form[FormField.Mega] === true,
    };
  });
}

/** What the list of forms refers to. */
function createFormScope(game: AnyNode, list: AnyNode, pokedex: Fields[]): Scope {
  const kalos: AnyNode = findAssignedValue(game, "KALOS");
  const parts: Fields = {
    KALOS: { megas: readValue(findProperty(kalos, "megas")), forms: readValue(findProperty(kalos, "forms")) },
    POKEDEX: pokedex,
  };

  return new Map(
    Object.keys(parts).flatMap((part: string) => findOwnerNames(list, part).map((name: string) => [name, parts])),
  );
}

function getBase(form: Fields, byId: ReadonlyMap<number, PokedexEntry>): PokedexEntry {
  return getEntry(byId, toNumber(form[FormField.Base], "a form's base"));
}

/** A field that isn't known may be something that changes how the form fights. */
function checkFields(form: Fields): void {
  const newField: string | undefined = Object.keys(form).find((field: string) => !KNOWN_FIELDS.has(field));

  if (newField !== undefined) {
    const id: number = toNumber(form[FormField.Id], "a form's id");
    throw new Error(`The form ${id} has a new field "${newField}". Check what the game does with it.`);
  }
}

function readLaterStages(form: Fields): number[] {
  const evolutions: GameValue = form[FormField.Evolutions] ?? [];

  return toListOfFields(evolutions, "the evolutions of a form", "an evolution").map(({ to }: Fields) =>
    toNumber(to, "the target of an evolution"),
  );
}

function getMovesOfForm(form: Fields, base: PokedexEntry): LearnedMove[] {
  const typedMove: TypedMove | undefined = getTypedMove(form);
  const learned: LearnedMove[] = base.learned.map(([level, move]: LearnedMove): LearnedMove => [
    level,
    move === typedMove?.move ? typedMove.typed : move,
  ]);

  return [
    ...learned,
    ...listExtraMoves(form).map((move: GameValue): LearnedMove => [
      FORM_MOVE_LEVEL,
      toText(move, "the move of a form"),
    ]),
  ];
}

/** A form can have one more move than its Pokémon, or a list of them. */
function listExtraMoves(form: Fields): GameValue[] {
  const move: GameValue = form[FormField.Move];
  const moves: GameValue = form[FormField.Moves];
  const listed: GameValue[] = moves === undefined ? [] : toList(moves, "the moves of a form");

  return move === undefined ? listed : [move, ...listed];
}

/** Arceus and Genesect have one move whose type follows the form. It is written `<move>:<type>` from here on. */
function getTypedMove(form: Fields): TypedMove | undefined {
  const plate: GameValue = form[FormField.Plate];
  const techno: GameValue = form[FormField.Techno];

  if (typeof plate === "string") {
    return { move: "judgment", typed: `judgment:${plate}` };
  }

  if (typeof techno === "string") {
    return { move: "techno-blast", typed: `techno-blast:${techno}` };
  }

  return undefined;
}

function getFormName(form: Fields, baseName: string, types: Fields, language: Language): string {
  if (form[FormField.Mega] === true) {
    return getMegaName(toText(form[FormField.Tag], "the tag of a mega"), baseName, language);
  }

  const plate: GameValue = form[FormField.Plate];

  if (typeof plate === "string") {
    const { fr }: Fields = toFields(types[plate], `the type ${plate}`);

    return `${baseName} (${language.translateType(toText(fr, `the name of the type ${plate}`))})`;
  }

  const label: string = language.translate(toText(form[FormField.Form], "the name of a form"));

  return form[FormField.Full] === true ? label : `${baseName} (${label})`;
}

/** Where a Pokémon has two megas, the second letter of the tag tells them apart: "MX" and "MY". */
function getMegaName(tag: string, baseName: string, language: Language): string {
  if (tag === PRIMAL_TAG) {
    return language.translate("Primo-{name}").replace("{name}", baseName);
  }

  const letter: string = tag.charAt(1);

  if (letter !== "") {
    return language.translate("Méga-{name} {xy}").replace("{name}", baseName).replace("{xy}", letter);
  }

  return language.translate("Méga-{name}").replace("{name}", baseName);
}
