let monotonicSeq = 0;

/**
 * Generates a collision-free unique ID even when called multiple times
 * within the same millisecond or tight synchronous AI loops.
 */
export function createUniqueId(prefix = 'id'): string {
  monotonicSeq = (monotonicSeq + 1) % 1_000_000_000;
  return `${prefix}_${Date.now().toString(36)}_${monotonicSeq.toString(36)}`;
}
