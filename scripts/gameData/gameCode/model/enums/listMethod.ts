/** The calls with which the game builds some of its lists. */
export const ListMethod: {
  readonly Map: "map";
  readonly FlatMap: "flatMap";
  readonly Filter: "filter";
  readonly Some: "some";
} = {
  Map: "map",
  FlatMap: "flatMap",
  Filter: "filter",
  Some: "some",
} as const;

export type ListMethod = (typeof ListMethod)[keyof typeof ListMethod];
