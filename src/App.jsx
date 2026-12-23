import { useCallback, useEffect, useMemo, useReducer, useRef, useState } from 'react';
import { AnatomyCanvas } from './components/three/AnatomyCanvas';
import { CameraBar } from './components/ui/CameraBar';
import { CutPlanePanel } from './components/ui/CutPlanePanel';
import { ErrorBoundary } from './components/ui/ErrorBoundary';
import { lazyPanel } from './components/ui/lazyPanel';
import { MobileBottomDock } from './components/ui/MobileBottomDock';
import { StudyDock } from './components/ui/StudyDock';
import { StructureDetailsPanel } from './components/ui/StructureDetailsPanel';
import { StageNotice } from './components/ui/StageNotice';
import { StudyActions } from './components/ui/StudyActions';
import { TopBar } from './components/ui/TopBar';

import { findPlacedLandmark, getLandmarksForStructure } from './data/boneLandmarks';
import {
  getLabSpecimenById,
  LAB_SPECIMENS,
  labPinToCatalogEntry,
  labSpecimenToCatalogEntry,
} from './data/labSpecimens';
import { SYSTEM_GLB_PATHS, useAvailableGlbSystems } from './hooks/useAvailableGlbSystems';
import { useStructureIndex } from './hooks/useStructureIndex';
import { getAnatomyName } from './i18n/localeHelpers';
import { useLocale } from './i18n/useLocale';
import {
  getCachedAtlasDetail,
  loadAtlasDetail,
  loadLabGuide,
  mergeAtlasDetail,
} from './services/anatomyDataLoader';
import {
  getDetachedSelectionCamera,
  getExplodedStructureCamera,
  getExplodeFramingCamera,
  getLabPinCamera,
  getLandmarkCamera,
  getPresetCamera,
  getQuizHintCamera,
  getStructureCamera,
  getOrganSubsystemCamera,
  isOrgansOnlyView,
  scaleCameraForExplode,
  isPosteriorStructure,
} from './utils/camera';
import {
  computeShiftedCutBounds,
  getCutPresetById,
  getDefaultCutPosition,
  INITIAL_CUT_STATE,
} from './utils/cutPlane';
import {
  computeCombinedBounds,
  computeDetachWorldOffset,
  computeMultiSystemOffsets,
  DEFAULT_EXPLODE_INTENSITY,
} from './utils/explode';
import { isFasciaOrBursa } from './utils/zAnatomyCatalog';
import {
  buildQuizChoices,
  canIdentify,
  ensureDistinctChoices,
  filterQuizCandidates,
  hideQuizNames,
  isSameQuizAnswer,
  NO_INSETS,
  shuffleItems,
} from './utils/quizLogic';
import {
  applyCalibrationOverrides,
  canCaptureCalibration,
  isLabCalibrationEnabled,
  resolveCalibrationNumber,
  toCanonicalPinCoords,
} from './utils/labCalibration';
import { isOrganPartInSubsystem } from './utils/organSubsystems';
import { getSelectionAnnouncement } from './utils/selectionAnnouncement';
import { getUserHiddenIds, planReveal, setLayerVisible } from './utils/structureReveal';

const AiTutorPanel = lazyPanel(() => import('./components/ui/AiTutorPanel'), 'AiTutorPanel', { nameKey: 'aiTutorButton' });
const InfoModal = lazyPanel(() => import('./components/ui/InfoModal'), 'InfoModal', { nameKey: 'infoModalTitle' });
const LabCatalog = lazyPanel(() => import('./components/ui/LabCatalog'), 'LabCatalog', { nameKey: 'modeLab' });
const LabCalibrationBar = lazyPanel(() => import('./components/ui/LabCalibrationBar'), 'LabCalibrationBar', { nameKey: 'modeLab' });
const LabViewer = lazyPanel(() => import('./components/ui/LabViewer'), 'LabViewer', {
  nameKey: 'modeLab',
  closeProp: 'onBackToCatalog',
});
const QuizPanel = lazyPanel(() => import('./components/ui/QuizPanel'), 'QuizPanel', { nameKey: 'quizButton' });

const INITIAL_SELECTION = { ids: [], activeId: null };
const EMPTY_CATALOG = {};
const UNDO_NOTICE_MS = 10000;

function selectionReducer(state, action) {
  if (typeof action === 'string') {
    return { ids: [action], activeId: action };
  }
  if (action === null || action === undefined) {
    return INITIAL_SELECTION;
  }
  if (action.type === 'restore') {
    return action.selection;
  }
  if (action.type === 'toggle') {
    const id = action.id;
    const exists = state.ids.includes(id);
    const nextIds = exists ? state.ids.filter((item) => item !== id) : [...state.ids, id];
    const nextActive = !exists
      ? id
      : state.activeId !== id
        ? state.activeId
        : (nextIds[nextIds.length - 1] ?? null);
    return { ids: nextIds, activeId: nextActive };
  }
  if (action.type === 'focus') {
    return { ...state, activeId: action.id };
  }
  if (action.type === 'remove') {
    const nextIds = state.ids.filter((item) => item !== action.id);
    const nextActive =
      state.activeId !== action.id ? state.activeId : (nextIds[nextIds.length - 1] ?? null);
    return { ids: nextIds, activeId: nextActive };
  }
  return state;
}

function isolatedReducer(prev, action) {
  if (typeof action === 'function') {
    const currentSingle = prev.length === 1 ? prev[0] : null;
    const resolved = action(currentSingle);
    if (Array.isArray(resolved)) return resolved;
    return resolved ? [resolved] : [];
  }
  if (Array.isArray(action)) return action;
  if (action && typeof action === 'object' && action.type === 'toggleBatch') {
    const targets = action.ids;
    const allAlreadyIsolated =
      prev.length === targets.length && targets.every((id) => prev.includes(id));
    return allAlreadyIsolated ? [] : [...targets];
  }
  if (action && typeof action === 'object' && action.type === 'replaceIfActive') {
    return prev.length > 0 ? [action.id] : prev;
  }
  return action ? [action] : [];
}

const SECTION_PRESETS = {
  bones: {
    skeletal: { visible: true, opacity: 1 },
    muscular: { visible: false, opacity: 1 },
    vascular: { visible: false, opacity: 1 },
    nervous: { visible: false, opacity: 1 },
    organs: { visible: false, opacity: 1 },
  },
  muscles: {
    skeletal: { visible: false, opacity: 1 },
    muscular: { visible: true, opacity: 1 },
    vascular: { visible: false, opacity: 1 },
    nervous: { visible: false, opacity: 1 },
    organs: { visible: false, opacity: 1 },
  },
  vessels: {
    skeletal: { visible: false, opacity: 1 },
    muscular: { visible: false, opacity: 1 },
    vascular: { visible: true, opacity: 1 },
    nervous: { visible: false, opacity: 1 },
    organs: { visible: false, opacity: 1 },
  },
  nervous: {
    skeletal: { visible: false, opacity: 1 },
    muscular: { visible: false, opacity: 1 },
    vascular: { visible: false, opacity: 1 },
    nervous: { visible: true, opacity: 1 },
    organs: { visible: false, opacity: 1 },
  },
  organs: {
    skeletal: { visible: false, opacity: 1 },
    muscular: { visible: false, opacity: 1 },
    vascular: { visible: false, opacity: 1 },
    nervous: { visible: false, opacity: 1 },
    organs: { visible: true, opacity: 1 },
  },
};

const SECTION_REQUIRED_SYSTEM = {
  bones: 'skeletal',
  muscles: 'muscular',
  vessels: 'vascular',
  nervous: 'nervous',
  organs: 'organs',
};

const SYSTEM_SECTION = {
  skeletal: 'bones',
  muscular: 'muscles',
  vascular: 'vessels',
  nervous: 'nervous',
  organs: 'organs',
};

const QUIZ_SYSTEMS = ['skeletal', 'muscular', 'vascular', 'nervous', 'organs'];
const INTERNAL_SYSTEMS = new Set(['vascular', 'nervous', 'organs']);
const QUIZ_REGIONS = ['head', 'trunk', 'upper_limb', 'lower_limb'];

export function App() {
  const {
    uiLanguage,
    anatomyLanguage,
    showLatinSubtitle,
    setUiLanguage,
    setAnatomyLanguage,
    toggleLatinSubtitle,
    t,
  } = useLocale();
  const [activeSection, setActiveSection] = useState('bones');
  const [layers, setLayers] = useState(SECTION_PRESETS.bones);
  const [activeOrganSubsystem, setActiveOrganSubsystem] = useState('all');
  const [activatedSystems, setActivatedSystems] = useState({
    skeletal: true,
    muscular: false,
    vascular: false,
    nervous: false,
    organs: false,
  });
  const [selectionState, setSelectedId] = useReducer(selectionReducer, INITIAL_SELECTION);
  const selectedIds = selectionState.ids;
  const selectedId = selectionState.activeId;
  const [multiSelectMode, setMultiSelectMode] = useState(false);
  const [activeLandmarkId, setActiveLandmarkId] = useState(null);
  const [showLandmarks, setShowLandmarks] = useState(true);
  const [isolatedIds, setIsolatedId] = useReducer(isolatedReducer, []);
  const [infoOpen, setInfoOpen] = useState(false);
  const [studyDockOpen, setStudyDockOpen] = useState(false);
  const [tutorOpen, setTutorOpen] = useState(false);
  const [tutorMounted, setTutorMounted] = useState(false);
  if (tutorOpen && !tutorMounted) {
    setTutorMounted(true);
  }
  const [selectionMeta, setSelectionMeta] = useState({ source: 'user', seq: 0 });

  const markSelectionSource = useCallback((source) => {
    setSelectionMeta((prev) => ({ source, seq: prev.seq + 1 }));
  }, []);

  const openStructureDock = useCallback(() => {
    setStudyDockOpen(true);
    if (window.innerWidth < 1536) {
      setTutorOpen(false);
    }
  }, []);
  const [showFascia, setShowFascia] = useState(false);
  const [glbCatalogMap, setGlbCatalogMap] = useState({});
  const [noticeText, setNoticeText] = useState(null);
  // Aviso de mudança na montagem do palco, com volta: { text, undo }
  const [undoNotice, setUndoNotice] = useState(null);
  // Peça escolhida pela busca: o que estiver na frente dela fica quase transparente
  const [revealedId, setRevealedId] = useState(null);
  const [quizStatus, setQuizStatus] = useState('idle');
  const [quizMinimized, setQuizMinimized] = useState(false);
  const [quizInsets, setQuizInsets] = useState(NO_INSETS);
  const [quizBrowseId, setQuizBrowseId] = useState(null);
  const [quizConfig, setQuizConfig] = useState({
    system: 'skeletal',
    region: null,
    questionCount: 10,
    mode: 'identify',
  });
  const [quizQueue, setQuizQueue] = useState([]);
  const [quizIndex, setQuizIndex] = useState(0);
  const [quizScore, setQuizScore] = useState(0);
  const [quizFeedback, setQuizFeedback] = useState(null);
  const [quizHintStep, setQuizHintStep] = useState(0);
  const [quizQuestionPoints, setQuizQuestionPoints] = useState(100);
  const [quizAnswered, setQuizAnswered] = useState(false);
  const [quizWrongId, setQuizWrongId] = useState(null);
  const [quizChoices, setQuizChoices] = useState([]);
  const [quizReview, setQuizReview] = useState([]);
  const [quizCorrectCount, setQuizCorrectCount] = useState(0);
  const [quizHasProgress, setQuizHasProgress] = useState(false);
  const [quizHighlightId, setQuizHighlightId] = useState(null);
  const [quizHighlightTone, setQuizHighlightTone] = useState(null);
  const [hiddenIds, setHiddenIds] = useState([]);
  const [explodeMode, setExplodeMode] = useState('none');
  const [explodeIntensity, setExplodeIntensity] = useState(DEFAULT_EXPLODE_INTENSITY);
  // Quanto o corpo está aberto agora; 0 quando as peças estão no lugar
  const activeExplodeIntensity = explodeMode === 'all' ? explodeIntensity : 0;
  const [detachedOffsetsById, setDetachedOffsetsById] = useState({});
  const [cutState, setCutState] = useState(INITIAL_CUT_STATE);
  const [cutPanelOpen, setCutPanelOpen] = useState(false);
  const [layersPanelOpen, setLayersPanelOpen] = useState(false);
  const urlParams = useMemo(() => new URLSearchParams(window.location.search), []);
  const gridParam = urlParams.get('grid');
  const verifyParam = urlParams.get('verify');
  // Calibrador de pins do Laboratório: somente em dev + `?calibrate=1`
  const labCalibrateMode = useMemo(
    () => isLabCalibrationEnabled(import.meta.env.DEV, window.location.search),
    [],
  );
  const [labCalibrationCaptures, setLabCalibrationCaptures] = useState({});
  const [labCalibrationWarning, setLabCalibrationWarning] = useState(null);
  const dismissLabCalibrationWarning = useCallback(() => setLabCalibrationWarning(null), []);
  const [appMode, setAppMode] = useState(() => (gridParam || verifyParam ? 'lab' : 'whole_body'));
  const [activeLabSpecimenId, setActiveLabSpecimenId] = useState(
    () => gridParam || verifyParam || null,
  );
  const [labGuide, setLabGuide] = useState(null);
  const [labActiveGroupId, setLabActiveGroupId] = useState(null);
  const [labPinVisibilityMode, setLabPinVisibilityMode] = useState('group');
  const [atlasDetailState, setAtlasDetailState] = useState({
    id: null,
    detail: null,
    loading: false,
  });
  const [quizTargetDetail, setQuizTargetDetail] = useState({ id: null, detail: null });
  const sectionGridMode = Boolean(gridParam && activeLabSpecimenId === gridParam);
  const cleanCaptureMode = Boolean(
    (gridParam && activeLabSpecimenId === gridParam) ||
      (verifyParam && activeLabSpecimenId === verifyParam),
  );

  const cameraSeq = useRef(0);
  const [cameraCommand, setCameraCommand] = useState(null);
  const muscularAutoDimmedRef = useRef(false);
  const skeletalAutoDimmedRef = useRef(false);
  const autoEnabledMuscularRef = useRef(false);
  const skeletalGhostRestoreRef = useRef(null);

  const availableGlbs = useAvailableGlbSystems();
  const structureIndex = useStructureIndex(availableGlbs);
  // Estrutura aguardando o modelo carregar para a câmera focar
  const pendingFocusRef = useRef(null);
  const anyGlbLoaded = Object.values(availableGlbs).some(Boolean);

  useEffect(() => {
    if (!noticeText) return;
    const timer = setTimeout(() => setNoticeText(null), 4500);
    return () => clearTimeout(timer);
  }, [noticeText]);

  useEffect(() => {
    if (!undoNotice) return;
    const timer = setTimeout(() => setUndoNotice(null), UNDO_NOTICE_MS);
    return () => clearTimeout(timer);
  }, [undoNotice]);

  const handleCatalogDiscovered = useCallback((system, structures) => {
    setGlbCatalogMap((prev) => ({ ...prev, [system]: structures }));
  }, []);

  const { allCatalog, allCatalogById } = useMemo(() => {
    // Sistemas já carregados têm posição; os demais vêm do índice leve
    const merged = QUIZ_SYSTEMS.flatMap(
      (system) => glbCatalogMap[system] ?? structureIndex[system] ?? [],
    );
    return {
      allCatalog: merged,
      allCatalogById: Object.fromEntries(merged.map((item) => [item.id, item])),
    };
  }, [glbCatalogMap, structureIndex]);

  const visibleSystems = useMemo(
    () => QUIZ_SYSTEMS.filter((system) => layers[system]?.visible),
    [layers],
  );
  const visibleSystemsCount = visibleSystems.length;
  const organsOnlyView = isOrgansOnlyView(visibleSystems);
  const layerExplodeOffsets = useMemo(
    () =>
      explodeMode === 'layers'
        ? computeMultiSystemOffsets(visibleSystems, explodeIntensity)
        : null,
    [explodeIntensity, explodeMode, visibleSystems],
  );

  // Deslocamento atual da peça no palco (separada ou em vista explodida)
  const getStageOffset = useCallback(
    (structure) => {
      const detachedOffset = detachedOffsetsById[structure.id];
      if (explodeMode === 'layers') {
        const baseLayerX = layerExplodeOffsets?.[structure.system] ?? 0;
        return detachedOffset
          ? [baseLayerX + detachedOffset[0], detachedOffset[1], detachedOffset[2]]
          : [baseLayerX, 0, 0];
      }
      if (detachedOffset) return detachedOffset;
      if (explodeMode === 'all') {
        return (structure.explodeOffset ?? [0, 0, 0]).map((value) => value * explodeIntensity);
      }
      return [0, 0, 0];
    },
    [detachedOffsetsById, explodeIntensity, explodeMode, layerExplodeOffsets],
  );

  const currentSystem =
    (activeSection ? SECTION_REQUIRED_SYSTEM[activeSection] : null) ??
    (selectedId ? allCatalogById[selectedId]?.system : null) ??
    visibleSystems[0] ??
    null;
  const activeCatalog = useMemo(() => {
    if (visibleSystems.length > 0) {
      return visibleSystems.flatMap((system) => glbCatalogMap[system] ?? []);
    }
    return currentSystem ? (glbCatalogMap[currentSystem] ?? []) : [];
  }, [currentSystem, glbCatalogMap, visibleSystems]);
  const catalogById = useMemo(
    () => Object.fromEntries(activeCatalog.map((item) => [item.id, item])),
    [activeCatalog],
  );
  const activeLabSpecimen = useMemo(
    () => (appMode === 'lab' ? getLabSpecimenById(activeLabSpecimenId) : null),
    [activeLabSpecimenId, appMode],
  );
  const activeLabGuide =
    activeLabSpecimen && labGuide?.specimenId === activeLabSpecimen.id ? labGuide : null;
  const effectiveLabActiveGroupId =
    activeLabGuide?.groups?.some((g) => g.id === labActiveGroupId)
      ? labActiveGroupId
      : (activeLabGuide?.groups?.[0]?.id ?? null);
  const activeLabGuideItems = useMemo(() => {
    if (activeLabGuide) {
      return activeLabGuide.groups.flatMap((g) => g.items ?? []);
    }
    return activeLabSpecimen?.pins ?? [];
  }, [activeLabGuide, activeLabSpecimen]);
  const activeLabCalibration = activeLabSpecimen
    ? labCalibrationCaptures[activeLabSpecimen.id]
    : null;
  const sectionPreviewGuideItems = useMemo(
    () =>
      labCalibrateMode
        ? applyCalibrationOverrides(activeLabGuideItems, activeLabCalibration)
        : activeLabGuideItems,
    [activeLabCalibration, activeLabGuideItems, labCalibrateMode],
  );
  const handleLabCalibrateCapture = useCallback(
    (structureId, localPoint, modifiers) => {
      if (!labCalibrateMode || !activeLabSpecimen) return;
      const canonicalItem = activeLabGuideItems.find((item) => item.id === structureId);
      if (!canonicalItem) return;
      // Proteção: pins já validados só podem ser recapturados com Shift + Alt + Clique
      if (!canCaptureCalibration(canonicalItem, modifiers)) {
        setLabCalibrationWarning('Pin validado — use Shift + Alt + Clique para recapturar.');
        return;
      }
      setLabCalibrationWarning(null);
      const specimenId = activeLabSpecimen.id;
      setLabCalibrationCaptures((prev) => {
        const current = prev[specimenId] ?? {};
        const number = resolveCalibrationNumber(activeLabGuideItems, current, structureId);
        return {
          ...prev,
          [specimenId]: {
            ...current,
            [structureId]: { number, ...toCanonicalPinCoords(localPoint) },
          },
        };
      });
    },
    [activeLabGuideItems, activeLabSpecimen, labCalibrateMode],
  );
  const handleLabCalibrateUndo = useCallback(
    (structureId) => {
      if (!activeLabSpecimen || !structureId) return;
      const specimenId = activeLabSpecimen.id;
      setLabCalibrationCaptures((prev) => {
        if (!prev[specimenId]?.[structureId]) return prev;
        const rest = { ...prev[specimenId] };
        delete rest[structureId];
        return { ...prev, [specimenId]: rest };
      });
    },
    [activeLabSpecimen],
  );

  // Carrega sob demanda o roteiro prático (public/data/lab/<specimenId>.json) ao abrir a peça
  useEffect(() => {
    if (!activeLabSpecimen) return undefined;
    let cancelled = false;
    loadLabGuide(activeLabSpecimen.id, activeLabSpecimen).then((loaded) => {
      if (cancelled) return;
      setLabGuide(loaded);
      // Um pin aberto pela busca já escolheu o grupo dele
      setLabActiveGroupId((prev) =>
        loaded?.groups?.some((group) => group.id === prev) ? prev : (loaded?.groups?.[0]?.id ?? null),
      );
    });
    return () => {
      cancelled = true;
    };
  }, [activeLabSpecimen]);

  const selectedLabPinStructure = useMemo(() => {
    if (!activeLabSpecimen || !selectedId) return null;
    const pin = activeLabGuideItems.find((p) => p.id === selectedId);
    return pin ? labPinToCatalogEntry(activeLabSpecimen, pin) : null;
  }, [activeLabGuideItems, activeLabSpecimen, selectedId]);

  const baseSelectedStructure =
    selectedLabPinStructure ??
    (activeLabSpecimen ? null : selectedId ? (catalogById[selectedId] ?? null) : null);

  const cachedSelectedDetail =
    !activeLabSpecimen && baseSelectedStructure?.id
      ? getCachedAtlasDetail(baseSelectedStructure.id)
      : undefined;

  // Carrega sob demanda os detalhes anatômicos enriquecidos do Corpo Inteiro
  useEffect(() => {
    if (activeLabSpecimen || !baseSelectedStructure?.id || cachedSelectedDetail !== undefined) {
      return undefined;
    }
    const targetId = baseSelectedStructure.id;
    let cancelled = false;
    loadAtlasDetail(targetId, baseSelectedStructure).then((detail) => {
      if (cancelled) return;
      setAtlasDetailState({ id: targetId, detail, loading: false });
    });
    return () => {
      cancelled = true;
    };
  }, [activeLabSpecimen, baseSelectedStructure, cachedSelectedDetail]);

  const activeAtlasDetail =
    !activeLabSpecimen && baseSelectedStructure?.id
      ? cachedSelectedDetail !== undefined
        ? cachedSelectedDetail
        : atlasDetailState.id === baseSelectedStructure.id
          ? atlasDetailState.detail
          : null
      : null;
  const atlasDetailLoading =
    !activeLabSpecimen &&
    Boolean(baseSelectedStructure?.id) &&
    cachedSelectedDetail === undefined &&
    atlasDetailState.id !== baseSelectedStructure.id;

  const selectedStructure = useMemo(
    () =>
      activeAtlasDetail
        ? mergeAtlasDetail(baseSelectedStructure, activeAtlasDetail)
        : baseSelectedStructure,
    [activeAtlasDetail, baseSelectedStructure],
  );
  const selectedStructures = useMemo(() => {
    if (activeLabSpecimen) return [];
    return selectedIds.map((id) => catalogById[id]).filter(Boolean);
  }, [activeLabSpecimen, catalogById, selectedIds]);
  const bodyBounds = useMemo(() => {
    const skeletal = glbCatalogMap.skeletal;
    if (skeletal && skeletal.length > 0) {
      return computeCombinedBounds(skeletal);
    }
    return computeCombinedBounds(activeCatalog);
  }, [activeCatalog, glbCatalogMap.skeletal]);
  const activeTargetIds = useMemo(() => {
    if (selectedIds.length > 0) return selectedIds;
    return selectedId ? [selectedId] : [];
  }, [selectedId, selectedIds]);
  const detachedIds = useMemo(
    () => Object.keys(detachedOffsetsById),
    [detachedOffsetsById],
  );
  const detachedCount = detachedIds.length;
  const isSelectionDetached =
    activeTargetIds.length > 0 && activeTargetIds.every((id) => Boolean(detachedOffsetsById[id]));
  const isSelectionIsolated =
    isolatedIds.length > 0 &&
    activeTargetIds.length > 0 &&
    activeTargetIds.every((id) => isolatedIds.includes(id));
  const cutFocusIds = useMemo(() => {
    if (cutState.presetId) return [];
    if (selectedIds.length >= 2) return selectedIds;
    if (detachedIds.length > 0) return detachedIds;
    if (isolatedIds.length > 0) return isolatedIds;
    return [];
  }, [cutState.presetId, detachedIds, isolatedIds, selectedIds]);
  const clipSelectedOnly = cutFocusIds.length > 0;
  const cutTargetStructures = useMemo(() => {
    if (cutFocusIds.length > 0) {
      return cutFocusIds.map((id) => catalogById[id]).filter(Boolean);
    }
    return selectedStructure ? [selectedStructure] : [];
  }, [catalogById, cutFocusIds, selectedStructure]);
  // No quiz, o painel de corte não pode escrever nem listar nomes: seria a resposta
  const cutPanelTargets = useMemo(
    () =>
      quizStatus === 'active'
        ? hideQuizNames(cutTargetStructures, t.quizIdentifyPill)
        : cutTargetStructures,
    [cutTargetStructures, quizStatus, t.quizIdentifyPill],
  );
  const activeCutLayerOffsets = explodeMode === 'layers' ? layerExplodeOffsets : null;
  // Na vista explodida, o corte mira onde as peças estão agora
  const cutOffsetsById = useMemo(
    () =>
      explodeMode === 'all'
        ? Object.fromEntries(cutTargetStructures.map((item) => [item.id, getStageOffset(item)]))
        : detachedOffsetsById,
    [cutTargetStructures, detachedOffsetsById, explodeMode, getStageOffset],
  );
  const cutFocusBounds = useMemo(() => {
    if (!clipSelectedOnly || cutTargetStructures.length === 0) return null;
    return (
      computeShiftedCutBounds(
        cutTargetStructures,
        cutOffsetsById,
        activeCutLayerOffsets,
      )?.bounds ?? null
    );
  }, [activeCutLayerOffsets, clipSelectedOnly, cutOffsetsById, cutTargetStructures]);
  const tutorStructure = useMemo(() => {
    if (selectedStructure) return selectedStructure;
    if (activeLabSpecimen) {
      return labSpecimenToCatalogEntry(activeLabSpecimen, activeLabGuideItems);
    }
    return null;
  }, [activeLabGuideItems, activeLabSpecimen, selectedStructure]);
  const tutorBlockedByQuiz = quizStatus === 'active';
  const tutorBlocked = tutorBlockedByQuiz;
  const tutorBlockedReason = tutorBlockedByQuiz ? t.aiTutorBlockedQuiz : '';
  const queuedTarget = quizQueue[quizIndex] ?? null;
  const baseQuizTarget = queuedTarget ? (catalogById[queuedTarget.id] ?? queuedTarget) : null;
  const cachedQuizDetail =
    baseQuizTarget?.id && quizStatus === 'active'
      ? getCachedAtlasDetail(baseQuizTarget.id)
      : undefined;
  useEffect(() => {
    if (!baseQuizTarget?.id || quizStatus !== 'active' || cachedQuizDetail !== undefined) {
      return undefined;
    }
    const targetId = baseQuizTarget.id;
    let cancelled = false;
    loadAtlasDetail(targetId, baseQuizTarget).then((detail) => {
      if (cancelled) return;
      setQuizTargetDetail({ id: targetId, detail });
    });
    return () => {
      cancelled = true;
    };
  }, [baseQuizTarget, cachedQuizDetail, quizStatus]);
  const quizTarget = useMemo(() => {
    if (!baseQuizTarget) return null;
    const detail =
      cachedQuizDetail !== undefined
        ? cachedQuizDetail
        : quizTargetDetail.id === baseQuizTarget.id
          ? quizTargetDetail.detail
          : null;
    return detail ? mergeAtlasDetail(baseQuizTarget, detail) : baseQuizTarget;
  }, [baseQuizTarget, cachedQuizDetail, quizTargetDetail]);
  const quizWrongStructure = quizWrongId ? (catalogById[quizWrongId] ?? null) : null;
  const quizReviewItems = useMemo(
    () =>
      quizReview
        .map((item) => ({ ...item, structure: catalogById[item.id] }))
        .filter((item) => item.structure),
    [catalogById, quizReview],
  );
  // Inclui peças de camadas desligadas; as que o próprio corte esconde ficam de fora
  const hiddenStructures = useMemo(
    () =>
      getUserHiddenIds(hiddenIds, getCutPresetById(cutState.presetId)?.hiddenIds)
        .map((id) => allCatalogById[id])
        .filter(Boolean),
    [allCatalogById, cutState.presetId, hiddenIds],
  );
  const quizAvailableCounts = useMemo(() => {
    const counts = Object.fromEntries(QUIZ_SYSTEMS.map((system) => [system, 0]));
    for (const item of allCatalog) {
      if (showFascia || !isFasciaOrBursa(item.id)) {
        counts[item.system] += 1;
      }
    }
    return counts;
  }, [allCatalog, showFascia]);
  const quizRegionCounts = useMemo(() => {
    const counts = Object.fromEntries(QUIZ_REGIONS.map((region) => [region, 0]));
    for (const item of allCatalog) {
      if (
        item.system === quizConfig.system &&
        counts[item.region] !== undefined &&
        (showFascia || !isFasciaOrBursa(item.id))
      ) {
        counts[item.region] += 1;
      }
    }
    return counts;
  }, [allCatalog, quizConfig.system, showFascia]);
  const quizCandidates = useMemo(
    () =>
      filterQuizCandidates(allCatalog, {
        system: quizConfig.system,
        region: quizConfig.region,
        showFascia,
      }),
    [allCatalog, quizConfig.region, quizConfig.system, showFascia],
  );
  // As mesmas peças que o clique alcança no Localizar
  const quizPickerStructures = useMemo(() => {
    if (quizStatus !== 'active' || quizConfig.mode !== 'find') return [];
    const hidden = new Set(hiddenIds);
    return activeCatalog.filter(
      (item) =>
        !hidden.has(item.id) &&
        (showFascia || !isFasciaOrBursa(item.id)) &&
        (item.system !== 'organs' || isOrganPartInSubsystem(item.id, activeOrganSubsystem)),
    );
  }, [activeCatalog, activeOrganSubsystem, hiddenIds, quizConfig.mode, quizStatus, showFascia]);
  const quizVisibleChoices = useMemo(
    () =>
      ensureDistinctChoices(quizChoices, queuedTarget, quizCandidates, anatomyLanguage, uiLanguage),
    [anatomyLanguage, queuedTarget, quizCandidates, quizChoices, uiLanguage],
  );
  const activeLandmarks = useMemo(
    () => getLandmarksForStructure(selectedStructure),
    [selectedStructure],
  );
  const tutorContextExtras = useMemo(
    () => ({
      catalogById: allCatalogById,
      landmarks: activeLandmarks,
      activeLandmarkId,
      activeSystems: visibleSystems,
      selectedStructures,
      cutState,
      mode: appMode === 'lab' ? 'lab' : 'atlas',
    }),
    [
      activeLandmarkId,
      activeLandmarks,
      allCatalogById,
      appMode,
      cutState,
      selectedStructures,
      visibleSystems,
    ],
  );

  const getStagedCamera = useCallback(
    (structure) =>
      getExplodedStructureCamera(structure, 'selected', 1, 0, getStageOffset(structure)),
    [getStageOffset],
  );

  // Sem `getCamera`, mira na posição atual da peça; quem passa a sua cuida do deslocamento
  const focusCamera = useCallback((structure, getCamera = null) => {
    if (!structure.focusTarget) {
      pendingFocusRef.current = { id: structure.id, getCamera };
      return;
    }
    pendingFocusRef.current = null;
    cameraSeq.current += 1;
    const cam = getCamera ? getCamera(structure) : getStagedCamera(structure);
    setCameraCommand({ id: cameraSeq.current, ...cam });
  }, [getStagedCamera]);

  useEffect(() => {
    const pending = pendingFocusRef.current;
    if (!pending) return;
    // Descarta o foco se o usuário já passou para outra estrutura
    if (pending.id !== selectedId && pending.id !== quizTarget?.id) return;
    const structure = catalogById[pending.id];
    if (structure) focusCamera(structure, pending.getCamera);
  }, [catalogById, focusCamera, quizTarget?.id, selectedId]);

  const handleIsolateSystem = useCallback(
    (systemId) => {
      const sectionId = SYSTEM_SECTION[systemId];
      if (!sectionId) return;

      if (anyGlbLoaded && !availableGlbs[systemId]) {
        const fileName = SYSTEM_GLB_PATHS[systemId].split('/').pop();
        setNoticeText(t.missingSectionHint(fileName));
        return;
      }

      const nextLayers = SECTION_PRESETS[sectionId];
      const wasExploded = explodeMode !== 'none';
      const wasOrgansOnly = organsOnlyView;

      muscularAutoDimmedRef.current = false;
      skeletalAutoDimmedRef.current = false;
      autoEnabledMuscularRef.current = false;
      skeletalGhostRestoreRef.current = null;
      setActiveSection(sectionId);
      setLayers(nextLayers);
      // Mantém sistemas já carregados montados para permitir crossfade suave de opacidade
      setActivatedSystems((prev) =>
        !prev[systemId] ? { ...prev, [systemId]: true } : prev,
      );
      setSelectedId(null);
      setActiveLandmarkId(null);
      setIsolatedId(null);
      setHiddenIds([]);
      setUndoNotice(null);
      setExplodeMode('none');
      setDetachedOffsetsById({});
      setCutState(INITIAL_CUT_STATE);
      setCutPanelOpen(false);
      setActiveLabSpecimenId(null);
      setNoticeText(null);

      // Enquadramento suave ao entrar em Órgãos ou retornar ao corpo inteiro
      if (systemId === 'organs') {
        const cam = getPresetCamera('front', { organsOnly: true });
        cameraSeq.current += 1;
        setCameraCommand({ id: cameraSeq.current, ...cam });
      } else if (wasOrgansOnly || wasExploded) {
        const cam = getPresetCamera('front', { organsOnly: false });
        cameraSeq.current += 1;
        setCameraCommand({ id: cameraSeq.current, ...cam });
      }
    },
    [anyGlbLoaded, availableGlbs, explodeMode, organsOnlyView, t],
  );

  // Mostra a estrutura somando ao que a pessoa montou; o que mudar é avisado e pode ser desfeito
  const focusOnStructure = useCallback(
    (structure, landmark = null) => {
      const { id, system } = structure;
      if (appMode === 'lab') {
        setAppMode('whole_body');
        setActiveLabSpecimenId(null);
        setTutorOpen(false);
      }
      const plan = planReveal(structure, {
        layers,
        hiddenIds,
        showFascia,
        organSubsystem: activeOrganSubsystem,
      });

      setActivatedSystems((prev) => (prev[system] ? prev : { ...prev, [system]: true }));
      if (plan.fascia) setShowFascia(true);
      if (plan.organSubsystem) setActiveOrganSubsystem('all');
      if (plan.hidden) setHiddenIds((prev) => prev.filter((hiddenId) => hiddenId !== id));
      if (plan.layer) {
        setLayers((prev) => setLayerVisible(prev, system, true));
        setActiveSection(visibleSystems.length === 0 ? SYSTEM_SECTION[system] : null);
      }

      const name = getAnatomyName(structure, anatomyLanguage);
      const layerName = t.viewSections[SYSTEM_SECTION[system]];
      const changes = [
        plan.layer && t.revealLayerOn(layerName),
        plan.hidden && t.revealUnhidden(name),
        plan.fascia && t.revealFasciaOn,
        plan.organSubsystem && t.revealAllOrgans,
      ].filter(Boolean);
      setNoticeText(null);
      setUndoNotice(
        changes.length === 0
          ? null
          : {
              text: changes.join(' '),
              undo: () => {
                if (plan.layer) {
                  setLayers((prev) => setLayerVisible(prev, system, false));
                  setActiveSection(activeSection);
                }
                if (plan.hidden) {
                  setHiddenIds((prev) => (prev.includes(id) ? prev : [...prev, id]));
                }
                if (plan.fascia) setShowFascia(false);
                if (plan.organSubsystem) setActiveOrganSubsystem(activeOrganSubsystem);
                setSelectedId({ type: 'remove', id });
                setActiveLandmarkId(null);
              },
            },
      );

      setSelectedId(id);
      setRevealedId(id);
      markSelectionSource('user');
      openStructureDock();
      setIsolatedId((prev) => (prev ? id : null));
      setActiveLandmarkId(landmark?.id ?? null);
      if (landmark) {
        setShowLandmarks(true);
        focusCamera(structure, (item) => {
          const placed = findPlacedLandmark(item, landmark.id);
          return placed
            ? getLandmarkCamera(placed, getStageOffset(item))
            : getStagedCamera(item);
        });
      } else {
        focusCamera(structure);
      }
    },
    [
      activeOrganSubsystem,
      activeSection,
      anatomyLanguage,
      appMode,
      focusCamera,
      getStageOffset,
      getStagedCamera,
      hiddenIds,
      layers,
      markSelectionSource,
      openStructureDock,
      showFascia,
      t,
      visibleSystems.length,
    ],
  );

  const handleSelectOrganSubsystem = useCallback(
    (subsystemId) => {
      const nextSubsystem = subsystemId === activeOrganSubsystem ? 'all' : subsystemId;
      setActiveOrganSubsystem(nextSubsystem);

      if (
        nextSubsystem !== 'all' &&
        selectedStructure?.system === 'organs' &&
        !isOrganPartInSubsystem(selectedStructure.id, nextSubsystem)
      ) {
        setSelectedId(null);
        setActiveLandmarkId(null);
        setIsolatedId([]);
      }

      if (nextSubsystem !== 'all') {
        if (!layers.skeletal?.visible && !skeletalGhostRestoreRef.current) {
          skeletalGhostRestoreRef.current = {
            prevVisible: false,
            prevOpacity: layers.skeletal?.opacity ?? 1,
          };
          setActivatedSystems((prev) => (prev.skeletal ? prev : { ...prev, skeletal: true }));
          setLayers((prev) => ({
            ...prev,
            skeletal: { ...prev.skeletal, visible: true, opacity: 0.14 },
          }));
        }
      } else if (skeletalGhostRestoreRef.current) {
        const { prevVisible, prevOpacity } = skeletalGhostRestoreRef.current;
        skeletalGhostRestoreRef.current = null;
        setLayers((prev) => ({
          ...prev,
          skeletal: { ...prev.skeletal, visible: prevVisible, opacity: prevOpacity },
        }));
      }

      const cam = scaleCameraForExplode(
        getOrganSubsystemCamera(nextSubsystem),
        activeExplodeIntensity,
        { showsFeet: false },
      );
      cameraSeq.current += 1;
      setCameraCommand({ id: cameraSeq.current, ...cam });
    },
    [
      activeExplodeIntensity,
      activeOrganSubsystem,
      layers.skeletal?.opacity,
      layers.skeletal?.visible,
      selectedStructure,
    ],
  );

  const handleQuizCorrect = useCallback((id) => {
    if (!quizTarget || quizAnswered) return;
    const hadWrongAttempt = quizReview.some((item) => item.id === quizTarget.id);
    setQuizFeedback('correct');
    setQuizAnswered(true);
    setQuizWrongId(null);
    setQuizScore((prev) => prev + quizQuestionPoints);
    if (!hadWrongAttempt) {
      setQuizCorrectCount((prev) => prev + 1);
    }
    setQuizHasProgress(true);
    setQuizHighlightId(id);
    setQuizHighlightTone('correct');
  }, [quizAnswered, quizQuestionPoints, quizReview, quizTarget]);

  const handleQuizWrong = useCallback(
    (id) => {
      if (!quizTarget || quizAnswered || !id) return;
      setQuizFeedback('wrong');
      setQuizWrongId(id);
      setQuizHasProgress(true);
      setQuizQuestionPoints((prev) => Math.max(20, prev - 30));
      setQuizReview((prev) =>
        prev.some((item) => item.id === quizTarget.id)
          ? prev
          : [...prev, { id: quizTarget.id, status: 'wrong' }],
      );
      setQuizHighlightId(id);
      setQuizHighlightTone('wrong');
    },
    [quizAnswered, quizTarget],
  );

  const handleCanvasSelect = useCallback(
    (id, options = {}) => {
      if (quizStatus === 'config') return;

      if (quizStatus === 'active') {
        if (quizConfig.mode !== 'find' || quizAnswered || !id) return;
        if (isSameQuizAnswer(catalogById[id] ?? { id }, quizTarget, anatomyLanguage, uiLanguage)) {
          handleQuizCorrect(id);
        } else {
          handleQuizWrong(id);
        }
        return;
      }

      if (!id) {
        setSelectedId(null);
        setActiveLandmarkId(null);
        setIsolatedId([]);
        return;
      }

      const isMulti = Boolean(multiSelectMode || options?.multi);
      if (isMulti) {
        setSelectedId({ type: 'toggle', id });
      } else {
        setSelectedId(id);
        setIsolatedId({ type: 'replaceIfActive', id });
      }

      markSelectionSource('user');
      openStructureDock();
      setActiveLandmarkId(null);
    },
    [
      anatomyLanguage,
      catalogById,
      handleQuizCorrect,
      handleQuizWrong,
      markSelectionSource,
      multiSelectMode,
      openStructureDock,
      quizAnswered,
      quizConfig.mode,
      quizStatus,
      quizTarget,
      uiLanguage,
    ],
  );

  const handleQuizBrowse = useCallback(
    (id) => {
      setQuizBrowseId(id);
      if (id && catalogById[id]) focusCamera(catalogById[id], getQuizHintCamera);
    },
    [catalogById, focusCamera],
  );

  const handleFocusSelectedStructure = useCallback(
    (id) => {
      if (!id) return;
      setSelectedId({ type: 'focus', id });
      setActiveLandmarkId(null);
      markSelectionSource('user');
    },
    [markSelectionSource],
  );

  const handleRemoveSelectedStructure = useCallback((id) => {
    setSelectedId({ type: 'remove', id });
    setActiveLandmarkId(null);
  }, []);

  const handleQuizChoice = useCallback(
    (id) => {
      if (quizConfig.mode !== 'identify' || quizAnswered) return;
      if (id === quizTarget?.id) {
        handleQuizCorrect(id);
      } else {
        handleQuizWrong(id);
      }
    },
    [handleQuizCorrect, handleQuizWrong, quizAnswered, quizConfig.mode, quizTarget],
  );

  useEffect(() => {
    if (quizFeedback !== 'wrong' || !quizWrongId) return;
    const timer = setTimeout(() => {
      const targetId = quizConfig.mode === 'identify' ? quizTarget?.id ?? null : null;
      setQuizHighlightId(targetId);
      setQuizHighlightTone(targetId ? 'target' : null);
    }, 850);
    return () => clearTimeout(timer);
  }, [quizConfig.mode, quizFeedback, quizTarget, quizWrongId]);

  const handleSelectLandmark = useCallback(
    (landmark) => {
      setShowLandmarks(true);
      setActiveLandmarkId((prev) => (prev === landmark.id ? null : landmark.id));
      const offset = selectedStructure ? getStageOffset(selectedStructure) : [0, 0, 0];
      const cam = getLandmarkCamera(landmark, offset);
      cameraSeq.current += 1;
      setCameraCommand({ id: cameraSeq.current, ...cam });
    },
    [getStageOffset, selectedStructure],
  );

  // IA → 3D: foca acidente anatômico (seleciona a estrutura dona se necessário) sem apagar a conversa
  const handleTutorFocusLandmark = useCallback(
    (landmark, ownerStructure = null) => {
      if (!landmark?.id) return;
      const targetOwner = ownerStructure
        ? (catalogById[ownerStructure.id] ?? ownerStructure)
        : selectedStructure;

      if (targetOwner && targetOwner.id !== selectedId) {
        const systemId = targetOwner.system;
        setActivatedSystems((prev) => (prev[systemId] ? prev : { ...prev, [systemId]: true }));
        setLayers((prev) => {
          const nextLayers = {
            ...prev,
            [systemId]: { ...prev[systemId], visible: true },
          };
          if (systemId === 'skeletal') {
            if (skeletalAutoDimmedRef.current) {
              nextLayers.skeletal = { ...nextLayers.skeletal, opacity: 1 };
              skeletalAutoDimmedRef.current = false;
            }
            if (nextLayers.muscular?.visible) {
              if (autoEnabledMuscularRef.current) {
                nextLayers.muscular = { ...nextLayers.muscular, visible: false, opacity: 1 };
                autoEnabledMuscularRef.current = false;
                muscularAutoDimmedRef.current = false;
              } else if (nextLayers.muscular.opacity > 0.25) {
                nextLayers.muscular = { ...nextLayers.muscular, opacity: 0.15 };
                muscularAutoDimmedRef.current = true;
              }
            }
          }
          const visibleNow = QUIZ_SYSTEMS.filter((s) => nextLayers[s]?.visible);
          setActiveSection(visibleNow.length === 1 ? SYSTEM_SECTION[visibleNow[0]] : null);
          return nextLayers;
        });
        setHiddenIds((prev) =>
          prev.includes(targetOwner.id) ? prev.filter((id) => id !== targetOwner.id) : prev,
        );
        setIsolatedId((prev) => (prev && prev !== targetOwner.id ? null : prev));
        setSelectedId(targetOwner.id);
        markSelectionSource('tutor');
      } else if (targetOwner?.system === 'skeletal') {
        // Mesmo no osso já selecionado, garante que Músculos não bloqueie o acidente ósseo
        setLayers((prev) => {
          if (!prev.muscular?.visible) return prev;
          if (autoEnabledMuscularRef.current) {
            const nextLayers = {
              ...prev,
              muscular: { ...prev.muscular, visible: false, opacity: 1 },
            };
            autoEnabledMuscularRef.current = false;
            muscularAutoDimmedRef.current = false;
            const visibleNow = QUIZ_SYSTEMS.filter((s) => nextLayers[s]?.visible);
            setActiveSection(visibleNow.length === 1 ? SYSTEM_SECTION[visibleNow[0]] : null);
            return nextLayers;
          }
          if (prev.muscular.opacity > 0.25) {
            muscularAutoDimmedRef.current = true;
            return {
              ...prev,
              muscular: { ...prev.muscular, opacity: 0.15 },
            };
          }
          return prev;
        });
      }

      setShowLandmarks(true);
      setActiveLandmarkId(landmark.id);
      let offset = [0, 0, 0];
      if (targetOwner) {
        const detachedOffset = detachedOffsetsById[targetOwner.id];
        if (explodeMode === 'layers') {
          const baseLayerX = layerExplodeOffsets?.[targetOwner.system] ?? 0;
          offset = detachedOffset
            ? [baseLayerX + detachedOffset[0], detachedOffset[1], detachedOffset[2]]
            : [baseLayerX, 0, 0];
        } else if (detachedOffset) {
          offset = detachedOffset;
        } else if (explodeMode === 'all') {
          const [ox, oy, oz] = targetOwner.explodeOffset ?? [0, 0, 0];
          offset = [ox * explodeIntensity, oy * explodeIntensity, oz * explodeIntensity];
        }
      }
      const cam = getLandmarkCamera(landmark, offset);
      cameraSeq.current += 1;
      setCameraCommand({ id: cameraSeq.current, ...cam });
    },
    [
      catalogById,
      detachedOffsetsById,
      explodeIntensity,
      explodeMode,
      layerExplodeOffsets,
      markSelectionSource,
      selectedId,
      selectedStructure,
    ],
  );

  // IA → 3D: combina camada se oculta, restaura de hiddenIds, seleciona e foca no 3D
  const handleTutorFocusStructure = useCallback(
    (structure) => {
      if (!structure?.id) return;
      const systemId = structure.system;
      if (anyGlbLoaded && !availableGlbs[systemId]) {
        const fileName = SYSTEM_GLB_PATHS[systemId]?.split('/').pop() ?? `${systemId}.glb`;
        setNoticeText(t.missingSectionHint(fileName));
        return;
      }

      setActivatedSystems((prev) => (prev[systemId] ? prev : { ...prev, [systemId]: true }));

      if (
        (systemId === 'muscular' || systemId === 'organs' || systemId === 'nervous') &&
        isFasciaOrBursa(structure.id)
      ) {
        setShowFascia(true);
      }
      if (
        systemId === 'organs' &&
        activeOrganSubsystem !== 'all' &&
        !isOrganPartInSubsystem(structure.id, activeOrganSubsystem)
      ) {
        setActiveOrganSubsystem('all');
      }

      setLayers((prev) => {
        const nextLayers = { ...prev };
        let changed = false;

        if (!prev[systemId]?.visible) {
          if (systemId === 'muscular') {
            autoEnabledMuscularRef.current = true;
          }
          nextLayers[systemId] = { ...prev[systemId], visible: true };
          changed = true;
        }

        if (systemId === 'muscular') {
          // Destaca o músculo alvo em 100% (highlight) e deixa demais músculos em 18% (raio-x)
          if (nextLayers.muscular.opacity > 0.22) {
            nextLayers.muscular = { ...nextLayers.muscular, visible: true, opacity: 0.18 };
            muscularAutoDimmedRef.current = true;
            changed = true;
          }
        } else if (systemId === 'skeletal') {
          if (skeletalAutoDimmedRef.current && nextLayers.skeletal.opacity < 0.99) {
            nextLayers.skeletal = { ...nextLayers.skeletal, opacity: 1 };
            skeletalAutoDimmedRef.current = false;
            changed = true;
          }
          // Ao focar um osso, evita que Músculos cubram o osso ou entrem na frente da câmera
          if (nextLayers.muscular?.visible) {
            if (autoEnabledMuscularRef.current) {
              nextLayers.muscular = { ...nextLayers.muscular, visible: false, opacity: 1 };
              autoEnabledMuscularRef.current = false;
              muscularAutoDimmedRef.current = false;
              changed = true;
            } else if (nextLayers.muscular.opacity > 0.25) {
              nextLayers.muscular = { ...nextLayers.muscular, opacity: 0.15 };
              muscularAutoDimmedRef.current = true;
              changed = true;
            }
          }
        } else if (INTERNAL_SYSTEMS.has(systemId)) {
          // Raio-x automático em Ossos e Músculos ao focar vasos, nervos ou órgãos internos
          if (nextLayers.skeletal?.visible && nextLayers.skeletal.opacity > 0.25) {
            nextLayers.skeletal = { ...nextLayers.skeletal, opacity: 0.2 };
            skeletalAutoDimmedRef.current = true;
            changed = true;
          }
          if (nextLayers.muscular?.visible && nextLayers.muscular.opacity > 0.25) {
            nextLayers.muscular = { ...nextLayers.muscular, opacity: 0.15 };
            muscularAutoDimmedRef.current = true;
            changed = true;
          }
        }

        if (!changed) return prev;
        const visibleNow = QUIZ_SYSTEMS.filter((s) => nextLayers[s]?.visible);
        setActiveSection(visibleNow.length === 1 ? SYSTEM_SECTION[visibleNow[0]] : null);
        return nextLayers;
      });

      setHiddenIds((prev) => (prev.includes(structure.id) ? prev.filter((id) => id !== structure.id) : prev));
      setIsolatedId((prev) => (prev && prev !== structure.id ? null : prev));
      setActiveLandmarkId(null);
      setSelectedId(structure.id);
      markSelectionSource('tutor');
      setNoticeText(null);

      const resolved = catalogById[structure.id] ?? structure;
      focusCamera(resolved);
    },
    [
      activeOrganSubsystem,
      anyGlbLoaded,
      availableGlbs,
      catalogById,
      focusCamera,
      markSelectionSource,
      t,
    ],
  );

  // IA → 3D: foca pin do Laboratório
  const handleTutorFocusLabPin = useCallback(
    (pin) => {
      if (!pin?.id || !activeLabSpecimen) return;
      setSelectedId(pin.id);
      if (pin.groupId) setLabActiveGroupId(pin.groupId);
      markSelectionSource('tutor');
      setActiveLandmarkId(null);

      const cam = getLabPinCamera(pin);
      if (cam) {
        cameraSeq.current += 1;
        setCameraCommand({ id: cameraSeq.current, ...cam });
      }
    },
    [activeLabSpecimen, markSelectionSource],
  );

  const handleCameraPreset = useCallback(
    (preset) => {
      if (activeLabSpecimen && preset === 'reset') {
        cameraSeq.current += 1;
        setCameraCommand({ id: cameraSeq.current, ...activeLabSpecimen.defaultCamera });
        setSelectedId(null);
        return;
      }
      const cam = scaleCameraForExplode(
        getPresetCamera(preset, { organsOnly: organsOnlyView }),
        activeExplodeIntensity,
        { showsFeet: !organsOnlyView },
      );
      cameraSeq.current += 1;
      setCameraCommand({ id: cameraSeq.current, ...cam });
      if (preset === 'reset') {
        setSelectedId(null);
        setActiveLandmarkId(null);
        setIsolatedId(null);
      }
    },
    [activeExplodeIntensity, activeLabSpecimen, organsOnlyView],
  );

  const handleToggleIsolate = useCallback(() => {
    if (activeTargetIds.length === 0) return;
    setIsolatedId({ type: 'toggleBatch', ids: activeTargetIds });
  }, [activeTargetIds]);

  const handleSetQuizSystem = useCallback(
    (system) => {
      const candidates = filterQuizCandidates(allCatalog, {
        system,
        region: quizConfig.region,
        showFascia,
      });
      setQuizConfig((prev) => ({
        ...prev,
        system,
        mode:
          prev.mode === 'identify' && !canIdentify(candidates, anatomyLanguage, uiLanguage)
            ? 'find'
            : prev.mode,
      }));
      setLayers((current) =>
        Object.fromEntries(
          Object.entries(current).map(([id, state]) => [
            id,
            { ...state, visible: id === system },
          ]),
        ),
      );
      setActivatedSystems((prev) => (prev[system] ? prev : { ...prev, [system]: true }));
      setActiveSection(SYSTEM_SECTION[system]);
      setSelectedId(null);
      setActiveLandmarkId(null);
      setIsolatedId(null);
      setHiddenIds([]);
      setUndoNotice(null);
      setExplodeMode('none');
      setDetachedOffsetsById({});
      setCutState(INITIAL_CUT_STATE);
      setCutPanelOpen(false);
      setActiveLabSpecimenId(null);
    },
    [allCatalog, anatomyLanguage, quizConfig.region, showFascia, uiLanguage],
  );

  const handleSetQuizRegion = useCallback(
    (region) => {
      const candidates = filterQuizCandidates(allCatalog, {
        system: quizConfig.system,
        region,
        showFascia,
      });
      setQuizConfig((prev) => ({
        ...prev,
        region,
        mode:
          prev.mode === 'identify' && !canIdentify(candidates, anatomyLanguage, uiLanguage)
            ? 'find'
            : prev.mode,
      }));
    },
    [allCatalog, anatomyLanguage, quizConfig.system, showFascia, uiLanguage],
  );

  const handleSetQuizQuestionCount = useCallback((questionCount) => {
    setQuizConfig((prev) => ({ ...prev, questionCount }));
  }, []);

  const handleSetQuizMode = useCallback((mode) => {
    setQuizConfig((prev) => ({ ...prev, mode }));
  }, []);

  const handleStartQuiz = useCallback(
    (config = quizConfig) => {
      const candidates = filterQuizCandidates(allCatalog, { ...config, showFascia });
      const queue = shuffleItems(candidates).slice(0, config.questionCount);
      if (
        queue.length === 0 ||
        (config.mode === 'identify' && !canIdentify(candidates, anatomyLanguage, uiLanguage))
      ) {
        return;
      }

      setQuizConfig(config);
      setQuizQueue(queue);
      setQuizIndex(0);
      setQuizScore(0);
      setQuizFeedback(null);
      setQuizHintStep(0);
      setQuizQuestionPoints(100);
      setQuizAnswered(false);
      setQuizWrongId(null);
      setQuizChoices(buildQuizChoices(queue[0], candidates, anatomyLanguage, uiLanguage));
      setQuizReview([]);
      setQuizCorrectCount(0);
      setQuizHasProgress(false);
      setQuizMinimized(false);
      setQuizHighlightId(config.mode === 'identify' ? queue[0].id : null);
      setQuizHighlightTone(config.mode === 'identify' ? 'target' : null);
      setIsolatedId(config.mode === 'identify' ? queue[0].id : null);
      setExplodeMode('none');
      setDetachedOffsetsById({});
      setCutState(INITIAL_CUT_STATE);
      setCutPanelOpen(false);
      setLayersPanelOpen(false);
      setActiveLabSpecimenId(null);
      // Toda peça sorteada precisa estar no palco: nada oculto, nem fora da camada ou do filtro
      setNoticeText(hiddenStructures.length > 0 ? t.quizHiddenRestored : null);
      setHiddenIds([]);
      setUndoNotice(null);
      setActivatedSystems((prev) => (prev[config.system] ? prev : { ...prev, [config.system]: true }));
      setLayers((prev) => setLayerVisible(prev, config.system, true));
      setActiveOrganSubsystem('all');
      setQuizStatus('active');
      setSelectedId(null);
      setActiveLandmarkId(null);
      if (config.mode === 'identify') {
        // A separação está sendo desfeita: mira na posição original
        focusCamera(queue[0], getStructureCamera);
      }
    },
    [
      allCatalog,
      anatomyLanguage,
      focusCamera,
      hiddenStructures.length,
      quizConfig,
      showFascia,
      t,
      uiLanguage,
    ],
  );

  const handleOpenQuizConfig = useCallback(() => {
    const visibleSystem =
      QUIZ_SYSTEMS.find((system) => layers[system]?.visible) ?? 'skeletal';
    const candidates = filterQuizCandidates(allCatalog, { system: visibleSystem, showFascia });
    setQuizConfig((prev) => ({
      ...prev,
      system: visibleSystem,
      region: null,
      mode:
        prev.mode === 'identify' && !canIdentify(candidates, anatomyLanguage, uiLanguage)
          ? 'find'
          : prev.mode,
    }));
    setQuizStatus('config');
    setQuizMinimized(false);
    setLayersPanelOpen(false);
  }, [allCatalog, anatomyLanguage, layers, showFascia, uiLanguage]);

  const handleOpenStudyDock = useCallback(() => {
    setStudyDockOpen((wasOpen) => {
      const next = !wasOpen;
      if (next && window.innerWidth < 1536) {
        setTutorOpen(false);
      }
      return next;
    });
  }, []);

  const handleToggleTutor = useCallback(() => {
    setTutorOpen((wasOpen) => {
      const next = !wasOpen;
      if (next) {
        setCutPanelOpen(false);
        if (quizStatus === 'config' || quizStatus === 'finished') {
          setQuizStatus('idle');
        } else if (quizStatus === 'active') {
          setQuizMinimized(true);
        }
        if (window.innerWidth < 1536) {
          setStudyDockOpen(false);
        }
      }
      return next;
    });
  }, [quizStatus]);

  const handleToggleQuiz = useCallback(() => {
    if (quizStatus === 'idle') {
      setTutorOpen(false);
      setCutPanelOpen(false);
      handleOpenQuizConfig();
      return;
    }
    if (quizStatus === 'config' || quizStatus === 'finished') {
      setQuizStatus('idle');
      return;
    }
    if (quizStatus === 'review') {
      setQuizStatus('finished');
      setSelectedId(null);
      setActiveLandmarkId(null);
      setIsolatedId(null);
      return;
    }
    setQuizMinimized((prev) => {
      const nextMinimized = !prev;
      if (!nextMinimized) {
        setTutorOpen(false);
        setCutPanelOpen(false);
      }
      return nextMinimized;
    });
  }, [handleOpenQuizConfig, quizStatus]);

  const handleCloseQuiz = useCallback(() => {
    setQuizStatus('idle');
    setQuizMinimized(false);
    setQuizQueue([]);
    setQuizIndex(0);
    setQuizScore(0);
    setQuizFeedback(null);
    setQuizHintStep(0);
    setQuizQuestionPoints(100);
    setQuizAnswered(false);
    setQuizWrongId(null);
    setQuizChoices([]);
    setQuizReview([]);
    setQuizCorrectCount(0);
    setQuizHasProgress(false);
    setQuizHighlightId(null);
    setQuizHighlightTone(null);
    setIsolatedId(null);
  }, []);

  const handleQuizHint = useCallback(
    (step) => {
      if (quizAnswered || step <= quizHintStep) return;
      if (step === 2 && quizHintStep < 1) return;

      setQuizHintStep(step);
      setQuizQuestionPoints((prev) =>
        Math.max(0, prev - (step === 1 ? 20 : 30)),
      );

      if (step === 2 && quizTarget) {
        focusCamera(quizTarget, getQuizHintCamera);
      }
    },
    [focusCamera, quizAnswered, quizHintStep, quizTarget],
  );

  const handleAdvanceQuiz = useCallback(() => {
    if (quizIndex + 1 >= quizQueue.length) {
      setQuizStatus('finished');
      setQuizFeedback(null);
      setQuizHintStep(0);
      setQuizQuestionPoints(100);
      setQuizAnswered(false);
      setQuizWrongId(null);
      setQuizHighlightId(null);
      setQuizHighlightTone(null);
      setIsolatedId(null);
      return;
    }

    const nextIndex = quizIndex + 1;
    const nextTarget = quizQueue[nextIndex];
    setQuizIndex(nextIndex);
    setQuizFeedback(null);
    setQuizHintStep(0);
    setQuizQuestionPoints(100);
    setQuizAnswered(false);
    setQuizWrongId(null);
    setQuizChoices(buildQuizChoices(nextTarget, quizCandidates, anatomyLanguage, uiLanguage));
    setQuizHighlightId(quizConfig.mode === 'identify' ? nextTarget.id : null);
    setQuizHighlightTone(quizConfig.mode === 'identify' ? 'target' : null);
    setIsolatedId(quizConfig.mode === 'identify' ? nextTarget.id : null);
    if (quizConfig.mode === 'identify') {
      focusCamera(nextTarget);
    }
  }, [
    anatomyLanguage,
    focusCamera,
    quizCandidates,
    quizConfig.mode,
    quizIndex,
    quizQueue,
    uiLanguage,
  ]);

  const handleNextQuizQuestion = useCallback(() => {
    if (!quizAnswered) return;
    handleAdvanceQuiz();
  }, [handleAdvanceQuiz, quizAnswered]);

  const handleSkipQuizQuestion = useCallback(() => {
    if (!quizTarget || quizAnswered) return;
    setQuizReview((prev) =>
      prev.some((item) => item.id === quizTarget.id)
        ? prev
        : [...prev, { id: quizTarget.id, status: 'skipped' }],
    );
    setQuizHasProgress(true);
    handleAdvanceQuiz();
  }, [handleAdvanceQuiz, quizAnswered, quizTarget]);

  const handleReviewStructure = useCallback(
    (structure) => {
      setQuizStatus('review');
      setQuizMinimized(false);
      focusOnStructure(structure);
    },
    [focusOnStructure],
  );

  const handleBackToQuizReview = useCallback(() => {
    setQuizStatus('finished');
    setSelectedId(null);
    setActiveLandmarkId(null);
    setIsolatedId(null);
  }, []);

  const handleHideSelected = useCallback(() => {
    const targetIds = activeTargetIds.filter((id) => !hiddenIds.includes(id));
    if (targetIds.length === 0) return;
    const offsets = Object.fromEntries(
      targetIds.filter((id) => detachedOffsetsById[id]).map((id) => [id, detachedOffsetsById[id]]),
    );
    setHiddenIds((prev) => [...prev, ...targetIds]);
    setDetachedOffsetsById((prev) =>
      Object.fromEntries(Object.entries(prev).filter(([id]) => !targetIds.includes(id))),
    );
    setSelectedId(null);
    setActiveLandmarkId(null);
    setNoticeText(null);
    setUndoNotice({
      text:
        targetIds.length === 1
          ? t.partHidden(getAnatomyName(allCatalogById[targetIds[0]], anatomyLanguage))
          : t.partsHidden(targetIds.length),
      hiddenCount: targetIds.length,
      undo: () => {
        setHiddenIds((prev) => prev.filter((id) => !targetIds.includes(id)));
        setDetachedOffsetsById((prev) => ({ ...prev, ...offsets }));
        setSelectedId({ type: 'restore', selection: selectionState });
      },
    });
  }, [
    activeTargetIds,
    allCatalogById,
    anatomyLanguage,
    detachedOffsetsById,
    hiddenIds,
    selectionState,
    t,
  ]);

  const handleShowAllHidden = useCallback(() => {
    const restored = hiddenStructures.map((item) => item.id);
    setHiddenIds((prev) => prev.filter((id) => !restored.includes(id)));
    setUndoNotice({
      text: t.allPartsShown,
      undo: () => setHiddenIds((prev) => [...new Set([...prev, ...restored])]),
    });
  }, [hiddenStructures, t]);

  const handleRestoreHidden = useCallback(
    (id) => {
      setHiddenIds((prev) => prev.filter((hiddenId) => hiddenId !== id));
    },
    [],
  );

  const handleExplodeSelected = useCallback(() => {
    const targets =
      selectedStructures.length > 0
        ? selectedStructures
        : selectedStructure
          ? [selectedStructure]
          : [];
    if (targets.length === 0) return;

    const selectionBox = computeCombinedBounds(targets);
    const posteriorCount = targets.filter((item) =>
      isPosteriorStructure(item, item.focusTarget?.[2] ?? 0),
    ).length;
    const isPosterior = posteriorCount > targets.length / 2;
    const worldOffset = computeDetachWorldOffset({
      bodyBox: bodyBounds,
      selectionBox,
      isPosterior,
    });

    // Se estava em separação de sistema inteiro ('all'), limpa para não somar offsets
    if (explodeMode === 'all') {
      setExplodeMode('none');
    }

    setDetachedOffsetsById((prev) => {
      const next = { ...prev };
      for (const item of targets) {
        next[item.id] = worldOffset;
      }
      return next;
    });

    const layerShiftX =
      explodeMode === 'layers' && targets.length === 1
        ? (layerExplodeOffsets?.[targets[0].system] ?? 0)
        : 0;
    const effectiveOffset = [worldOffset[0] + layerShiftX, worldOffset[1], worldOffset[2]];

    const cam =
      targets.length > 1 && selectionBox
        ? getDetachedSelectionCamera(selectionBox, effectiveOffset, isPosterior)
        : getExplodedStructureCamera(targets[0], 'selected', 1, 0, effectiveOffset);
    cameraSeq.current += 1;
    setCameraCommand({ id: cameraSeq.current, ...cam });
  }, [bodyBounds, explodeMode, layerExplodeOffsets, selectedStructure, selectedStructures]);

  const handleReturnDetachedSelected = useCallback(() => {
    if (activeTargetIds.length === 0) return;
    setDetachedOffsetsById((prev) => {
      const next = { ...prev };
      for (const id of activeTargetIds) {
        delete next[id];
      }
      return next;
    });
    if (selectedStructure) {
      const cam =
        explodeMode === 'layers'
          ? getExplodedStructureCamera(
              selectedStructure,
              'layers',
              explodeIntensity,
              layerExplodeOffsets?.[selectedStructure.system] ?? 0,
            )
          : getStructureCamera(selectedStructure);
      cameraSeq.current += 1;
      setCameraCommand({ id: cameraSeq.current, ...cam });
    }
  }, [activeTargetIds, explodeIntensity, explodeMode, layerExplodeOffsets, selectedStructure]);

  const handleReturnAllDetached = useCallback(() => {
    setDetachedOffsetsById({});
    const cam =
      explodeMode === 'layers'
        ? getExplodeFramingCamera({
            visibleSystems,
            explodeMode: 'layers',
            intensity: explodeIntensity,
            viewportAspect: window.innerWidth / Math.max(window.innerHeight, 1),
          })
        : getPresetCamera('reset', { organsOnly: organsOnlyView });
    cameraSeq.current += 1;
    setCameraCommand({ id: cameraSeq.current, ...cam });
  }, [explodeIntensity, explodeMode, organsOnlyView, visibleSystems]);

  const handleExplodeSystem = useCallback(() => {
    if (visibleSystems.length === 0 && !currentSystem) return;
    const nextMode = 'all';
    const nextIntensity = DEFAULT_EXPLODE_INTENSITY;

    // Devolve peças destacadas ao ativar modo Expandido para evitar conflito visual
    setDetachedOffsetsById({});
    setExplodeMode(nextMode);
    setExplodeIntensity(nextIntensity);
    setIsolatedId([]);

    const cam = getExplodeFramingCamera({
      visibleSystems,
      explodeMode: nextMode,
      intensity: nextIntensity,
      viewportAspect: window.innerWidth / Math.max(window.innerHeight, 1),
    });
    cameraSeq.current += 1;
    setCameraCommand({ id: cameraSeq.current, ...cam });
  }, [currentSystem, visibleSystems]);

  const handleChangeExplodeIntensity = useCallback(
    (nextIntensity) => {
      setExplodeIntensity(nextIntensity);
      if (explodeMode === 'all' || explodeMode === 'layers') {
        const cam = getExplodeFramingCamera({
          visibleSystems,
          explodeMode,
          intensity: nextIntensity,
          viewportAspect: window.innerWidth / Math.max(window.innerHeight, 1),
        });
        cameraSeq.current += 1;
        setCameraCommand({ id: cameraSeq.current, ...cam });
      }
    },
    [explodeMode, visibleSystems],
  );

  const handleRestoreExploded = useCallback(() => {
    setExplodeMode('none');
    setDetachedOffsetsById({});
    setIsolatedId([]);
    const cam = getPresetCamera('reset', { organsOnly: organsOnlyView });
    cameraSeq.current += 1;
    setCameraCommand({ id: cameraSeq.current, ...cam });
  }, [organsOnlyView]);

  const handleFocusExploded = useCallback(() => {
    const targets =
      selectedStructures.length > 0
        ? selectedStructures
        : selectedStructure
          ? [selectedStructure]
          : [];
    if (targets.length === 0) return;

    const firstDetached = detachedOffsetsById[targets[0].id];
    const layerShiftX =
      explodeMode === 'layers' ? (layerExplodeOffsets?.[targets[0].system] ?? 0) : 0;

    let cam;
    if (targets.length > 1 && firstDetached) {
      const selectionBox = computeCombinedBounds(targets);
      const posteriorCount = targets.filter((item) =>
        isPosteriorStructure(item, item.focusTarget?.[2] ?? 0),
      ).length;
      cam = getDetachedSelectionCamera(
        selectionBox,
        [firstDetached[0] + layerShiftX, firstDetached[1], firstDetached[2]],
        posteriorCount > targets.length / 2,
      );
    } else if (firstDetached) {
      cam = getExplodedStructureCamera(targets[0], 'selected', 1, 0, [
        firstDetached[0] + layerShiftX,
        firstDetached[1],
        firstDetached[2],
      ]);
    } else {
      cam = getExplodedStructureCamera(targets[0], explodeMode, explodeIntensity, layerShiftX);
    }
    cameraSeq.current += 1;
    setCameraCommand({ id: cameraSeq.current, ...cam });
  }, [
    detachedOffsetsById,
    explodeIntensity,
    explodeMode,
    layerExplodeOffsets,
    selectedStructure,
    selectedStructures,
  ]);

  const handleShowWholeModel = useCallback(() => {
    setIsolatedId(null);
    const cam = getPresetCamera('reset', { organsOnly: organsOnlyView });
    cameraSeq.current += 1;
    setCameraCommand({ id: cameraSeq.current, ...cam });
  }, [organsOnlyView]);

  const handleToggleCutPanel = useCallback(() => {
    if (activeLabSpecimenId) {
      setActiveLabSpecimenId(null);
      setAppMode('whole_body');
      setSelectedId(null);
      setCutPanelOpen(true);
      return;
    }

    if (cutState.enabled) {
      setCutState(INITIAL_CUT_STATE);
      setHiddenIds([]);
      setUndoNotice(null);
      setCutPanelOpen(false);
      return;
    }

    setLayersPanelOpen(false);
    setTutorOpen(false);
    if (window.innerWidth < 1280) {
      setStudyDockOpen(false);
    }
    if (quizStatus === 'config' || quizStatus === 'finished') {
      setQuizStatus('idle');
    } else if (quizStatus === 'active') {
      setQuizMinimized(true);
    }
    const defaultPosition = getDefaultCutPosition(
      cutState.axis,
      cutTargetStructures,
      cutOffsetsById,
      activeCutLayerOffsets,
      activeExplodeIntensity,
    );
    setCutState((prev) => ({
      ...prev,
      enabled: true,
      position: defaultPosition,
      presetId: null,
    }));
    setCutPanelOpen(true);
  }, [
    activeCutLayerOffsets,
    activeExplodeIntensity,
    activeLabSpecimenId,
    cutOffsetsById,
    cutState.axis,
    cutState.enabled,
    cutTargetStructures,
    quizStatus,
  ]);

  const handleChangeCutAxis = useCallback(
    (axis) => {
      const defaultPosition = getDefaultCutPosition(
        axis,
        cutTargetStructures,
        cutOffsetsById,
        activeCutLayerOffsets,
        activeExplodeIntensity,
      );
      setCutState((prev) => ({
        ...prev,
        enabled: true,
        axis,
        position: defaultPosition,
        presetId: null,
      }));
    },
    [activeCutLayerOffsets, activeExplodeIntensity, cutOffsetsById, cutTargetStructures],
  );

  const handleChangeCutPosition = useCallback((position) => {
    setCutState((prev) => ({
      ...prev,
      enabled: true,
      position,
    }));
  }, []);

  const handleToggleCutInvert = useCallback(() => {
    setCutState((prev) => ({
      ...prev,
      enabled: true,
      inverted: !prev.inverted,
    }));
  }, []);

  const handleToggleCutGuide = useCallback(() => {
    setCutState((prev) => ({
      ...prev,
      showGuide: !prev.showGuide,
    }));
  }, []);

  const handleDisableCut = useCallback(() => {
    setCutState(INITIAL_CUT_STATE);
    setHiddenIds([]);
    setUndoNotice(null);
    setCutPanelOpen(false);
  }, []);

  const handleApplyCutPreset = useCallback((presetId) => {
    const preset = getCutPresetById(presetId);
    if (!preset) return;

    const systemSet = new Set(preset.systems);
    setActivatedSystems((prev) =>
      Object.fromEntries(
        Object.keys(prev).map((system) => [system, prev[system] || systemSet.has(system)]),
      ),
    );
    setLayers(
      Object.fromEntries(
        Object.keys(SECTION_PRESETS.bones).map((system) => [
          system,
          { visible: systemSet.has(system), opacity: 1 },
        ]),
      ),
    );
    setActiveSection(SYSTEM_SECTION[preset.systems[0]] ?? null);
    setSelectedId(null);
    setActiveLandmarkId(null);
    setIsolatedId(null);
    setHiddenIds(preset.hiddenIds ?? []);
    setUndoNotice(null);
    setExplodeMode('none');
    setDetachedOffsetsById({});

    setCutState({
      enabled: true,
      axis: preset.axis,
      position: preset.position,
      inverted: preset.inverted,
      showGuide: false,
      presetId: preset.id,
    });
    setCutPanelOpen(true);

    cameraSeq.current += 1;
    setCameraCommand({ id: cameraSeq.current, ...preset.camera });
  }, []);

  const handleSelectInternalStructure = useCallback(
    (id) => {
      setSelectedId(id);
      markSelectionSource('user');
      setActiveLandmarkId(null);
      setIsolatedId(null);
      openStructureDock();
    },
    [markSelectionSource, openStructureDock],
  );

  const handleToggleLayersPanel = useCallback(() => {
    setLayersPanelOpen((prev) => {
      const next = !prev;
      if (next) setCutPanelOpen(false);
      return next;
    });
  }, []);

  const handleToggleLayer = useCallback(
    (systemId) => {
      if (anyGlbLoaded && !availableGlbs[systemId]) {
        const fileName = SYSTEM_GLB_PATHS[systemId].split('/').pop();
        setNoticeText(t.missingSectionHint(fileName));
        return;
      }

      const wasVisible = Boolean(layers[systemId]?.visible);
      // Trava de tela vazia: impede desligar o último sistema visível
      if (wasVisible && visibleSystems.length <= 1) {
        return;
      }

      const nextVisible = !wasVisible;
      const nextLayers = {
        ...layers,
        [systemId]: { ...layers[systemId], visible: nextVisible },
      };

      if (systemId === 'skeletal') {
        skeletalGhostRestoreRef.current = null;
      } else if (systemId === 'organs' && !nextVisible && skeletalGhostRestoreRef.current) {
        const { prevVisible, prevOpacity } = skeletalGhostRestoreRef.current;
        skeletalGhostRestoreRef.current = null;
        const otherVisibleCount = QUIZ_SYSTEMS.filter(
          (s) => s !== 'skeletal' && nextLayers[s]?.visible,
        ).length;
        nextLayers.skeletal = {
          ...nextLayers.skeletal,
          visible: otherVisibleCount > 0 ? prevVisible : true,
          opacity: prevOpacity,
        };
      }

      // Transparência inteligente automática para Músculos ao combinar camadas internas
      if (
        nextVisible &&
        INTERNAL_SYSTEMS.has(systemId) &&
        nextLayers.muscular?.visible &&
        nextLayers.muscular.opacity >= 0.99
      ) {
        nextLayers.muscular = { ...nextLayers.muscular, opacity: 0.25 };
        muscularAutoDimmedRef.current = true;
      } else if (systemId === 'muscular' && !nextVisible && muscularAutoDimmedRef.current) {
        nextLayers.muscular = { ...nextLayers.muscular, opacity: 1 };
        muscularAutoDimmedRef.current = false;
      }

      const visibleNow = QUIZ_SYSTEMS.filter((s) => nextLayers[s]?.visible);
      if (
        muscularAutoDimmedRef.current &&
        visibleNow.length === 1 &&
        visibleNow[0] === 'muscular'
      ) {
        nextLayers.muscular = { ...nextLayers.muscular, opacity: 1 };
        muscularAutoDimmedRef.current = false;
      }

      const nextOrgansOnly = isOrgansOnlyView(visibleNow);

      setLayers(nextLayers);
      setActiveSection(visibleNow.length === 1 ? SYSTEM_SECTION[visibleNow[0]] : null);
      setActivatedSystems((prev) => (prev[systemId] ? prev : { ...prev, [systemId]: true }));
      setNoticeText(null);

      if (explodeMode === 'all' || explodeMode === 'layers') {
        const nextMode = visibleNow.length > 0 ? 'all' : 'none';
        setExplodeMode(nextMode);
        const cam = getExplodeFramingCamera({
          visibleSystems: visibleNow,
          explodeMode: nextMode,
          intensity: explodeIntensity,
          viewportAspect: window.innerWidth / Math.max(window.innerHeight, 1),
        });
        cameraSeq.current += 1;
        setCameraCommand({ id: cameraSeq.current, ...cam });
      } else if (nextOrgansOnly !== organsOnlyView && visibleNow.length > 0) {
        const cam = getPresetCamera('front', { organsOnly: nextOrgansOnly });
        cameraSeq.current += 1;
        setCameraCommand({ id: cameraSeq.current, ...cam });
      }
    },
    [
      anyGlbLoaded,
      availableGlbs,
      explodeIntensity,
      explodeMode,
      layers,
      organsOnlyView,
      t,
      visibleSystems.length,
    ],
  );

  const handleChangeLayerOpacity = useCallback((systemId, opacity) => {
    if (systemId === 'muscular') {
      muscularAutoDimmedRef.current = false;
      autoEnabledMuscularRef.current = false;
    } else if (systemId === 'skeletal') {
      skeletalAutoDimmedRef.current = false;
      skeletalGhostRestoreRef.current = null;
    }
    setLayers((prev) => ({
      ...prev,
      [systemId]: { ...prev[systemId], opacity },
    }));
  }, []);

  const handleResetLayers = useCallback(() => {
    const wasExploded = explodeMode !== 'none';
    const wasOrgansOnly = organsOnlyView;

    muscularAutoDimmedRef.current = false;
    skeletalAutoDimmedRef.current = false;
    autoEnabledMuscularRef.current = false;
    skeletalGhostRestoreRef.current = null;
    setActiveOrganSubsystem('all');
    setLayers(SECTION_PRESETS.bones);
    setActiveSection('bones');
    setActivatedSystems((prev) => (prev.skeletal ? prev : { ...prev, skeletal: true }));
    setExplodeMode('none');
    setDetachedOffsetsById({});
    setNoticeText(null);

    if (wasOrgansOnly || wasExploded) {
      const cam = getPresetCamera('front', { organsOnly: false });
      cameraSeq.current += 1;
      setCameraCommand({ id: cameraSeq.current, ...cam });
    }
  }, [explodeMode, organsOnlyView]);

  const handleChangeAppMode = useCallback(
    (nextMode) => {
      if (nextMode === appMode) return;
      if (nextMode === 'lab') {
        setAppMode('lab');
        setStudyDockOpen(false);
        setTutorOpen(false);
        setCutPanelOpen(false);
        setLayersPanelOpen(false);
        if (quizStatus !== 'idle') {
          handleCloseQuiz();
        }
        return;
      }

      setAppMode('whole_body');
      setActiveLabSpecimenId(null);
      setSelectedId(null);
      setActiveLandmarkId(null);
      setStudyDockOpen(false);
      const cam = getPresetCamera('reset');
      cameraSeq.current += 1;
      setCameraCommand({ id: cameraSeq.current, ...cam });
    },
    [appMode, handleCloseQuiz, quizStatus],
  );

  const handleOpenLabSpecimen = useCallback((specimenId) => {
    const specimen = getLabSpecimenById(specimenId);
    if (!specimen) return;
    setAppMode('lab');
    setActiveLabSpecimenId(specimen.id);
    setLabActiveGroupId(null);
    setCutState(INITIAL_CUT_STATE);
    setCutPanelOpen(false);
    setStudyDockOpen(false);
    setSelectedId(null);
    setActiveLandmarkId(null);
    setIsolatedId(null);
    setHiddenIds([]);
    setUndoNotice(null);
    setExplodeMode('none');
    setDetachedOffsetsById({});
    cameraSeq.current += 1;
    setCameraCommand({ id: cameraSeq.current, ...specimen.defaultCamera });
  }, []);

  const handleBackToLabCatalog = useCallback(() => {
    setActiveLabSpecimenId(null);
    setSelectedId(null);
    setActiveLandmarkId(null);
    setStudyDockOpen(false);
    setTutorOpen(false);
  }, []);

  const handleSelectLabPin = useCallback(
    (pin) => {
      if (!pin?.id) return;
      setSelectedId(pin.id);
      if (pin.groupId) setLabActiveGroupId(pin.groupId);
      setActiveLandmarkId(null);
      markSelectionSource('user');

      const cam = getLabPinCamera(pin);
      if (cam) {
        cameraSeq.current += 1;
        setCameraCommand({ id: cameraSeq.current, ...cam });
      }
    },
    [markSelectionSource],
  );

  // Resultado da busca no Laboratório: abre a peça e, se houver, seleciona o pin
  const handleSelectLabResult = useCallback(
    (specimen, pin) => {
      if (quizStatus !== 'idle') handleCloseQuiz();
      const isOpen = activeLabSpecimen?.id === specimen.id;
      if (!isOpen) {
        setTutorOpen(false);
        setLayersPanelOpen(false);
      }
      if (!isOpen || !pin) handleOpenLabSpecimen(specimen.id);
      if (pin) handleSelectLabPin(pin);
    },
    [activeLabSpecimen?.id, handleCloseQuiz, handleOpenLabSpecimen, handleSelectLabPin, quizStatus],
  );

  const handleCloseLabSelection = useCallback(() => {
    setSelectedId(null);
  }, []);

  const handleOpenLabTutor = useCallback(() => {
    setTutorOpen(true);
    setStudyDockOpen(false);
  }, []);

  const handleResetLabCamera = useCallback(() => {
    if (!activeLabSpecimen) return;
    cameraSeq.current += 1;
    setCameraCommand({ id: cameraSeq.current, ...activeLabSpecimen.defaultCamera });
  }, [activeLabSpecimen]);

  const isLabCatalogView = appMode === 'lab' && !activeLabSpecimen;

  return (
    <main className="relative h-dvh w-screen overflow-hidden bg-[#0d0f13] text-zinc-100">
      {!cleanCaptureMode && (
        <TopBar
          appMode={appMode}
          quizActive={quizStatus === 'active'}
          uiLanguage={uiLanguage}
          anatomyLanguage={anatomyLanguage}
          showLatinSubtitle={showLatinSubtitle}
          catalog={allCatalog}
          layers={layers}
          activeOrganSubsystem={activeOrganSubsystem}
          visibleSystemsCount={visibleSystemsCount}
          opacityMenuOpen={layersPanelOpen}
          showFascia={showFascia}
          availableGlbs={availableGlbs}
          onChangeAppMode={handleChangeAppMode}
          onToggleSystem={handleToggleLayer}
          onIsolateSystem={handleIsolateSystem}
          onSelectOrganSubsystem={handleSelectOrganSubsystem}
          onToggleOpacityMenu={handleToggleLayersPanel}
          onCloseOpacityMenu={() => setLayersPanelOpen(false)}
          onChangeLayerOpacity={handleChangeLayerOpacity}
          onResetLayers={handleResetLayers}
          onToggleFascia={() => setShowFascia((prev) => !prev)}
          onChangeUiLanguage={setUiLanguage}
          onChangeAnatomyLanguage={setAnatomyLanguage}
          onToggleLatinSubtitle={toggleLatinSubtitle}
          onSelectStructure={focusOnStructure}
          onSelectLabResult={handleSelectLabResult}
          onOpenInfo={() => setInfoOpen(true)}
        />
      )}

      <p aria-live="polite" aria-atomic="true" className="sr-only">
        {getSelectionAnnouncement({
          structure: baseSelectedStructure,
          landmark: activeLandmarks.find((item) => item.id === activeLandmarkId),
          selectedCount: selectedStructures.length,
          quizActive: quizStatus === 'active',
          anatomyLanguage,
          t,
        })}
      </p>

      {appMode === 'whole_body' && (
        <StageNotice
          text={noticeText}
          undoNotice={undoNotice}
          hiddenCount={quizStatus === 'idle' ? hiddenStructures.length : 0}
          onShowAllHidden={handleShowAllHidden}
          onUndo={() => {
            undoNotice.undo();
            setUndoNotice(null);
          }}
          lowered={Boolean(layers.organs?.visible)}
          t={t}
        />
      )}

      {isLabCatalogView && (
        <LabCatalog
          specimens={LAB_SPECIMENS}
          uiLanguage={uiLanguage}
          anatomyLanguage={anatomyLanguage}
          onOpenSpecimen={handleOpenLabSpecimen}
        />
      )}

      <ErrorBoundary name={t.failureStage} uiLanguage={uiLanguage}>
        <AnatomyCanvas
          appMode={appMode}
          layers={layers}
          activatedSystems={activatedSystems}
          showFascia={showFascia}
          activeOrganSubsystem={activeOrganSubsystem}
          showLandmarks={showLandmarks}
          landmarks={activeLandmarks}
          activeLandmarkId={activeLandmarkId}
          selectedId={selectedId}
          selectedIds={selectedIds}
          revealedId={revealedId}
          structurePanelOpen={studyDockOpen}
          isolatedIds={isolatedIds}
          uiLanguage={uiLanguage}
          anatomyLanguage={anatomyLanguage}
          showLatinSubtitle={showLatinSubtitle}
          availableGlbs={availableGlbs}
          catalogById={catalogById}
          cameraCommand={cameraCommand}
          quizHighlightId={quizHighlightId ?? quizBrowseId}
          quizHighlightTone={quizHighlightId ? quizHighlightTone : 'target'}
          hiddenIds={hiddenIds}
          explodeMode={explodeMode}
          explodeIntensity={explodeIntensity}
          layerExplodeOffsets={layerExplodeOffsets}
          detachedOffsetsById={detachedOffsetsById}
          cutState={cutState}
          clipSelectedOnly={clipSelectedOnly}
          clipTargetIds={cutFocusIds}
          cutFocusBounds={cutFocusBounds}
          activeSectionPiece={activeLabSpecimen}
          sectionGuideItems={sectionPreviewGuideItems}
          sectionActiveGroupId={effectiveLabActiveGroupId}
          sectionPinVisibilityMode={labPinVisibilityMode}
          hideSectionPinNames={false}
          revealedSectionPinIds={null}
          sectionGridMode={sectionGridMode}
          sectionCalibrateMode={labCalibrateMode}
          onSectionCalibrateCapture={handleLabCalibrateCapture}
          onSelect={handleCanvasSelect}
          onSelectSectionStructure={handleSelectLabPin}
          onSelectLandmark={handleSelectLandmark}
          onCatalogDiscovered={handleCatalogDiscovered}
          viewportInsets={quizInsets}
        />
      </ErrorBoundary>

      {!cleanCaptureMode && appMode === 'whole_body' && (
        <CameraBar
          uiLanguage={uiLanguage}
          studyDockOpen={studyDockOpen}
          currentSystem={currentSystem}
          explodeMode={explodeMode}
          explodeIntensity={explodeIntensity}
          cutActive={cutState.enabled}
          cutPanelOpen={cutPanelOpen}
          multiSelectMode={multiSelectMode}
          selectedCount={selectedStructures.length}
          detachedCount={detachedCount}
          onPreset={handleCameraPreset}
          onExplodeSystem={handleExplodeSystem}
          onRestoreExploded={handleRestoreExploded}
          onChangeExplodeIntensity={handleChangeExplodeIntensity}
          onToggleCutPanel={handleToggleCutPanel}
          onToggleMultiSelect={() => setMultiSelectMode((prev) => !prev)}
          onReturnAllDetached={handleReturnAllDetached}
        />
      )}

      {appMode === 'whole_body' && !cleanCaptureMode && (
        <CutPlanePanel
          open={cutPanelOpen}
          cutState={cutState}
          uiLanguage={uiLanguage}
          anatomyLanguage={anatomyLanguage}
          catalogById={quizStatus === 'active' ? EMPTY_CATALOG : catalogById}
          selectedId={selectedId}
          selectedStructure={selectedStructure}
          cutTargetStructures={cutPanelTargets}
          detachedOffsetsById={cutOffsetsById}
          layerExplodeOffsets={activeCutLayerOffsets}
          explodeIntensity={activeExplodeIntensity}
          studyDockOpen={studyDockOpen}
          onChangeAxis={handleChangeCutAxis}
          onChangePosition={handleChangeCutPosition}
          onToggleInvert={handleToggleCutInvert}
          onToggleGuide={handleToggleCutGuide}
          onApplyPreset={handleApplyCutPreset}
          onSelectInternalStructure={handleSelectInternalStructure}
          onDisableCut={handleDisableCut}
          onClose={() => setCutPanelOpen(false)}
        />
      )}

      {activeLabSpecimen && !cleanCaptureMode && (
        <LabViewer
          specimen={activeLabSpecimen}
          guide={activeLabGuide}
          uiLanguage={uiLanguage}
          anatomyLanguage={anatomyLanguage}
          selectedId={selectedId}
          tutorOpen={tutorOpen}
          activeGroupId={effectiveLabActiveGroupId}
          pinVisibilityMode={labPinVisibilityMode}
          onChangeActiveGroup={setLabActiveGroupId}
          onChangePinVisibilityMode={setLabPinVisibilityMode}
          onBackToCatalog={handleBackToLabCatalog}
          onSelectPin={handleSelectLabPin}
          onCloseSelection={handleCloseLabSelection}
          onOpenTutor={handleOpenLabTutor}
          onResetCamera={handleResetLabCamera}
        />
      )}

      {labCalibrateMode && activeLabSpecimen && !cleanCaptureMode && (
        <LabCalibrationBar
          specimenId={activeLabSpecimen.id}
          items={activeLabGuideItems}
          selectedId={selectedId}
          anatomyLanguage={anatomyLanguage}
          captures={labCalibrationCaptures}
          warning={labCalibrationWarning}
          onDismissWarning={dismissLabCalibrationWarning}
          getCanonicalPins={(id) => getLabSpecimenById(id)?.pins ?? []}
          onUndo={handleLabCalibrateUndo}
        />
      )}

      {!cleanCaptureMode && appMode === 'whole_body' && (
        <StudyActions
          uiLanguage={uiLanguage}
          studyDockOpen={studyDockOpen}
          tutorOpen={tutorOpen}
          quizActive={quizStatus !== 'idle'}
          showQuiz
          onOpenStudyDock={handleOpenStudyDock}
          onToggleTutor={handleToggleTutor}
          onToggleQuiz={handleToggleQuiz}
        />
      )}

      {!cleanCaptureMode &&
        appMode === 'whole_body' &&
        !studyDockOpen &&
        !tutorOpen &&
        !cutPanelOpen &&
        !(quizStatus !== 'idle' && quizStatus !== 'review' && !quizMinimized) && (
          <MobileBottomDock
            uiLanguage={uiLanguage}
            layers={layers}
            activeOrganSubsystem={activeOrganSubsystem}
            visibleSystemsCount={visibleSystemsCount}
            showFascia={showFascia}
            availableGlbs={availableGlbs}
            currentSystem={currentSystem}
            explodeMode={explodeMode}
            explodeIntensity={explodeIntensity}
            cutActive={cutState.enabled}
            multiSelectMode={multiSelectMode}
            selectedCount={selectedStructures.length}
            detachedCount={detachedCount}
            tutorOpen={tutorOpen}
            quizActive={quizStatus !== 'idle'}
            onToggleSystem={handleToggleLayer}
            onChangeLayerOpacity={handleChangeLayerOpacity}
            onResetLayers={handleResetLayers}
            onToggleFascia={() => setShowFascia((prev) => !prev)}
            onSelectOrganSubsystem={handleSelectOrganSubsystem}
            onExplodeSystem={handleExplodeSystem}
            onRestoreExploded={handleRestoreExploded}
            onChangeExplodeIntensity={handleChangeExplodeIntensity}
            onToggleMultiSelect={() => setMultiSelectMode((prev) => !prev)}
            onReturnAllDetached={handleReturnAllDetached}
            onToggleCutPanel={handleToggleCutPanel}
            onPreset={handleCameraPreset}
            onToggleTutor={handleToggleTutor}
            onToggleQuiz={handleToggleQuiz}
          />
        )}

      {tutorMounted && !isLabCatalogView && !cleanCaptureMode && (
        <AiTutorPanel
          key={activeLabSpecimen ? `lab:${activeLabSpecimen.id}` : 'atlas'}
          uiLanguage={uiLanguage}
          anatomyLanguage={anatomyLanguage}
          structure={tutorStructure}
          selectionSource={selectionMeta.source}
          selectionSeq={selectionMeta.seq}
          contextExtras={tutorContextExtras}
          catalog={allCatalog}
          labSpecimen={activeLabSpecimen}
          labGuideItems={activeLabGuideItems}
          onFocusLandmark={handleTutorFocusLandmark}
          onFocusStructure={handleTutorFocusStructure}
          onFocusLabPin={handleTutorFocusLabPin}
          blocked={tutorBlocked}
          blockedReason={tutorBlockedReason}
          open={tutorOpen}
          onClose={() => setTutorOpen(false)}
        />
      )}

      {appMode === 'whole_body' && !cleanCaptureMode && (
        <StudyDock
          open={studyDockOpen}
          uiLanguage={uiLanguage}
          selectedKey={selectedStructure?.id ?? null}
          selectedTitle={getAnatomyName(selectedStructure, anatomyLanguage)}
          hasSelection={Boolean(selectedStructure)}
          isIsolated={isSelectionIsolated}
          isDetached={isSelectionDetached}
          onToggleIsolate={handleToggleIsolate}
          onDetach={handleExplodeSelected}
          onRestoreDetached={handleReturnDetachedSelected}
          cameraBar={
            appMode === 'whole_body' ? (
              <CameraBar
                inline
                uiLanguage={uiLanguage}
                studyDockOpen={studyDockOpen}
                currentSystem={currentSystem}
                explodeMode={explodeMode}
                explodeIntensity={explodeIntensity}
                cutActive={cutState.enabled}
                cutPanelOpen={cutPanelOpen}
                multiSelectMode={multiSelectMode}
                selectedCount={selectedStructures.length}
                detachedCount={detachedCount}
                onPreset={handleCameraPreset}
                onExplodeSystem={handleExplodeSystem}
                onRestoreExploded={handleRestoreExploded}
                onChangeExplodeIntensity={handleChangeExplodeIntensity}
                onToggleCutPanel={handleToggleCutPanel}
                onToggleMultiSelect={() => setMultiSelectMode((prev) => !prev)}
                onReturnAllDetached={handleReturnAllDetached}
              />
            ) : null
          }
          onClose={() => setStudyDockOpen(false)}
          structureContent={
            selectedStructure ? (
              <ErrorBoundary
                key={selectedStructure.id}
                name={t.studyStructureTab}
                uiLanguage={uiLanguage}
                inline
              >
              <StructureDetailsPanel
              uiLanguage={uiLanguage}
              anatomyLanguage={anatomyLanguage}
              showLatinSubtitle={showLatinSubtitle}
              structure={selectedStructure}
              selectedStructures={selectedStructures}
              catalogById={catalogById}
              landmarks={activeLandmarks}
              activeLandmarkId={activeLandmarkId}
              showLandmarks={showLandmarks}
              isIsolated={isSelectionIsolated}
              isDetached={isSelectionDetached}
              detailLoading={atlasDetailLoading}
              blocked={quizStatus === 'active' || quizStatus === 'config'}
              reviewMode={quizStatus === 'review'}
              hiddenStructures={hiddenStructures}
              embedded
              onToggleIsolate={handleToggleIsolate}
              onToggleLandmarks={() => setShowLandmarks((prev) => !prev)}
              onSelectLandmark={handleSelectLandmark}
              onClearSelection={
                quizStatus === 'review'
                  ? handleBackToQuizReview
                  : () => handleCanvasSelect(null)
              }
              onFocusSelectedStructure={handleFocusSelectedStructure}
              onRemoveSelectedStructure={handleRemoveSelectedStructure}
              onSelectRelated={focusOnStructure}
              onHideSelected={handleHideSelected}
              onRestoreHidden={handleRestoreHidden}
              onBackToReview={handleBackToQuizReview}
              onExplodeSelected={handleExplodeSelected}
              onRestoreExploded={handleReturnDetachedSelected}
              onFocusExploded={handleFocusExploded}
              onShowWholeModel={handleShowWholeModel}
              />
              </ErrorBoundary>
            ) : (
              <div className="p-4 text-sm text-zinc-300">
                {t.studySelectStructureHint}
              </div>
            )
          }
        />
      )}

      {appMode === 'whole_body' && quizStatus !== 'idle' && quizStatus !== 'review' && (
        <QuizPanel
          uiLanguage={uiLanguage}
          anatomyLanguage={anatomyLanguage}
          status={quizStatus}
          minimized={quizMinimized}
          config={quizConfig}
          availableCounts={quizAvailableCounts}
          regionCounts={quizRegionCounts}
          availableCount={quizCandidates.length}
          identifyAvailable={canIdentify(quizCandidates, anatomyLanguage, uiLanguage)}
          target={quizTarget}
          score={quizScore}
          round={quizIndex + 1}
          total={quizQueue.length}
          feedback={quizFeedback}
          wrongStructure={quizWrongStructure}
          hintStep={quizHintStep}
          questionPoints={quizQuestionPoints}
          answered={quizAnswered}
          choices={quizVisibleChoices}
          correctCount={quizCorrectCount}
          reviewItems={quizReviewItems}
          hasProgress={quizHasProgress}
          onSetSystem={handleSetQuizSystem}
          onSetRegion={handleSetQuizRegion}
          onSetQuestionCount={handleSetQuizQuestionCount}
          onSetMode={handleSetQuizMode}
          onStart={() => handleStartQuiz(quizConfig)}
          onHint={handleQuizHint}
          onChoice={handleQuizChoice}
          onSkip={handleSkipQuizQuestion}
          onNext={handleNextQuizQuestion}
          onRestart={() => handleStartQuiz(quizConfig)}
          onClose={handleCloseQuiz}
          onMinimize={() => setQuizMinimized(true)}
          onExpand={() => setQuizMinimized(false)}
          onReview={handleReviewStructure}
          onInsetsChange={setQuizInsets}
          pickerStructures={quizPickerStructures}
          onBrowse={handleQuizBrowse}
          onPick={handleCanvasSelect}
        />
      )}

      {infoOpen && (
        <InfoModal open={infoOpen} uiLanguage={uiLanguage} onClose={() => setInfoOpen(false)} />
      )}
    </main>
  );
}

export default App;
