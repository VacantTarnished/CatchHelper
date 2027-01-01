import type { Page } from "@playwright/test";

/**
 * Lets the page do what a script of the game could, to get at our hidden frame: it defines the name of the element with the frame before ours does, and
 * looks into every element that comes, also into a closed root.
 */
export async function searchForFrame(page: Page, nameOfHost: string): Promise<void> {
  await page.evaluate((name: string) => {
    const seen: ElementInternals[] = [];
    const { dataset }: HTMLElement = document.documentElement;
    dataset["foundFrames"] = "";

    try {
      customElements.define(
        name,
        class extends HTMLElement {
          constructor() {
            super();
            seen.push(this.attachInternals());
          }
        },
      );
    } catch {
      // The browser lets nobody define an element of its own, which is why ours is one.
    }

    new MutationObserver((changes: MutationRecord[]) => {
      const added: HTMLElement[] = changes
        .flatMap(({ addedNodes }: MutationRecord) => [...addedNodes])
        .filter((node: Node) => node instanceof HTMLElement);
      const roots: (ShadowRoot | null)[] = [
        ...added.map(({ shadowRoot }: HTMLElement) => shadowRoot),
        ...seen.map(({ shadowRoot }: ElementInternals) => shadowRoot),
      ];

      for (const frame of roots.flatMap((root: ShadowRoot | null) => [...(root?.querySelectorAll("iframe") ?? [])])) {
        dataset["foundFrames"] = frame.src;
      }
    }).observe(document, { childList: true, subtree: true });
  }, nameOfHost);
}

/** The address of the frame, when the page has found it. */
export async function getFoundFrames(page: Page): Promise<string[]> {
  const found: string | undefined = await page.evaluate(() => document.documentElement.dataset["foundFrames"]);

  return [found ?? "the page didn't search"].filter((address: string) => address !== "");
}
