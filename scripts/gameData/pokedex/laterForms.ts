import type { PokedexEntry } from "./model/interfaces/pokedexEntry.ts";

/** The game's code for a Pokémon that gets one more later stage when the game starts, which is a form of its usual one. */
const LATER_FORM: RegExp = /\.EVOLUTIONS\[(\d+)\]=\[\.\.\.[$\w]+\.EVOLUTIONS\[\1\]\|\|\[\],\{to:(\d+),/g;

/** Adds those stages to the Pokémon that evolve into them. */
export function addLaterForms(pokedex: readonly PokedexEntry[], gameSourceCode: string): PokedexEntry[] {
  const laterForms: Map<number, number> = new Map(
    [...gameSourceCode.matchAll(LATER_FORM)].map(([, from, to]: RegExpExecArray) => [Number(from), Number(to)]),
  );

  if (laterForms.size === 0) {
    throw new Error("The game no longer adds later stages when it starts. Look where they are now.");
  }

  return pokedex.map((entry: PokedexEntry) => {
    const laterForm: number | undefined = laterForms.get(entry.id);

    return laterForm === undefined ? entry : { ...entry, laterStages: [...entry.laterStages, laterForm] };
  });
}
