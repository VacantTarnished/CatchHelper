/** The same with every optional field named, if only as undefined. So a field that is added later can't be forgotten where this is built. */
export type Complete<Shape> = { [Key in keyof Required<Shape>]: Shape[Key] };
