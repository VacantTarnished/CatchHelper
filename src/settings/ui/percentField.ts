import { createElement } from "../../ui/elements";
import { PERCENT_SIGN } from "../../ui/texts";
import { parsePercentage } from "../percentage";

const FINISHING_KEY: string = "Enter";
const INVALID_ATTRIBUTE: string = "aria-invalid";

/**
 * A text field for a whole percentage from 0 to 100. What is typed counts once the player leaves the field or presses Enter. Whatever is no
 * such number is marked, and then gives way to the last one that counted.
 */
export class PercentField {
  readonly input: HTMLInputElement = document.createElement("input");
  /** The input with its percent sign, which nobody can change. */
  readonly element: HTMLElement = createElement("span", "field");

  constructor(
    /** What counts at the moment. */
    private percentage: number,
    private readonly onChange: (percentage: number) => void,
  ) {
    this.prepareInput();
    this.element.append(this.input, createElement("span", "sign", PERCENT_SIGN));
  }

  private prepareInput(): void {
    this.input.type = "text";
    this.input.inputMode = "numeric";
    this.input.autocomplete = "off";
    this.input.addEventListener("input", () => {
      this.input.setAttribute(INVALID_ATTRIBUTE, String(parsePercentage(this.input.value) === undefined));
    });
    this.input.addEventListener("blur", () => {
      this.finish();
    });
    this.input.addEventListener("keydown", ({ key, isComposing }: KeyboardEvent) => {
      // The key also ends a character that takes several keys to write.
      if (key === FINISHING_KEY && !isComposing) {
        this.finish();
      }
    });
    this.write();
  }

  /** What counts from now on. What the player is just typing stays. */
  show(percentage: number): void {
    const typing: boolean = this.input.value !== String(this.percentage);
    this.percentage = percentage;

    if (!typing) {
      this.write();
    }
  }

  /** Takes what stands in the field, when that is a new number. */
  finish(): void {
    const typed: number | undefined = parsePercentage(this.input.value);
    const changed: boolean = typed !== undefined && typed !== this.percentage;
    this.percentage = typed ?? this.percentage;
    this.write();

    if (changed) {
      this.onChange(this.percentage);
    }
  }

  private write(): void {
    this.input.value = String(this.percentage);
    this.input.setAttribute(INVALID_ATTRIBUTE, "false");
  }
}
