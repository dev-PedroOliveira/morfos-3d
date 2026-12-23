/** Monta o nome acessível do palco 3D: camadas visíveis no atlas ou peça aberta no Laboratório. */
export function describeCanvas({ t, uiLanguage, layers = {}, sectionPiece = null }) {
  if (sectionPiece) {
    const title = sectionPiece.title?.[uiLanguage] ?? sectionPiece.title?.pt ?? '';
    return t.canvasLabelLab.replace('{piece}', title);
  }
  const visible = Object.keys(t.systems)
    .filter((system) => layers[system]?.visible)
    .map((system) => t.systems[system]);
  return visible.length > 0
    ? t.canvasLabelAtlas.replace('{layers}', visible.join(', '))
    : t.canvasLabelEmpty;
}
