import type { ShownPicture } from "./model/interfaces/shownPicture";

/**
 * Such as `assets/pokemon/art/shiny/25.gif`. Moving and still pictures have different folders, before and behind that of the shiny ones, and
 * there can be something behind the ending.
 */
const PICTURE_ADDRESS: RegExp = /(?:^|\/)assets\/pokemon\/(?<folders>(?:[\w-]+\/)*)(?<id>\d+)\.\w+(?:\?|$)/;
const SHINY_FOLDER: string = "shiny";

/** Often the address is the only place where the game's page says whom it shows. Nothing for a picture of something else. */
export function readPictureAddress(address: string | null | undefined): ShownPicture | undefined {
  const { folders, id }: Partial<Record<string, string>> = PICTURE_ADDRESS.exec(address ?? "")?.groups ?? {};

  return folders === undefined || id === undefined
    ? undefined
    : { id: Number(id), shiny: folders.split("/").includes(SHINY_FOLDER) };
}
