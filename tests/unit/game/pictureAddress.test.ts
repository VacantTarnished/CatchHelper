import { describe, expect, it } from "vitest";
import { readPictureAddress } from "../../../src/game/screens/pictureAddress";

describe("readPictureAddress", () => {
  it.each([
    ["assets/pokemon/art/25.gif", { id: 25, shiny: false }],
    ["assets/pokemon/25.png?v=3", { id: 25, shiny: false }],
    ["assets/pokemon/art/shiny/102.gif", { id: 102, shiny: true }],
    ["assets/pokemon/art/shiny/still/25.png", { id: 25, shiny: true }],
    ["assets/pokemon/art/still/shiny/25.png", { id: 25, shiny: true }],
    ["https://pokecatch-online.app/assets/pokemon/art/64601.gif", { id: 64601, shiny: false }],
  ])("reads whom %s shows", (address: string, picture: object) => {
    expect(readPictureAddress(address)).toEqual(picture);
  });

  it.each(["", null, undefined, "assets/items/taste-bitter.png", "assets/pokemon/art/egg.png", "assets/pokemon/25"])(
    "gives nothing for %s",
    (address: string | null | undefined) => {
      expect(readPictureAddress(address)).toBeUndefined();
    },
  );
});
