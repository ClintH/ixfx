import { arrayTest, integerTest, numberInclusiveRangeTest, throwIfFailed } from "@ixfx/guards";

/**
 * Inserts `values` at position `index`, shuffling remaining
 * items further down and returning changed result.
 * 
 * Does not modify the input array.
 * 
 * ```js
 * const data = [ 1, 2, 3 ]
 * 
 * // Inserts 20,30,40 at index 1
 * Arrays.insertAt(data, 1, 20, 30, 40);
 * 
 * // Yields: 1, 20, 30, 40, 2, 3
 * 
 * // Index can equal the array length, which appends
 * Arrays.insertAt(data, 3, 20);
 * // Yields: 1, 2, 3, 20
 * ```
 * 
 * Throws if `index` is not an integer between 0 and `data.length` (inclusive).
 * @param data 
 * @param index 
 * @param values 
 * @returns 
 */
export const insertAt = <V>(
  data: readonly V[] | V[],
  index: number,
  ...values: V[]
): V[] => {
  throwIfFailed(
    arrayTest(data, `data`),
    integerTest(index, `positive`, `index`),
    // Index may equal data.length, meaning 'append'
    numberInclusiveRangeTest(index, 0, data.length, `index`)
  );

  return [ ...data.slice(0, index), ...values, ...data.slice(index) ];
};
