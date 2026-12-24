/** A pessoa pediu ao sistema menos movimento: as animações vão direto ao fim. */
export function prefersReducedMotion() {
  return Boolean(globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches);
}
