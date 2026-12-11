/**
 * Returns a section of an iterable, from index `start` up to but not including `end`.
 * @param it Iterable
 * @param start Start index (default: 0)
 * @param end Exclusive end index (default: until completion)
 */
export function* slice<V>(
  it: Iterable<V>,
  start = 0,
  end: number = Number.POSITIVE_INFINITY
): Generator<V, void, unknown> {
  if (end < start) throw new Error(`Param 'end' should be more than 'start'`);
  if (start < 0) throw new Error(`Param 'start' should be at least 0`);
  let index = 0;
  for (const v of it) {
    if (index < start) {
      index++;
      continue;
    }
    // `end` is exclusive, consistent with the async version and Array.slice
    if (index >= end) {
      break;
    }
    yield v;
    index++;
  }
}