import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { fakeBrowser } from "wxt/testing/fake-browser";
import { DEFAULT_SETTINGS } from "../../../src/settings/settings";
import { SettingsStore } from "../../../src/settings/settingsStore";

const store: SettingsStore = new SettingsStore();

beforeEach(() => {
  fakeBrowser.reset();
  vi.spyOn(console, "warn").mockImplementation(() => undefined);
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe("SettingsStore", () => {
  it("gives the defaults as long as nothing is stored", async () => {
    expect(await store.read()).toEqual(DEFAULT_SETTINGS);
  });

  it("keeps a choice and leaves the others alone", async () => {
    expect(await store.store({ highestLootLossPercent: 2 })).toBe(true);
    expect(await store.store({ fastestTeam: false })).toBe(true);

    expect(await store.read()).toEqual({ fastestTeam: false, highestLootLossPercent: 2 });
  });

  it("tells of every change until it is told to stop", async () => {
    const onChange: ReturnType<typeof vi.fn<() => void>> = vi.fn<() => void>();
    const stop: () => void = store.watch(onChange);
    await store.store({ fastestTeam: false });
    expect(onChange).toHaveBeenCalledOnce();

    stop();
    await store.store({ fastestTeam: true });
    expect(onChange).toHaveBeenCalledOnce();
  });

  it("says so when the browser doesn't store, and goes on with the defaults when it doesn't read", async () => {
    vi.spyOn(fakeBrowser.storage.local, "set").mockRejectedValue(new Error("full"));
    vi.spyOn(fakeBrowser.storage.local, "get").mockRejectedValue(new Error("gone"));

    expect(await store.store({ fastestTeam: false })).toBe(false);
    expect(await store.read()).toEqual(DEFAULT_SETTINGS);
  });
});
