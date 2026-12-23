/**
 * Camadas anatômicas montadas no palco. Cada GlbScene se registra aqui para que o contorno
 * de destaque, o toque e o teste de oclusão leiam as mesmas peças sem varrer a cena.
 * Formato: system → { group, meshesByPartId, isActive() }
 */
const layers = new Map();
/** Peças destacadas no momento: mesh → tom do contorno ('selected' | 'target' | 'correct' | 'wrong') */
const outlined = new Map();

export function registerAnatomyLayer(system, layer) {
  layers.set(system, layer);
  return () => {
    if (layers.get(system) === layer) layers.delete(system);
  };
}

export function getAnatomyLayers() {
  return layers;
}

export function getOutlinedMeshes() {
  return outlined;
}
