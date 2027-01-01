import type { ExtensionsApi } from "./extensionsApi.ts";

/** The part of `chrome` that only the browser's page for extensions has. */
export interface ChromeOfExtensionsPage {
  developerPrivate: ExtensionsApi;
}
