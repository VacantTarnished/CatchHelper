export function getOne(selector: string, inside: ParentNode = document): HTMLElement {
  return getOneOf(HTMLElement, selector, inside);
}

export function getOneOf<ElementKind extends HTMLElement>(
  kind: new () => ElementKind,
  selector: string,
  inside: ParentNode = document,
): ElementKind {
  const found: Element | null = inside.querySelector(selector);

  if (!(found instanceof kind)) {
    throw new Error(`The test page has no ${selector}.`);
  }

  return found;
}

/** An element from the text of it, as the game makes its own. */
export function createFromHtml(html: string): HTMLElement {
  const template: HTMLTemplateElement = document.createElement("template");
  template.innerHTML = html;

  return getOne("*", template.content);
}
