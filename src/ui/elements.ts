export function createElement(tag: string, className: string, text: string = ""): HTMLElement {
  const created: HTMLElement = document.createElement(tag);
  created.className = className;
  created.textContent = text;

  return created;
}
