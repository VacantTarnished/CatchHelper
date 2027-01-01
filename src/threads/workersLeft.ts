/** The workers have ended themselves, as they do when nobody asks them for long. That is nothing to warn of: the page only has to go on alone. */
export class WorkersLeft extends Error {
  constructor() {
    super("The workers had nothing to do for too long.");
  }
}
