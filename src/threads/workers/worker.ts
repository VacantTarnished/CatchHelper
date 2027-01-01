import { fightFor } from "./fightFor";

// What every worker runs. The frame sends it the port to the game's page, and nothing else.

self.addEventListener(
  "message",
  ({ ports: [port] }: MessageEvent<unknown>) => {
    if (port !== undefined) {
      fightFor(port, () => {
        self.close();
      });
    }
  },
  { once: true },
);
