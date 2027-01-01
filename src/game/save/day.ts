// The game's day starts at midnight in Paris, wherever the player is.
const PARIS_DATE: Intl.DateTimeFormat = new Intl.DateTimeFormat("en", {
  calendar: "gregory",
  numberingSystem: "latn",
  timeZone: "Europe/Paris",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});

/** The day as the save has it, such as 2026-12-27. Two of them can be compared as texts. */
export function getGameDay(time: Date): string {
  const parts: Intl.DateTimeFormatPart[] = PARIS_DATE.formatToParts(time);
  const [year, month, day]: (string | undefined)[] = ["year", "month", "day"].map(
    (name: string) => parts.find(({ type }: Intl.DateTimeFormatPart) => type === name)?.value,
  );

  return `${year}-${month}-${day}`;
}
