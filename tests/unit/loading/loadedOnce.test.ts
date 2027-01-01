import type { Mock } from "vitest";
import { describe, expect, it, vi } from "vitest";
import { LoadedOnce } from "../../../src/loading/loadedOnce";

const FAILURE: Error = new Error("made up");

describe("LoadedOnce", () => {
  it("loads nothing before it is needed, and then only once for all", async () => {
    const load: Mock<() => Promise<string>> = vi.fn(() => Promise.resolve("loaded"));
    const loaded: LoadedOnce<string> = new LoadedOnce(load);
    expect(load).not.toHaveBeenCalled();

    expect(await Promise.all([loaded.get(), loaded.get()])).toEqual(["loaded", "loaded"]);
    expect(await loaded.get()).toBe("loaded");
    expect(load).toHaveBeenCalledOnce();
  });

  it("tells everyone who waits of a failure, and tries again the next time", async () => {
    const load: Mock<() => Promise<string>> = vi.fn(() => Promise.resolve("loaded"));
    load.mockRejectedValueOnce(FAILURE);
    const loaded: LoadedOnce<string> = new LoadedOnce(load);
    const waiting: PromiseSettledResult<string>[] = await Promise.allSettled([loaded.get(), loaded.get()]);

    expect(waiting.map(({ status }: PromiseSettledResult<string>) => status)).toEqual(["rejected", "rejected"]);
    expect(await loaded.get()).toBe("loaded");
    expect(load).toHaveBeenCalledTimes(2);
  });
});
