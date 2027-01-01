/** The names in the game's code change with every build, so any name fits. A `$` can be in them too. */
const ANY_NAME: RegExp = /[$\w]+/;
/** Between two pieces of code stands the name of a placeholder. */
const PLACEHOLDER: RegExp = /@(\w+)/;

/**
 * The expression that finds a piece of the game's code, which is written as it stands there, with a placeholder such as `@level`
 * for each name. The same placeholder stands for the same name everywhere. What was found for it is the group of its name.
 * `parts` says for a placeholder what fits there, when it is something else than a name.
 */
export function toCodePattern(code: string, parts: Readonly<Record<string, RegExp>> = {}): RegExp {
  const known: Set<string> = new Set();
  const pieces: string[] = code.split(PLACEHOLDER).map((piece: string, index: number) => {
    // Splitting puts the names of the placeholders between the pieces of code, so they have the odd places.
    const isCode: boolean = index % 2 === 0;

    if (isCode) {
      return RegExp.escape(piece);
    }

    if (known.has(piece)) {
      return `\\k<${piece}>`;
    }

    known.add(piece);

    return `(?<${piece}>${(parts[piece] ?? ANY_NAME).source})`;
  });

  return new RegExp(pieces.join(""));
}
