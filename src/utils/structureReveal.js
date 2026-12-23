import { isOrganPartInSubsystem } from './organSubsystems.js';
import { isFasciaOrBursa } from './zAnatomyCatalog.js';

const FASCIA_SYSTEMS = new Set(['muscular', 'organs', 'nervous']);

/** O que precisa mudar na montagem da pessoa para a estrutura aparecer, e só isso. */
export function planReveal(structure, { layers, hiddenIds, showFascia, organSubsystem }) {
  const { id, system } = structure;
  return {
    layer: !layers[system]?.visible,
    hidden: hiddenIds.includes(id),
    fascia: !showFascia && FASCIA_SYSTEMS.has(system) && isFasciaOrBursa(id),
    organSubsystem:
      system === 'organs' &&
      organSubsystem !== 'all' &&
      !isOrganPartInSubsystem(id, organSubsystem),
  };
}

/** Liga ou desliga uma camada sem tocar nas outras. Nunca deixa o palco vazio. */
export function setLayerVisible(layers, system, visible) {
  if (Boolean(layers[system]?.visible) === visible) return layers;
  if (!visible && !Object.entries(layers).some(([id, state]) => id !== system && state.visible)) {
    return layers;
  }
  return { ...layers, [system]: { ...layers[system], visible } };
}

/** Peças que a pessoa ocultou, sem as que a predefinição de corte esconde por conta própria. */
export function getUserHiddenIds(hiddenIds, presetHiddenIds = []) {
  return hiddenIds.filter((id) => !presetHiddenIds.includes(id));
}
