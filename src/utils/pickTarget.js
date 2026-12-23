/** A partir desta opacidade a peça é tratada como sólida e barra o clique. */
export const SOLID_PICK_OPACITY = 0.5;

/** Opacidade do material efetivamente atingido pelo raio (respeita multimaterial). */
export function getHitOpacity(hit) {
  const material = hit?.object?.material;
  const current = Array.isArray(material)
    ? material[hit.face?.materialIndex ?? 0] ?? material[0]
    : material;
  if (!current) return 1;
  return current.transparent ? (current.opacity ?? 1) : 1;
}

/**
 * Escolhe a estrutura de um clique entre todas as interseções (da mais próxima à mais distante).
 * A primeira peça sólida vence; sem nenhuma, vence a mais opaca e, no empate, a mais próxima.
 * Cada camada informa por `userData.resolvePick(hit)` o id clicável ou null.
 */
export function pickAnatomyTarget(intersections) {
  let best = null;
  for (const hit of intersections ?? []) {
    const id = hit.eventObject?.userData?.resolvePick?.(hit);
    if (!id) continue;
    const opacity = getHitOpacity(hit);
    if (opacity >= SOLID_PICK_OPACITY) return { id, opacity, hit };
    if (!best || opacity > best.opacity + 0.01) best = { id, opacity, hit };
  }
  return best;
}
