/** Where the game is. The extension runs there and nowhere else, and only a page from there may use the frame with the workers. */
export const GAME_ORIGIN: string = "https://pokecatch-online.app";

/** The same in the way in which a browser wants it for the pages of an extension. */
export const GAME_PAGES: string = `${GAME_ORIGIN}/*`;
