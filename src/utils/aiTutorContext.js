import {
  getAnatomyName,
  getLocalizedText,
  normalizeAnatomyLanguage,
  normalizeUiLanguage,
} from '../i18n/localeHelpers.js';

function cleanText(value) {
  return typeof value === 'string' ? value.replace(/\s+/g, ' ').trim() : '';
}

export function buildAiTutorContext(structure, uiLanguage = 'pt', extras = {}) {
  const proseLang = normalizeUiLanguage(uiLanguage);
  const anatomyLang = normalizeAnatomyLanguage(extras?.anatomyLanguage ?? uiLanguage);
  const {
    catalogById = null,
    landmarks = [],
    activeLandmarkId = null,
    activeSystems = [],
    selectedStructures = [],
    cutState = null,
    mode = 'atlas',
  } = extras;

  const selectedStructureNames = Array.isArray(selectedStructures)
    ? selectedStructures
        .map((item) =>
          typeof item === 'string' ? cleanText(item) : cleanText(getAnatomyName(item, anatomyLang)),
        )
        .filter(Boolean)
        .slice(0, 16)
    : [];

  const cutMode = cutState?.enabled
    ? {
        axis: cleanText(cutState.axis),
        inverted: Boolean(cutState.inverted),
        presetId: cleanText(cutState.presetId),
      }
    : null;

  const normalizedSystems = Array.isArray(activeSystems)
    ? activeSystems.map((s) => cleanText(s)).filter(Boolean).slice(0, 8)
    : [];

  if (!structure) {
    return {
      language: proseLang,
      uiLanguage: proseLang,
      anatomyLanguage: anatomyLang,
      mode: mode === 'lab' ? 'lab' : 'atlas',
      name: '',
      latinName: '',
      system: '',
      region: '',
      summary: '',
      functionText: '',
      connections: [],
      landmarks: [],
      activeLandmark: null,
      activeSystems: normalizedSystems,
      selectedStructures: selectedStructureNames,
      cutMode,
    };
  }

  const connections = Array.isArray(structure.connections)
    ? structure.connections
        .map((id) => {
          const item = catalogById?.[id];
          return item ? cleanText(getAnatomyName(item, anatomyLang)) : '';
        })
        .filter(Boolean)
        .slice(0, 12)
    : [];

  const safeLandmarks = Array.isArray(landmarks) ? landmarks : [];
  const landmarkNames = safeLandmarks
    .map((lm) => cleanText(getAnatomyName(lm, anatomyLang)))
    .filter(Boolean)
    .slice(0, 16);

  const focusedLandmarkObj = activeLandmarkId
    ? safeLandmarks.find((lm) => lm.id === activeLandmarkId) ?? null
    : null;
  const activeLandmark = focusedLandmarkObj
    ? {
        name: cleanText(getAnatomyName(focusedLandmarkObj, anatomyLang)),
        latinName: cleanText(focusedLandmarkObj.names?.la),
        description: cleanText(getLocalizedText(focusedLandmarkObj.description, proseLang)),
      }
    : null;

  return {
    language: proseLang,
    uiLanguage: proseLang,
    anatomyLanguage: anatomyLang,
    mode: mode === 'lab' ? 'lab' : 'atlas',
    name: cleanText(getAnatomyName(structure, anatomyLang)),
    latinName: cleanText(structure.names?.la),
    system: cleanText(structure.system),
    region: cleanText(structure.region),
    // 'group': descrição e função falam do grupo, e o tutor não pode atribuí-las à peça
    summaryScope: structure.summaryScope === 'group' ? 'group' : '',
    summary: cleanText(getLocalizedText(structure.summary, proseLang)),
    functionText: cleanText(getLocalizedText(structure.functionText, proseLang)),
    proximalInsertion: cleanText(getLocalizedText(structure.proximalInsertion, proseLang)),
    distalInsertion: cleanText(getLocalizedText(structure.distalInsertion, proseLang)),
    innervation: cleanText(getLocalizedText(structure.innervation, proseLang)),
    bloodSupply: cleanText(
      getLocalizedText(structure.bloodSupply ?? structure.vascularization, proseLang),
    ),
    actions: cleanText(getLocalizedText(structure.actions, proseLang)),
    relations: cleanText(getLocalizedText(structure.relations, proseLang)),
    clinical: cleanText(getLocalizedText(structure.clinical, proseLang)),
    connections,
    landmarks: landmarkNames,
    activeLandmark,
    activeSystems: normalizedSystems,
    selectedStructures: selectedStructureNames,
    cutMode,
  };
}
