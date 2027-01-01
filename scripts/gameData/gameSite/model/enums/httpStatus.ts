/** The answers of a web server that this script knows. */
export const HttpStatus: {
  readonly Ok: 200;
} = {
  Ok: 200,
} as const;

export type HttpStatus = (typeof HttpStatus)[keyof typeof HttpStatus];
