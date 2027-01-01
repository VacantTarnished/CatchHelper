import { mkdtemp, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { findMissingFiles, saveDataFiles } from "../../../scripts/gameData/dataFile/generatedFiles";

describe("the folder with the data files", () => {
  let parent: string;
  let folder: URL;

  beforeEach(async () => {
    parent = await mkdtemp(join(tmpdir(), "catchhelper-"));
    folder = pathToFileURL(`${join(parent, "generated")}/`);
    vi.spyOn(console, "error").mockReturnValue();
  });

  afterEach(async () => {
    vi.restoreAllMocks();
    await rm(parent, { recursive: true });
  });

  it("lacks both files in a new checkout", () => {
    expect(findMissingFiles(folder)).toEqual(["gameData.json", "names.json"]);
  });

  it("is made when the files are saved", async () => {
    await saveDataFiles({ numbersJson: "{}", namesJson: "[]" }, folder);

    expect(findMissingFiles(folder)).toEqual([]);
    expect(await readFile(new URL("names.json", folder), "utf8")).toBe("[]");
  });

  it("says which file is gone", async () => {
    await saveDataFiles({ numbersJson: "{}", namesJson: "[]" }, folder);
    await rm(new URL("names.json", folder));

    expect(findMissingFiles(folder)).toEqual(["names.json"]);
  });
});
