/** What came of one attack. */
export interface Hits {
  /** 0 when the target lost nothing. */
  count: number;
  /** Whether at least one of them was a critical one. */
  critical: boolean;
}
