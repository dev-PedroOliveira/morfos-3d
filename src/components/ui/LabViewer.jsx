import {
  ArrowLeft,
  Bot,
  ChevronDown,
  ChevronRight,
  ChevronUp,
  ExternalLink,
  FileText,
  ListTree,
  MapPin,
  Microscope,
  PanelLeftClose,
  RotateCcw,
  Search,
  Sparkles,
  Stethoscope,
  X,
} from 'lucide-react';
import { useMemo, useRef, useState } from 'react';
import { getLabRegionLabel, getSpecimenTitle, getSpecimenType } from '../../data/labSpecimens';
import { getAnatomyName, getLocalizedList, getLocalizedText } from '../../i18n/localeHelpers';
import { translations } from '../../i18n/translations';

function normalizeFilter(value) {
  return (value ?? '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();
}

const PIN_VISIBILITY_IDS = ['group', 'all', 'hidden'];
const LAB_CARD_DEFAULT_VH = 46;
const LAB_CARD_MIN_VH = 12;
const LAB_CARD_MAX_VH = 76;
const LAB_CARD_PEEK_SNAP_VH = 16;
const LAB_GUIDE_DEFAULT_VH = 56;
const LAB_GUIDE_EXPANDED_VH = 74;
const LAB_GUIDE_MIN_VH = 12;
const LAB_GUIDE_MAX_VH = 78;
const LAB_GUIDE_COLLAPSE_VH = 16;

function extractClinicalBullets(item, uiLanguage) {
  const bullets = getLocalizedList(item?.clinicalBullets, uiLanguage);
  if (bullets.length > 0) return bullets;
  const clinicalText = getLocalizedText(item?.clinical, uiLanguage);
  if (clinicalText.trim()) {
    return clinicalText
      .split(/(?:\s*;\s*|\.\s+(?=[A-ZÁÉÍÓÚÂÊÔÃÕÇ]))/)
      .map((part) => part.trim().replace(/\.$/, ''))
      .filter(Boolean)
      .slice(0, 3)
      .map((part) => `${part}.`);
  }
  return [];
}

function getSecondaryNames(names, primaryLang) {
  if (!names) return [];
  const order = ['pt', 'en', 'la'].filter((lang) => lang !== primaryLang);
  const labels = { pt: 'PT', en: 'EN', la: 'LA' };
  const primaryVal = (names[primaryLang] ?? names.pt ?? '').trim().toLowerCase();
  const seen = new Set([primaryVal]);
  const result = [];
  for (const lang of order) {
    const val = (names[lang] ?? '').trim();
    if (!val || seen.has(val.toLowerCase())) continue;
    seen.add(val.toLowerCase());
    result.push({ code: labels[lang], text: val, isLatin: lang === 'la' });
  }
  return result;
}

export function LabViewer({
  specimen,
  guide,
  uiLanguage = 'pt',
  anatomyLanguage = 'pt',
  selectedId,
  tutorOpen = false,
  activeGroupId,
  pinVisibilityMode = 'group',
  onChangeActiveGroup,
  onChangePinVisibilityMode,
  onBackToCatalog,
  onSelectPin,
  onCloseSelection,
  onOpenTutor,
  onResetCamera,
}) {
  const t = translations[uiLanguage] ?? translations.pt;
  const [filterQuery, setFilterQuery] = useState('');
  const [drawerCollapsed, setDrawerCollapsed] = useState(
    () => typeof window !== 'undefined' && window.innerWidth < 1024,
  );
  // Estado do bottom-sheet da ficha (< lg): inicia sempre em 'peek' de 1 linha ao selecionar uma estrutura
  const [cardSheet, setCardSheet] = useState({
    mode: 'peek',
    heightVh: LAB_CARD_DEFAULT_VH,
    isDragging: false,
  });
  const [prevSelectedId, setPrevSelectedId] = useState(selectedId);
  const [openCardSections, setOpenCardSections] = useState(() => new Set());
  if (prevSelectedId !== selectedId) {
    setPrevSelectedId(selectedId);
    if (openCardSections.size > 0) {
      setOpenCardSections(new Set());
    }
    if (selectedId) {
      setCardSheet((prev) =>
        prev.mode === 'peek' && !prev.isDragging
          ? prev
          : { mode: 'peek', heightVh: LAB_CARD_DEFAULT_VH, isDragging: false },
      );
    }
  }
  const cardDragRef = useRef({
    active: false,
    pointerId: null,
    startY: 0,
    moved: false,
    lastVh: LAB_CARD_DEFAULT_VH,
  });

  // Estado do bottom-sheet do roteiro (< lg): arraste livre com snap para fechar abaixo de 16dvh
  const [guideSheet, setGuideSheet] = useState({
    heightVh: LAB_GUIDE_DEFAULT_VH,
    isDragging: false,
  });
  const guideDragRef = useRef({
    active: false,
    pointerId: null,
    startY: 0,
    moved: false,
    lastVh: LAB_GUIDE_DEFAULT_VH,
  });

  const isCardPeek = cardSheet.mode === 'peek';
  const cardActiveVh = cardSheet.heightVh;

  const handleCardDragPointerDown = (e) => {
    e.stopPropagation();
    if (typeof window !== 'undefined' && window.innerWidth >= 1024) return;
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    cardDragRef.current = {
      active: true,
      pointerId: e.pointerId,
      startY: e.clientY,
      moved: false,
      lastVh: isCardPeek ? LAB_CARD_MIN_VH : cardActiveVh,
    };
    e.currentTarget.setPointerCapture?.(e.pointerId);
  };

  const handleCardDragPointerMove = (e) => {
    e.stopPropagation();
    const drag = cardDragRef.current;
    if (!drag.active || drag.pointerId !== e.pointerId) return;
    const deltaY = e.clientY - drag.startY;
    if (!drag.moved && Math.abs(deltaY) < 6) return;
    drag.moved = true;
    const viewportH = Math.max(window.innerHeight || 1, 1);
    const nextVh = Math.min(
      LAB_CARD_MAX_VH,
      Math.max(LAB_CARD_MIN_VH, ((viewportH - e.clientY) / viewportH) * 100),
    );
    drag.lastVh = nextVh;
    setCardSheet({ mode: 'custom', heightVh: nextVh, isDragging: true });
  };

  const handleCardDragEnd = (e) => {
    e.stopPropagation();
    const drag = cardDragRef.current;
    if (!drag.active || drag.pointerId !== e.pointerId) return;
    drag.active = false;
    try {
      if (e.currentTarget.hasPointerCapture?.(e.pointerId)) {
        e.currentTarget.releasePointerCapture(e.pointerId);
      }
    } catch {
      // ignora se o ponteiro já foi liberado
    }

    if (!drag.moved) {
      setCardSheet((prev) =>
        prev.mode === 'peek'
          ? { mode: 'custom', heightVh: LAB_CARD_DEFAULT_VH, isDragging: false }
          : { mode: 'peek', heightVh: LAB_CARD_DEFAULT_VH, isDragging: false },
      );
      return;
    }

    if (drag.lastVh < LAB_CARD_PEEK_SNAP_VH) {
      setCardSheet({ mode: 'peek', heightVh: LAB_CARD_DEFAULT_VH, isDragging: false });
    } else {
      setCardSheet({
        mode: 'custom',
        heightVh: Math.round(drag.lastVh * 10) / 10,
        isDragging: false,
      });
    }
  };

  const handleGuideDragPointerDown = (e) => {
    e.stopPropagation();
    if (typeof window !== 'undefined' && window.innerWidth >= 1024) return;
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    guideDragRef.current = {
      active: true,
      pointerId: e.pointerId,
      startY: e.clientY,
      moved: false,
      lastVh: guideSheet.heightVh,
    };
    e.currentTarget.setPointerCapture?.(e.pointerId);
  };

  const handleGuideDragPointerMove = (e) => {
    e.stopPropagation();
    const drag = guideDragRef.current;
    if (!drag.active || drag.pointerId !== e.pointerId) return;
    const deltaY = e.clientY - drag.startY;
    if (!drag.moved && Math.abs(deltaY) < 6) return;
    drag.moved = true;
    const viewportH = Math.max(window.innerHeight || 1, 1);
    const nextVh = Math.min(
      LAB_GUIDE_MAX_VH,
      Math.max(LAB_GUIDE_MIN_VH, ((viewportH - e.clientY) / viewportH) * 100),
    );
    drag.lastVh = nextVh;
    setGuideSheet({ heightVh: nextVh, isDragging: true });
  };

  const handleGuideDragEnd = (e) => {
    e.stopPropagation();
    const drag = guideDragRef.current;
    if (!drag.active || drag.pointerId !== e.pointerId) return;
    drag.active = false;
    try {
      if (e.currentTarget.hasPointerCapture?.(e.pointerId)) {
        e.currentTarget.releasePointerCapture(e.pointerId);
      }
    } catch {
      // ignora se o ponteiro já foi liberado
    }

    if (!drag.moved) {
      setGuideSheet((prev) => ({
        heightVh: prev.heightVh >= 68 ? LAB_GUIDE_DEFAULT_VH : LAB_GUIDE_EXPANDED_VH,
        isDragging: false,
      }));
      return;
    }

    if (drag.lastVh < LAB_GUIDE_COLLAPSE_VH) {
      setGuideSheet({ heightVh: LAB_GUIDE_DEFAULT_VH, isDragging: false });
      setDrawerCollapsed(true);
    } else {
      setGuideSheet({ heightVh: Math.round(drag.lastVh * 10) / 10, isDragging: false });
    }
  };

  const groups = useMemo(() => {
    if (guide?.groups?.length > 0) return guide.groups;
    const legacyPins = specimen.pins ?? [];
    return [
      {
        id: 'mapped-structures',
        title: { pt: 'Estruturas mapeadas', en: 'Mapped structures', la: 'Structurae notatae' },
        items: legacyPins.map((p) => ({
          ...p,
          groupId: 'mapped-structures',
          hasPin: Boolean(p.pin || p.pin2d || p.position),
        })),
      },
    ];
  }, [guide, specimen.pins]);

  const [expandedState, setExpandedState] = useState(() => ({
    specimenId: specimen.id,
    ids: new Set(groups[0]?.id ? [groups[0].id] : []),
  }));

  const expandedGroups = useMemo(() => {
    if (expandedState.specimenId === specimen.id) return expandedState.ids;
    return new Set(groups[0]?.id ? [groups[0].id] : []);
  }, [expandedState, specimen.id, groups]);

  // Seleção vinda de fora do roteiro (busca do topo ou pin 3D): abre o grupo do pin.
  // Ao entrar na peça já com um pin, abre só o grupo dele.
  const [revealed, setRevealed] = useState({ specimenId: null, id: null });
  if (revealed.specimenId !== specimen.id || revealed.id !== selectedId) {
    setRevealed({ specimenId: specimen.id, id: selectedId });
    const groupId = specimen.pins?.find((pin) => pin.id === selectedId)?.groupId;
    if (groupId) {
      const kept = revealed.specimenId === specimen.id ? expandedGroups : [];
      setExpandedState({ specimenId: specimen.id, ids: new Set([...kept, groupId]) });
      // No celular, roteiro e ficha ocupam o mesmo lugar no rodapé
      if (window.innerWidth < 1024) setDrawerCollapsed(true);
    }
  }

  const allItems = useMemo(() => groups.flatMap((g) => g.items ?? []), [groups]);
  const title = getSpecimenTitle(specimen, uiLanguage);
  const typeLabel = getSpecimenType(specimen, uiLanguage);
  const selectedItem = allItems.find((item) => item.id === selectedId) ?? null;
  const hasMultipleGroups = groups.length > 1;

  const normalizedQuery = normalizeFilter(filterQuery);
  const filteredGroups = useMemo(() => {
    if (!normalizedQuery) return groups;
    return groups
      .map((group) => {
        const groupTitle = getLocalizedText(group.title, uiLanguage) || group.id;
        const groupMatches = normalizeFilter(groupTitle).includes(normalizedQuery);
        const matchingItems = groupMatches
          ? group.items
          : (group.items ?? []).filter((item) => {
              const hay = normalizeFilter(
                [
                  item.names?.pt,
                  item.names?.en,
                  item.names?.la,
                  getLocalizedText(item.summary, 'pt'),
                  getLocalizedText(item.summary, 'en'),
                  getLocalizedText(item.function, 'pt'),
                  getLocalizedText(item.function, 'en'),
                ].join(' '),
              );
              return hay.includes(normalizedQuery);
            });
        return matchingItems.length > 0 ? { ...group, items: matchingItems } : null;
      })
      .filter(Boolean);
  }, [groups, normalizedQuery, uiLanguage]);

  const effectiveActiveGroupId = activeGroupId ?? groups[0]?.id ?? null;

  const isGroupExpanded = (groupId) => {
    if (normalizedQuery) return true;
    if (!hasMultipleGroups) return true;
    return expandedGroups.has(groupId);
  };

  const allGroupsExpanded =
    hasMultipleGroups && groups.every((group) => expandedGroups.has(group.id));

  const toggleAllGroups = () => {
    setExpandedState({
      specimenId: specimen.id,
      ids: allGroupsExpanded ? new Set() : new Set(groups.map((g) => g.id)),
    });
  };

  const toggleGroup = (groupId) => {
    const next = new Set(expandedGroups);
    const willExpand = !next.has(groupId);
    if (willExpand) {
      next.add(groupId);
    } else {
      next.delete(groupId);
    }
    setExpandedState({ specimenId: specimen.id, ids: next });
    if (willExpand) {
      onChangeActiveGroup?.(groupId);
    }
  };

  const clinicalBullets = useMemo(
    () => extractClinicalBullets(selectedItem, uiLanguage),
    [selectedItem, uiLanguage],
  );
  const secondaryNames = useMemo(
    () => (selectedItem ? getSecondaryNames(selectedItem.names, anatomyLanguage) : []),
    [anatomyLanguage, selectedItem],
  );
  const selectedLabel = selectedItem
    ? getAnatomyName(selectedItem, anatomyLanguage) || selectedItem.id
    : '';
  const selectedGroup = selectedItem
    ? groups.find((g) => g.id === selectedItem.groupId)
    : null;
  const selectedGroupTitle = selectedGroup
    ? getLocalizedText(selectedGroup.title, uiLanguage)
    : '';
  const selectedSummary = getLocalizedText(selectedItem?.summary, uiLanguage);
  const selectedFunction = getLocalizedText(selectedItem?.function, uiLanguage);
  const selectedRelations = getLocalizedText(selectedItem?.relations, uiLanguage);
  const selectedVascularization = getLocalizedText(
    selectedItem?.vascularization ?? selectedItem?.bloodSupply,
    uiLanguage,
  );
  const selectedInnervation = getLocalizedText(selectedItem?.innervation, uiLanguage);

  const showLabFunctionInHighlight =
    Boolean(selectedFunction) &&
    normalizeFilter(selectedFunction) !== normalizeFilter(selectedSummary);

  const availableCardSectionIds = [];
  if (selectedRelations) availableCardSectionIds.push('relations');
  if (selectedVascularization || selectedInnervation) {
    availableCardSectionIds.push('vascular_innervation');
  }
  if (clinicalBullets.length > 0) availableCardSectionIds.push('clinical');

  const allCardSectionsOpen =
    availableCardSectionIds.length > 0 &&
    availableCardSectionIds.every((id) => openCardSections.has(id));

  const toggleCardSection = (sectionId) => {
    setOpenCardSections((prev) => {
      const next = new Set(prev);
      if (next.has(sectionId)) next.delete(sectionId);
      else next.add(sectionId);
      return next;
    });
  };

  const toggleAllCardSections = () => {
    setOpenCardSections(allCardSectionsOpen ? new Set() : new Set(availableCardSectionIds));
  };

  // Quando o Tutor IA está aberto no desktop, recolhemos visualmente o roteiro à esquerda
  // para evitar sobreposição e manter o centro da peça 3D completamente livre.
  const isCollapsed = drawerCollapsed || tutorOpen;

  return (
    <>
      {/* Painel esquerdo retrátil: Roteiro da peça */}
      {isCollapsed ? (
        <div className="pointer-events-auto fixed left-3 top-[4.5rem] z-20 flex flex-wrap items-center gap-1.5 max-md:peer-data-[search-open=true]/topbar:invisible sm:left-4">
          <button
            type="button"
            onClick={onBackToCatalog}
            title={t.labBackToCatalogTooltip}
            className="flex h-9 items-center gap-1.5 rounded-full border border-white/12 bg-zinc-900/92 px-3 text-xs font-medium text-zinc-100 shadow-lg transition hover:border-white/30 hover:text-white"
          >
            <ArrowLeft className="h-3.5 w-3.5 shrink-0" />
            <span className="hidden sm:inline">{t.labHeading}</span>
          </button>

          {!tutorOpen && (
            <button
              type="button"
              onClick={() => {
                if (typeof window !== 'undefined' && window.innerWidth < 1024 && selectedItem) {
                  onCloseSelection?.();
                }
                setDrawerCollapsed(false);
              }}
              className="flex h-9 items-center gap-1.5 rounded-full border border-white/15 bg-zinc-900/92 px-3 text-xs font-semibold text-zinc-100 shadow-lg transition hover:border-white/30 hover:text-white"
            >
              <ListTree className="h-3.5 w-3.5 shrink-0 text-amber-300" />
              <span>{t.labGuideButton}</span>
              <span className="rounded-full bg-white/10 px-1.5 py-0.5 text-[10px] tabular-nums text-zinc-300">
                {allItems.length}
              </span>
            </button>
          )}

          {!tutorOpen && (
            <button
              type="button"
              onClick={onOpenTutor}
              className="flex h-9 items-center gap-1.5 rounded-full border border-white/12 bg-zinc-900/92 px-3 text-xs font-semibold text-zinc-100 shadow-lg transition hover:border-white/30 hover:text-white"
            >
              <Bot className="h-3.5 w-3.5 shrink-0 text-zinc-300" />
              <span>{t.aiTutorButton}</span>
            </button>
          )}

          {onResetCamera && (
            <button
              type="button"
              onClick={onResetCamera}
              title={t.labCenterSpecimenTooltip}
              aria-label={t.labCenterSpecimenTooltip}
              className="flex h-9 w-9 items-center justify-center rounded-full border border-white/12 bg-zinc-900/92 text-zinc-300 shadow-lg transition hover:border-white/30 hover:text-white"
            >
              <RotateCcw className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
      ) : (
        <section
          aria-label={title}
          style={{ '--lab-guide-h': `${guideSheet.heightVh}dvh` }}
          className={`pointer-events-auto fixed inset-x-3 bottom-[max(0.75rem,env(safe-area-inset-bottom))] z-40 flex h-[var(--lab-guide-h)] max-h-[78dvh] flex-col rounded-2xl border border-white/12 bg-zinc-900/96 p-3 pt-1.5 text-zinc-100 shadow-2xl lg:inset-x-auto lg:bottom-auto lg:left-4 lg:top-[4.5rem] lg:z-20 lg:h-auto lg:max-h-[calc(100dvh-5.75rem)] lg:w-[264px] lg:bg-zinc-900/92 lg:pt-3 ${
            guideSheet.isDragging ? 'transition-none' : 'transition-[height,max-height] duration-200 ease-out'
          }`}
        >
          {/* Alça superior arrastável do roteiro (< lg) */}
          <div
            role="slider"
            tabIndex={0}
            aria-label={t.studyResizeAria}
            aria-orientation="vertical"
            aria-valuemin={LAB_GUIDE_MIN_VH}
            aria-valuemax={LAB_GUIDE_MAX_VH}
            aria-valuenow={Math.round(guideSheet.heightVh)}
            onPointerDown={handleGuideDragPointerDown}
            onPointerMove={handleGuideDragPointerMove}
            onPointerUp={handleGuideDragEnd}
            onPointerCancel={handleGuideDragEnd}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                setGuideSheet((prev) => ({
                  heightVh: prev.heightVh >= 68 ? LAB_GUIDE_DEFAULT_VH : LAB_GUIDE_EXPANDED_VH,
                  isDragging: false,
                }));
              }
            }}
            className="mb-1 flex w-full shrink-0 cursor-ns-resize touch-none select-none items-center justify-center py-1 lg:hidden"
          >
            <span className="h-1 w-10 rounded-full bg-white/25" />
          </div>
          {/* Barra superior compacta */}
          <div className="mb-2.5 flex items-center justify-between gap-1.5">
            <button
              type="button"
              onClick={onBackToCatalog}
              className="flex h-7 items-center gap-1 rounded-full border border-white/10 bg-zinc-950/75 px-2.5 text-[11px] font-medium text-zinc-200 transition hover:border-white/25 hover:text-white"
            >
              <ArrowLeft className="h-3 w-3 shrink-0" />
              <span>{t.labHeading}</span>
            </button>

            <div className="flex items-center gap-1">
              {onResetCamera && (
                <button
                  type="button"
                  onClick={onResetCamera}
                  title={t.labCenterSpecimenTooltip}
                  aria-label={t.labCenterSpecimenTooltip}
                  className="flex h-7 w-7 items-center justify-center rounded-full border border-white/10 bg-zinc-950/70 text-zinc-400 transition hover:border-white/25 hover:text-white"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                </button>
              )}
              <button
                type="button"
                onClick={() => setDrawerCollapsed(true)}
                title={t.labCollapseGuideTooltip}
                aria-label={t.labCollapseGuideTooltip}
                className="flex h-7 w-7 items-center justify-center rounded-full border border-white/10 bg-zinc-950/70 text-zinc-400 transition hover:border-white/25 hover:text-white"
              >
                <PanelLeftClose className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>

          {/* Identificação enxuta da peça */}
          <div className="mb-2.5 border-b border-white/8 pb-2.5">
            <div className="flex items-center gap-1.5 text-[10px] font-medium uppercase tracking-wider text-zinc-400">
              <Microscope className="h-3 w-3 shrink-0 text-zinc-500" />
              <span className="truncate">
                {getLabRegionLabel(specimen.region, uiLanguage)}
                {typeLabel ? ` · ${typeLabel}` : ''}
              </span>
            </div>
            <h2 className="mt-0.5 text-[13px] font-semibold leading-snug text-zinc-50">{title}</h2>
          </div>

          {/* Ação rápida do Tutor IA */}
          <button
            type="button"
            onClick={onOpenTutor}
            className="mb-2.5 flex w-full items-center justify-center gap-1.5 rounded-xl border border-white/12 bg-white/[0.06] px-3 py-1.5 text-xs font-semibold text-zinc-100 transition hover:border-white/25 hover:bg-white/[0.11] hover:text-white"
          >
            <Bot className="h-3.5 w-3.5 shrink-0 text-amber-300" />
            <span>{t.labStudyWithTutor}</span>
          </button>

          {/* Controle de pins no 3D + busca compacta */}
          <div className="mb-2 space-y-1.5">
            <div className="flex items-center justify-between gap-1.5">
              <span className="text-[10px] font-medium uppercase tracking-wider text-zinc-500">
                {t.labPinsLabel}
              </span>
              <div className="flex items-center gap-0.5 rounded-lg border border-white/10 bg-zinc-950/75 p-0.5">
                {PIN_VISIBILITY_IDS.map((optId) => {
                  const active = pinVisibilityMode === optId;
                  return (
                    <button
                      key={optId}
                      type="button"
                      onClick={() => onChangePinVisibilityMode?.(optId)}
                      className={`rounded-md px-2 py-0.5 text-[10px] font-medium transition ${
                        active
                          ? 'bg-white/15 text-white'
                          : 'text-zinc-400 hover:text-zinc-200'
                      }`}
                    >
                      {t.labPinModes[optId]}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="relative">
              <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3 w-3 -translate-y-1/2 text-zinc-500" />
              <input
                type="text"
                value={filterQuery}
                onChange={(e) => setFilterQuery(e.target.value)}
                placeholder={t.labFilterGuidePlaceholder}
                aria-label={t.labFilterGuideAria}
                className="w-full rounded-lg border border-white/10 bg-zinc-950/70 py-1.5 pl-7 pr-6 text-[11px] text-zinc-100 placeholder:text-zinc-500 focus:border-white/25 focus:outline-none"
              />
              {filterQuery && (
                <button
                  type="button"
                  onClick={() => setFilterQuery('')}
                  aria-label={t.labClearFilterAria}
                  className="absolute right-1.5 top-1/2 -translate-y-1/2 rounded p-0.5 text-zinc-400 hover:text-white"
                >
                  <X className="h-3 w-3" />
                </button>
              )}
            </div>
            {hasMultipleGroups && !normalizedQuery && (
              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={toggleAllGroups}
                  className="text-[10px] font-medium text-zinc-400 transition hover:text-zinc-100"
                >
                  {allGroupsExpanded ? t.labCollapseAllGroups : t.labExpandAllGroups}
                </button>
              </div>
            )}
          </div>
          <div className="custom-scrollbar min-h-0 flex-1 space-y-1.5 overflow-y-auto pr-0.5">
            {filteredGroups.length === 0 ? (
              <p className="py-4 text-center text-[11px] text-zinc-500">
                {t.noResults}
              </p>
            ) : (
              filteredGroups.map((group) => {
                const expanded = isGroupExpanded(group.id);
                const groupTitle = getLocalizedText(group.title, uiLanguage) || group.id;
                const isActiveGroup = group.id === effectiveActiveGroupId;

                return (
                  <div
                    key={group.id}
                    className="overflow-hidden rounded-xl border border-white/8 bg-zinc-950/45"
                  >
                    {hasMultipleGroups && (
                      <button
                        type="button"
                        onClick={() => toggleGroup(group.id)}
                        aria-expanded={expanded}
                        className={`flex w-full items-center justify-between gap-2 px-2.5 py-2 text-left text-[11px] font-semibold transition ${
                          isActiveGroup && expanded
                            ? 'bg-white/[0.06] text-white'
                            : 'text-zinc-300 hover:bg-white/[0.04] hover:text-white'
                        }`}
                      >
                        <span className="flex min-w-0 items-center gap-1.5">
                          {expanded ? (
                            <ChevronDown className="h-3 w-3 shrink-0 text-zinc-400" />
                          ) : (
                            <ChevronRight className="h-3 w-3 shrink-0 text-zinc-500" />
                          )}
                          <span className="truncate">{groupTitle}</span>
                        </span>
                        <span className="shrink-0 text-[10px] font-normal tabular-nums text-zinc-500">
                          {group.items.length}
                        </span>
                      </button>
                    )}

                    {expanded && (
                      <div
                        className={`space-y-0.5 ${
                          hasMultipleGroups ? 'border-t border-white/6 p-1' : 'p-1'
                        }`}
                      >
                        {group.items.map((item) => {
                          const isSelected = selectedId === item.id;
                          const label = getAnatomyName(item, anatomyLanguage) || item.id;

                          return (
                            <button
                              key={item.id}
                              type="button"
                              onClick={() => {
                                if (group.id) onChangeActiveGroup?.(group.id);
                                if (typeof window !== 'undefined' && window.innerWidth < 1024) {
                                  setDrawerCollapsed(true);
                                }
                                onSelectPin(item);
                              }}
                              className={`flex w-full items-center gap-2 rounded-lg px-2 py-1.5 text-left text-[11px] transition ${
                                isSelected
                                  ? 'bg-amber-300/15 font-semibold text-amber-100 ring-1 ring-amber-300/35'
                                  : item.hasPin
                                    ? 'text-zinc-200 hover:bg-white/[0.06] hover:text-white'
                                    : 'text-zinc-400 hover:bg-white/[0.04] hover:text-zinc-200'
                              }`}
                            >
                              {item.hasPin ? (
                                <span
                                  className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-[10px] font-bold tabular-nums ${
                                    isSelected
                                      ? 'bg-amber-300 text-zinc-950'
                                      : 'bg-white/10 text-zinc-300'
                                  }`}
                                >
                                  {item.number ?? <MapPin className="h-2.5 w-2.5" />}
                                </span>
                              ) : (
                                <span className="flex h-5 w-5 shrink-0 items-center justify-center text-zinc-500">
                                  <FileText className="h-3 w-3" />
                                </span>
                              )}
                              <span className="min-w-0 flex-1 truncate">{label}</span>
                              {!item.hasPin && (
                                <span className="shrink-0 rounded border border-white/10 bg-white/[0.04] px-1.5 py-0.5 text-[9px] font-medium text-zinc-400">
                                  {t.labNoPinBadge}
                                </span>
                              )}
                            </button>
                          );
                        })}
                      </div>
                    )}
                  </div>
                );
              })
            )}
          </div>

          {/* Créditos discretos */}
          {specimen.credits && (
            <div className="mt-2 flex items-center justify-between gap-2 border-t border-white/8 pt-2 text-[10px] text-zinc-500">
              <span className="truncate">
                {specimen.credits.author} · {specimen.credits.license}
              </span>
              {specimen.credits.url && (
                <a
                  href={specimen.credits.url}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex shrink-0 items-center gap-0.5 text-zinc-400 underline decoration-white/20 transition hover:text-zinc-200"
                >
                  <span>{t.labSourceLink}</span>
                  <ExternalLink className="h-2.5 w-2.5" />
                </a>
              )}
            </div>
          )}
        </section>
      )}

      {/* Card flutuante compacto à direita (Desktop) / Sheet peek + arraste livre (Mobile): Ficha da estrutura selecionada */}
      {selectedItem && (
        <aside
          aria-label={selectedLabel}
          style={{ '--lab-card-h': `${cardActiveVh}dvh` }}
          className={`pointer-events-auto fixed inset-x-3 bottom-[max(0.75rem,env(safe-area-inset-bottom))] z-40 flex flex-col overflow-hidden rounded-2xl border border-white/12 bg-zinc-900/96 text-zinc-100 shadow-2xl lg:inset-x-auto lg:bottom-auto lg:right-4 lg:top-[4.5rem] lg:z-20 lg:h-auto lg:max-h-[calc(100dvh-6rem)] lg:w-[320px] lg:bg-zinc-900/94 ${
            cardSheet.isDragging
              ? 'transition-none'
              : 'transition-[height,max-height] duration-200 ease-out'
          } ${
            isCardPeek && !cardSheet.isDragging
              ? 'max-h-[4.5rem]'
              : 'h-[var(--lab-card-h)] max-h-[76dvh]'
          }`}
        >
          {/* Alça superior arrastável com arraste livre real (< lg) */}
          <div
            role="slider"
            tabIndex={0}
            aria-label={t.studyResizeAria}
            aria-orientation="vertical"
            aria-valuemin={LAB_CARD_MIN_VH}
            aria-valuemax={LAB_CARD_MAX_VH}
            aria-valuenow={isCardPeek ? LAB_CARD_MIN_VH : Math.round(cardActiveVh)}
            onPointerDown={handleCardDragPointerDown}
            onPointerMove={handleCardDragPointerMove}
            onPointerUp={handleCardDragEnd}
            onPointerCancel={handleCardDragEnd}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                setCardSheet((prev) =>
                  prev.mode === 'peek'
                    ? { mode: 'custom', heightVh: LAB_CARD_DEFAULT_VH, isDragging: false }
                    : { mode: 'peek', heightVh: LAB_CARD_DEFAULT_VH, isDragging: false },
                );
              }
            }}
            className="flex w-full shrink-0 cursor-ns-resize touch-none select-none items-center justify-center pt-2 pb-1 lg:hidden"
          >
            <span className="h-1 w-10 rounded-full bg-white/25" />
          </div>

          {/* Linha compacta no modo peek (< lg) */}
          {isCardPeek && !cardSheet.isDragging && (
            <div className="flex items-center justify-between gap-1.5 px-3 pb-2.5 pt-0.5 lg:hidden">
              <button
                type="button"
                onClick={() =>
                  setCardSheet({ mode: 'custom', heightVh: LAB_CARD_DEFAULT_VH, isDragging: false })
                }
                className="flex min-w-0 flex-1 items-center gap-1.5 text-left"
              >
                {selectedItem.hasPin && selectedItem.number != null ? (
                  <span className="inline-flex h-5 min-w-5 shrink-0 items-center justify-center rounded-full bg-amber-300 px-1.5 text-[10px] font-bold tabular-nums text-zinc-950">
                    #{selectedItem.number}
                  </span>
                ) : (
                  <span className="inline-flex shrink-0 items-center gap-1 rounded-full border border-amber-400/30 bg-amber-400/10 px-1.5 py-0.5 text-[9px] font-semibold uppercase tracking-wide text-amber-200">
                    <FileText className="h-2.5 w-2.5 shrink-0 text-amber-300" />
                    <span>{t.labNoPinBadge}</span>
                  </span>
                )}
                <span className="min-w-0 flex-1 truncate text-xs font-semibold text-white">
                  {selectedLabel}
                </span>
              </button>

              <div className="flex shrink-0 items-center gap-1">
                <button
                  type="button"
                  onClick={onOpenTutor}
                  aria-label={t.aiTutorButton}
                  title={t.labAskTutorPoint}
                  className="flex h-7 w-7 items-center justify-center rounded-lg border border-white/10 bg-white/[0.04] text-amber-300 transition hover:bg-white/10 hover:text-amber-200"
                >
                  <Bot className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setCardSheet({ mode: 'custom', heightVh: LAB_CARD_DEFAULT_VH, isDragging: false })
                  }
                  aria-label={t.studyExpandAria}
                  title={t.studyExpandAria}
                  className="flex h-7 w-7 items-center justify-center rounded-lg text-zinc-300 transition hover:bg-white/10 hover:text-white"
                >
                  <ChevronUp className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={onCloseSelection}
                  aria-label={t.labCloseCardAria}
                  title={t.labCloseCardAria}
                  className="flex h-7 w-7 items-center justify-center rounded-lg text-zinc-400 transition hover:bg-white/10 hover:text-white"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>
          )}

          {/* Cabeçalho completo da ficha (sempre no Desktop lg:, e quando expandido/arrastando no < lg) */}
          <div
            className={`${
              isCardPeek && !cardSheet.isDragging ? 'hidden lg:flex' : 'flex'
            } shrink-0 items-start justify-between gap-2 border-b border-white/10 px-4 py-2.5 lg:py-3`}
          >
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-1.5">
                {selectedItem.hasPin && selectedItem.number != null ? (
                  <span className="inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-amber-300 px-1.5 text-[10px] font-bold tabular-nums text-zinc-950">
                    #{selectedItem.number}
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 rounded-full border border-amber-400/30 bg-amber-400/10 px-2 py-0.5 text-[9px] font-semibold uppercase tracking-wide text-amber-200">
                    <FileText className="h-2.5 w-2.5 shrink-0 text-amber-300" />
                    <span>{t.labNoPinBadge}</span>
                  </span>
                )}
                {selectedGroupTitle && (
                  <span className="truncate text-[10px] font-medium uppercase tracking-wider text-zinc-400">
                    {selectedGroupTitle}
                  </span>
                )}
              </div>
              <h3 className="mt-1 text-sm font-semibold leading-snug text-white">
                {selectedLabel}
              </h3>
              {secondaryNames.length > 0 && (
                <div className="mt-1 flex flex-wrap gap-x-2.5 gap-y-0.5 text-[11px] text-zinc-400">
                  {secondaryNames.map((entry) => (
                    <span key={entry.code} className={entry.isLatin ? 'italic' : ''}>
                      <span className="mr-1 text-[9px] font-semibold uppercase not-italic text-zinc-500">
                        {entry.code}
                      </span>
                      {entry.text}
                    </span>
                  ))}
                </div>
              )}
            </div>

            <div className="flex shrink-0 items-center gap-1">
              <button
                type="button"
                onClick={() =>
                  setCardSheet({ mode: 'peek', heightVh: LAB_CARD_DEFAULT_VH, isDragging: false })
                }
                aria-label={t.studyMinimizeAria}
                title={t.studyMinimizeTooltip}
                className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-zinc-400 transition hover:bg-white/10 hover:text-white lg:hidden"
              >
                <ChevronDown className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={onCloseSelection}
                aria-label={t.labCloseCardAria}
                title={t.labCloseCardAria}
                className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-zinc-400 transition hover:bg-white/10 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>

          {/* Corpo enxuto com rolagem limpa */}
          <div
            className={`custom-scrollbar min-h-0 flex-1 space-y-3 overflow-y-auto px-4 py-3 text-xs leading-relaxed ${
              isCardPeek && !cardSheet.isDragging ? 'hidden lg:block' : 'block'
            }`}
          >
            {!selectedItem.hasPin && (
              <p className="rounded-xl border border-amber-400/25 bg-amber-400/10 px-2.5 py-2 text-[11px] leading-snug text-amber-100">
                {t.labNoPinNotice}
              </p>
            )}

            {/* Camada 1: Bloco-destaque único ("Onde está / O que faz") */}
            {(selectedSummary || showLabFunctionInHighlight) && (
              <div className="rounded-xl border border-white/10 bg-white/[0.04] p-3">
                <p className="text-[10px] font-semibold uppercase tracking-wider text-zinc-400">
                  {t.labWhereWhatHeader}
                </p>
                {selectedSummary && (
                  <p className="mt-1.5 text-xs font-medium leading-snug text-zinc-100">
                    {selectedSummary}
                  </p>
                )}
                {showLabFunctionInHighlight && (
                  <p
                    className={`text-xs leading-relaxed text-zinc-300 ${
                      selectedSummary ? 'mt-1.5' : 'mt-1'
                    }`}
                  >
                    {selectedFunction}
                  </p>
                )}
              </div>
            )}

            {/* Camada 2: Aprofundamento em accordions recolhidos por padrão */}
            {availableCardSectionIds.length > 0 && (
              <div className="space-y-1.5">
                <div className="flex items-center justify-between gap-2 px-0.5">
                  <span className="text-[10px] font-semibold uppercase tracking-wider text-zinc-500">
                    {t.detailDeepDiveHeader}
                  </span>
                  <button
                    type="button"
                    onClick={toggleAllCardSections}
                    className="text-[10px] font-medium text-zinc-400 transition hover:text-zinc-100"
                  >
                    {allCardSectionsOpen ? t.labCollapseAllGroups : t.labExpandAllGroups}
                  </button>
                </div>

                {selectedRelations && (
                  <div className="overflow-hidden rounded-xl border border-white/8 bg-white/[0.02]">
                    <button
                      type="button"
                      onClick={() => toggleCardSection('relations')}
                      aria-expanded={openCardSections.has('relations')}
                      className="flex w-full items-center justify-between gap-2 px-3 py-2 text-left text-xs font-medium text-zinc-200 transition hover:bg-white/[0.04] hover:text-white"
                    >
                      <span className="flex min-w-0 items-center gap-1.5">
                        {openCardSections.has('relations') ? (
                          <ChevronDown className="h-3.5 w-3.5 shrink-0 text-zinc-400" />
                        ) : (
                          <ChevronRight className="h-3.5 w-3.5 shrink-0 text-zinc-500" />
                        )}
                        <span className="truncate">{t.detailRelations}</span>
                      </span>
                    </button>
                    {openCardSections.has('relations') && (
                      <div className="border-t border-white/6 px-3 py-2.5 text-xs leading-relaxed text-zinc-300">
                        {selectedRelations}
                      </div>
                    )}
                  </div>
                )}

                {(selectedVascularization || selectedInnervation) && (
                  <div className="overflow-hidden rounded-xl border border-white/8 bg-white/[0.02]">
                    <button
                      type="button"
                      onClick={() => toggleCardSection('vascular_innervation')}
                      aria-expanded={openCardSections.has('vascular_innervation')}
                      className="flex w-full items-center justify-between gap-2 px-3 py-2 text-left text-xs font-medium text-zinc-200 transition hover:bg-white/[0.04] hover:text-white"
                    >
                      <span className="flex min-w-0 items-center gap-1.5">
                        {openCardSections.has('vascular_innervation') ? (
                          <ChevronDown className="h-3.5 w-3.5 shrink-0 text-zinc-400" />
                        ) : (
                          <ChevronRight className="h-3.5 w-3.5 shrink-0 text-zinc-500" />
                        )}
                        <span className="truncate">{t.detailVascularInnervation}</span>
                      </span>
                    </button>
                    {openCardSections.has('vascular_innervation') && (
                      <div className="space-y-2 border-t border-white/6 px-3 py-2.5 text-xs leading-relaxed">
                        {selectedVascularization && (
                          <div>
                            <p className="text-[10px] font-semibold uppercase tracking-wider text-zinc-500">
                              {t.detailBloodSupply}
                            </p>
                            <p className="mt-0.5 text-zinc-200">{selectedVascularization}</p>
                          </div>
                        )}
                        {selectedInnervation && (
                          <div>
                            <p className="text-[10px] font-semibold uppercase tracking-wider text-zinc-500">
                              {t.detailInnervation}
                            </p>
                            <p className="mt-0.5 text-zinc-200">{selectedInnervation}</p>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                )}

                {clinicalBullets.length > 0 && (
                  <div className="overflow-hidden rounded-xl border border-white/8 bg-white/[0.02]">
                    <button
                      type="button"
                      onClick={() => toggleCardSection('clinical')}
                      aria-expanded={openCardSections.has('clinical')}
                      className="flex w-full items-center justify-between gap-2 px-3 py-2 text-left text-xs font-medium text-zinc-200 transition hover:bg-white/[0.04] hover:text-white"
                    >
                      <span className="flex min-w-0 items-center gap-1.5">
                        {openCardSections.has('clinical') ? (
                          <ChevronDown className="h-3.5 w-3.5 shrink-0 text-zinc-400" />
                        ) : (
                          <ChevronRight className="h-3.5 w-3.5 shrink-0 text-zinc-500" />
                        )}
                        <Stethoscope className="h-3.5 w-3.5 shrink-0 text-amber-300/90" />
                        <span className="truncate">{t.labClinicalHeader}</span>
                      </span>
                    </button>
                    {openCardSections.has('clinical') && (
                      <div className="border-t border-white/6 px-3 py-2.5">
                        <ul className="space-y-1.5 text-[11px] leading-relaxed text-zinc-300">
                          {clinicalBullets.map((bullet) => (
                            <li key={bullet} className="flex gap-2">
                              <span className="mt-1.5 h-1 w-1 shrink-0 rounded-full bg-zinc-500" />
                              <span>{bullet}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Rodapé: ação direta para o Tutor IA */}
          <div
            className={`shrink-0 border-t border-white/10 p-2.5 ${
              isCardPeek && !cardSheet.isDragging ? 'hidden lg:block' : 'block'
            }`}
          >
            <button
              type="button"
              onClick={onOpenTutor}
              className="flex w-full items-center justify-center gap-1.5 rounded-xl bg-white px-3 py-2 text-xs font-semibold text-zinc-950 transition hover:bg-zinc-200"
            >
              <Sparkles className="h-3.5 w-3.5 shrink-0" />
              <span>{t.labAskTutorPoint}</span>
            </button>
          </div>
        </aside>
      )}
    </>
  );
}
