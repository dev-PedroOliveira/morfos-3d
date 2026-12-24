import {
  Check,
  Eye,
  EyeOff,
  Info,
  Microscope,
  Search,
  SlidersHorizontal,
  User,
  X,
} from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { LAB_SPECIMENS } from '../../data/labSpecimens';
import { getAnatomyName } from '../../i18n/localeHelpers';
import { translations } from '../../i18n/translations';
import { ORGAN_SUBSYSTEMS } from '../../utils/organSubsystems';
import { buildSearchIndex, searchStructures } from '../../utils/structureSearch';
import { InstallButton } from './InstallButton';

const SYSTEM_DOT_COLOR = {
  skeletal: 'bg-stone-300',
  muscular: 'bg-rose-400',
  vascular: 'bg-red-500',
  nervous: 'bg-yellow-300',
  organs: 'bg-amber-400',
};

const SECTION_ITEMS = [
  { id: 'bones', dot: 'bg-stone-300', requiredGlb: 'skeletal' },
  { id: 'muscles', dot: 'bg-rose-400', requiredGlb: 'muscular' },
  { id: 'vessels', dot: 'bg-red-500', requiredGlb: 'vascular' },
  { id: 'nervous', dot: 'bg-yellow-300', requiredGlb: 'nervous' },
  { id: 'organs', dot: 'bg-amber-400', requiredGlb: 'organs' },
];

export function TopBar({
  appMode = 'whole_body',
  quizActive = false,
  uiLanguage = 'pt',
  anatomyLanguage = 'pt',
  showLatinSubtitle,
  catalog,
  layers,
  activeOrganSubsystem = 'all',
  visibleSystemsCount = 1,
  opacityMenuOpen = false,
  showFascia = false,
  availableGlbs,
  onChangeAppMode,
  onToggleSystem,
  onIsolateSystem,
  onSelectOrganSubsystem,
  onToggleOpacityMenu,
  onCloseOpacityMenu,
  onChangeLayerOpacity,
  onResetLayers,
  onToggleFascia,
  onChangeUiLanguage,
  onChangeAnatomyLanguage,
  onToggleLatinSubtitle,
  onSelectStructure,
  onSelectLabResult,
  onOpenInfo,
}) {
  const t = translations[uiLanguage] ?? translations.pt;
  const [query, setQuery] = useState('');
  const [focused, setFocused] = useState(false);
  const [langMenuOpen, setLangMenuOpen] = useState(false);
  const [mobileSearchOpen, setMobileSearchOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(0);
  const inputRef = useRef(null);
  const activeOptionRef = useRef(null);
  const langMenuRef = useRef(null);
  const opacityMenuRef = useRef(null);
  const anyGlbLoaded = Object.values(availableGlbs).some(Boolean);

  const hasQuery = query.trim().length > 0;
  // O índice só é montado quando alguém começa a buscar
  const searchIndex = useMemo(
    () => (hasQuery ? buildSearchIndex(catalog, undefined, LAB_SPECIMENS) : null),
    [catalog, hasQuery],
  );
  const { results, total, suggestion } = useMemo(
    () =>
      searchIndex
        ? searchStructures(searchIndex, query)
        : { results: [], total: 0, suggestion: null },
    [searchIndex, query],
  );

  const listOpen = focused && hasQuery;
  const highlightedIndex = Math.min(activeIndex, results.length - 1);

  useEffect(() => {
    activeOptionRef.current?.scrollIntoView({ block: 'nearest' });
  }, [highlightedIndex, listOpen]);

  useEffect(() => {
    if (!langMenuOpen) return undefined;
    const handlePointerDown = (event) => {
      if (langMenuRef.current && !langMenuRef.current.contains(event.target)) {
        setLangMenuOpen(false);
      }
    };
    const handleKeyDown = (event) => {
      if (event.key === 'Escape') setLangMenuOpen(false);
    };
    document.addEventListener('mousedown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [langMenuOpen]);

  useEffect(() => {
    if (!opacityMenuOpen) return undefined;
    const handlePointerDown = (event) => {
      if (opacityMenuRef.current && !opacityMenuRef.current.contains(event.target)) {
        onCloseOpacityMenu?.();
      }
    };
    const handleKeyDown = (event) => {
      if (event.key === 'Escape') onCloseOpacityMenu?.();
    };
    document.addEventListener('mousedown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [onCloseOpacityMenu, opacityMenuOpen]);

  const hasNonDefaultOpacity = SECTION_ITEMS.some(({ requiredGlb }) => {
    const state = layers?.[requiredGlb];
    return state?.visible && state.opacity < 0.99;
  });

  const handleSearchKeyDown = (event) => {
    // Não interfere na composição de texto (IME / acentos)
    if (event.nativeEvent.isComposing) return;

    if (event.key === 'Escape') {
      if (query) setQuery('');
      else {
        inputRef.current?.blur();
        setMobileSearchOpen(false);
      }
      setActiveIndex(0);
      return;
    }

    if (!listOpen || results.length === 0) return;

    if (event.key === 'ArrowDown') {
      event.preventDefault();
      setActiveIndex((highlightedIndex + 1) % results.length);
    } else if (event.key === 'ArrowUp') {
      event.preventDefault();
      setActiveIndex((highlightedIndex - 1 + results.length) % results.length);
    } else if (event.key === 'Enter') {
      event.preventDefault();
      handlePick(results[highlightedIndex]);
    }
  };

  const handlePick = ({ item, landmark, specimen, pin }) => {
    if (specimen) onSelectLabResult(specimen, pin);
    else onSelectStructure(item, landmark);
    setQuery('');
    setMobileSearchOpen(false);
    setFocused(false);
    inputRef.current?.blur();
  };

  const isWholeBody = appMode === 'whole_body';
  const showWholeBodyControls = isWholeBody && !quizActive;
  // A busca alcança o corpo inteiro e o Laboratório, então aparece nos dois modos
  const showSearch = !quizActive;

  const modeSwitcher = onChangeAppMode ? (
    <div
      role="tablist"
      aria-label={t.appModeAria}
      className="pointer-events-auto inline-flex h-8 shrink-0 items-center gap-0.5 rounded-full border border-white/12 bg-zinc-900/95 p-0.5 shadow-lg sm:h-9"
    >
      <button
        type="button"
        role="tab"
        aria-selected={isWholeBody}
        onClick={() => onChangeAppMode('whole_body')}
        className={`flex h-full items-center gap-1.5 whitespace-nowrap rounded-full border px-2.5 text-[11px] font-medium transition sm:px-3 sm:text-xs ${
          isWholeBody
            ? 'border-white/15 bg-white/12 text-white'
            : 'border-transparent text-zinc-400 hover:bg-white/6 hover:text-zinc-200'
        }`}
      >
        <User className="h-3.5 w-3.5 shrink-0 max-[420px]:hidden" />
        <span>{t.modeWholeBody}</span>
      </button>
      <button
        type="button"
        role="tab"
        aria-selected={!isWholeBody}
        onClick={() => onChangeAppMode('lab')}
        className={`flex h-full items-center gap-1.5 whitespace-nowrap rounded-full border px-2.5 text-[11px] font-medium transition sm:px-3 sm:text-xs ${
          !isWholeBody
            ? 'border-white/15 bg-white/12 text-white'
            : 'border-transparent text-zinc-400 hover:bg-white/6 hover:text-zinc-200'
        }`}
      >
        <Microscope className="h-3.5 w-3.5 shrink-0 max-[420px]:hidden" />
        <span>{t.modeLab}</span>
      </button>
    </div>
  ) : (
    <div className="hidden md:block" aria-hidden="true" />
  );

  const searchBox = showSearch ? (
    <div className="pointer-events-auto relative min-w-0 flex-1 md:w-full">
      <div className="flex h-9 items-center gap-2 rounded-full border border-white/12 bg-zinc-900/95 px-3 shadow-lg transition focus-within:border-white/30 focus-within:bg-zinc-900">
        <Search className="h-3.5 w-3.5 shrink-0 text-zinc-400" />
        <input
          ref={inputRef}
          type="text"
          value={query}
          onFocus={() => {
            setFocused(true);
            setLangMenuOpen(false);
          }}
          onBlur={() => setFocused(false)}
          onChange={(e) => {
            setQuery(e.target.value);
            setActiveIndex(0);
          }}
          onKeyDown={handleSearchKeyDown}
          role="combobox"
          aria-label={t.searchPlaceholder}
          aria-autocomplete="list"
          aria-expanded={listOpen}
          aria-controls="search-results"
          aria-activedescendant={
            listOpen && results.length > 0 ? `search-option-${highlightedIndex}` : undefined
          }
          placeholder={t.searchPlaceholder}
          className="w-full bg-transparent text-sm text-zinc-100 placeholder:text-zinc-500 focus:outline-none sm:text-xs"
        />
        {query && (
          <button
            type="button"
            onClick={() => setQuery('')}
            aria-label={t.clearSelection}
            className="flex h-6 w-6 items-center justify-center rounded-full text-zinc-400 hover:bg-white/10 hover:text-zinc-200"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        )}
      </div>

      <div
        id="search-results"
        role="listbox"
        aria-hidden={!listOpen}
        className={`custom-scrollbar absolute left-0 right-0 top-full z-40 mt-2 max-h-72 origin-top overflow-y-auto rounded-2xl border border-white/12 bg-zinc-900/98 p-1.5 shadow-2xl transition-all duration-150 ease-out ${
          listOpen
            ? 'pointer-events-auto translate-y-0 scale-100 opacity-100'
            : 'pointer-events-none -translate-y-1.5 scale-[0.98] opacity-0'
        }`}
      >
        {listOpen && results.length > 0 && (suggestion || total > results.length) && (
          <p role="presentation" className="px-3 pb-1.5 pt-1 text-[11px] text-zinc-400">
            {suggestion && <span>{t.searchDidYouMean(suggestion)} </span>}
            {total > results.length && <span>{t.searchCount(results.length, total)}</span>}
          </p>
        )}
        {listOpen && (
          results.length === 0 ? (
            <div className="px-3 py-3 text-center text-xs text-zinc-400">
              <p>{t.noResults}</p>
              <p className="mt-1 text-[11px] text-zinc-500">{t.searchEmptyHint}</p>
            </div>
          ) : (
            results.map(({ item, landmark, specimen, pin }, index) => {
              const primaryName = getAnatomyName(item, anatomyLanguage);
              const showSubLatin =
                showLatinSubtitle &&
                anatomyLanguage !== 'la' &&
                item.names?.la &&
                item.names.la !== primaryName;
              const detail = landmark
                ? t.searchLandmarkHint(getAnatomyName(landmark, anatomyLanguage))
                : pin
                  ? [getAnatomyName(specimen.title, anatomyLanguage), pin.number && `#${pin.number}`]
                      .filter(Boolean)
                      .join(' · ')
                  : specimen
                    ? t.labStructuresCount(specimen.pins?.length ?? 0)
                    : null;
              return (
                <button
                  key={`${specimen ? 'lab' : item.system}:${item.id}`}
                  id={`search-option-${index}`}
                  ref={index === highlightedIndex ? activeOptionRef : null}
                  type="button"
                  role="option"
                  aria-selected={index === highlightedIndex}
                  tabIndex={-1}
                  onMouseMove={() => setActiveIndex(index)}
                  onMouseDown={(e) => {
                    e.preventDefault();
                    handlePick(results[index]);
                  }}
                  className={`flex min-h-[44px] w-full items-center justify-between gap-2 rounded-xl px-3 py-2 text-left transition ${
                    index === highlightedIndex ? 'bg-white/10' : ''
                  }`}
                >
                  <div className="flex min-w-0 items-center gap-2.5">
                    {specimen ? (
                      <Microscope
                        aria-hidden="true"
                        className="-mx-[3px] h-3.5 w-3.5 shrink-0 text-amber-300"
                      />
                    ) : (
                      <span
                        className={`h-2 w-2 shrink-0 rounded-full ${SYSTEM_DOT_COLOR[item.system]}`}
                      />
                    )}
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium text-zinc-100">
                        {primaryName}
                      </p>
                      {detail && (
                        <p className="truncate text-[11px] text-zinc-400">{detail}</p>
                      )}
                      {showSubLatin && (
                        <p className="truncate text-[11px] italic text-zinc-400">
                          {item.names.la}
                        </p>
                      )}
                    </div>
                  </div>
                  <span className="shrink-0 rounded-md bg-white/6 px-2 py-0.5 text-[10px] text-zinc-300">
                    {specimen ? t.modeLab : t.systems[item.system]}
                  </span>
                </button>
              );
            })
          )
        )}
      </div>
    </div>
  ) : (
    <div className="hidden md:block" aria-hidden="true" />
  );

  return (
    <header
      data-search-open={showSearch && mobileSearchOpen}
      // Com um menu aberto, a barra passa à frente dos painéis laterais
      className={`peer/topbar pointer-events-none fixed inset-x-0 top-0 ${langMenuOpen || opacityMenuOpen ? 'z-40' : 'z-30'} flex flex-col gap-1.5 px-3 pb-1 pt-[max(0.5rem,env(safe-area-inset-top))] sm:px-4 sm:pt-2.5`}
    >
      {/* Linha 1: Alternância Corpo Inteiro / Laboratório + Busca (desktop) + Idioma + Info */}
      <div className="flex flex-nowrap items-center justify-between gap-1.5 md:grid md:grid-cols-[max-content_minmax(0,26rem)_max-content] md:items-center md:justify-between md:gap-2 lg:grid-cols-[1fr_minmax(0,26rem)_1fr]">
        <div className="flex min-w-0 items-center justify-start">{modeSwitcher}</div>

        {/* Busca no desktop (no centro) */}
        <div className="hidden md:block">{searchBox}</div>

        {/* Direita: lupa mobile + seletor minimalista de idioma (somente texto) + info */}
        <div className="pointer-events-auto relative flex shrink-0 items-center justify-end gap-1 sm:gap-1.5">
          {showSearch && (
            <button
              type="button"
              onClick={() => {
                setLangMenuOpen(false);
                setMobileSearchOpen((prev) => {
                  const next = !prev;
                  if (next) {
                    requestAnimationFrame(() => inputRef.current?.focus());
                  }
                  return next;
                });
              }}
              aria-expanded={mobileSearchOpen}
              aria-label={t.searchPlaceholder}
              title={t.searchPlaceholder}
              className={`flex h-8 w-8 items-center justify-center rounded-full border shadow-lg transition sm:h-9 sm:w-9 md:hidden ${
                mobileSearchOpen
                  ? 'border-white/25 bg-white/15 text-white'
                  : 'border-white/12 bg-zinc-900/95 text-zinc-300 hover:border-white/25 hover:text-white'
              }`}
            >
              {mobileSearchOpen ? <X className="h-3.5 w-3.5 sm:h-4 sm:w-4" /> : <Search className="h-3.5 w-3.5 sm:h-4 sm:w-4" />}
            </button>
          )}
          <div ref={langMenuRef} className="relative">
            <button
              type="button"
              onClick={() => setLangMenuOpen((prev) => !prev)}
              aria-expanded={langMenuOpen}
              aria-haspopup="menu"
              aria-label={t.languageMenuAria}
              className={`flex h-8 items-center gap-1 rounded-full border px-2 text-[11px] font-semibold uppercase tracking-wide shadow-lg transition sm:h-9 sm:px-3 sm:text-xs ${
                langMenuOpen
                  ? 'border-white/20 bg-white/12 text-white'
                  : 'border-white/12 bg-zinc-900/95 text-zinc-200 hover:border-white/25 hover:text-white'
              }`}
            >
              <span>{uiLanguage}</span>
              {anatomyLanguage !== uiLanguage && (
                <>
                  <span aria-hidden="true" className="text-zinc-500">
                    ·
                  </span>
                  <span className="text-amber-300/90">{anatomyLanguage}</span>
                </>
              )}
              <span aria-hidden="true" className="text-[10px] leading-none text-zinc-400">
                ▾
              </span>
            </button>

            <div
              role="menu"
              aria-hidden={!langMenuOpen}
              className={`absolute right-0 top-full z-40 mt-2 w-64 origin-top-right rounded-2xl border border-white/12 bg-zinc-900/98 p-2 shadow-2xl transition-all duration-150 ease-out ${
                langMenuOpen
                  ? 'pointer-events-auto translate-y-0 scale-100 opacity-100'
                  : 'pointer-events-none -translate-y-1.5 scale-95 opacity-0'
              }`}
            >
              {/* Seletor 1: Idioma da Plataforma (UI) */}
              <div className="mb-1 px-2 pt-0.5 text-[10px] font-semibold uppercase tracking-wider text-zinc-500">
                {t.platformLanguageLabel}
              </div>
              <div className="grid grid-cols-2 gap-1">
                {[
                  { code: 'pt', label: 'Português' },
                  { code: 'en', label: 'English' },
                ].map(({ code, label }) => {
                  const isSelected = uiLanguage === code;
                  return (
                    <button
                      key={code}
                      type="button"
                      role="menuitemradio"
                      aria-checked={isSelected}
                      tabIndex={langMenuOpen ? 0 : -1}
                      onClick={() => onChangeUiLanguage?.(code)}
                      className={`flex min-h-[34px] items-center justify-between rounded-xl border px-2.5 py-1.5 text-left text-xs font-medium transition ${
                        isSelected
                          ? 'border-white/20 bg-white/12 text-white'
                          : 'border-transparent text-zinc-300 hover:bg-white/6 hover:text-white'
                      }`}
                    >
                      <span>{label}</span>
                      {isSelected && <Check className="h-3.5 w-3.5 shrink-0 text-zinc-200" />}
                    </button>
                  );
                })}
              </div>

              <div className="my-2 border-t border-white/10" />

              {/* Seletor 2: Nomenclatura Anatômica */}
              <div className="mb-1 px-2 text-[10px] font-semibold uppercase tracking-wider text-zinc-500">
                {t.anatomyLanguageLabel}
              </div>
              <div className="flex flex-col gap-0.5">
                {[
                  { code: 'pt', label: `${t.languageNames.pt} (PT)` },
                  { code: 'en', label: `${t.languageNames.en} (EN)` },
                  { code: 'la', label: `${t.languageNames.la} (LA)` },
                ].map(({ code, label }) => {
                  const isSelected = anatomyLanguage === code;
                  return (
                    <button
                      key={code}
                      type="button"
                      role="menuitemradio"
                      aria-checked={isSelected}
                      tabIndex={langMenuOpen ? 0 : -1}
                      onClick={() => onChangeAnatomyLanguage?.(code)}
                      className={`flex min-h-[34px] w-full items-center justify-between rounded-xl border px-2.5 py-1.5 text-left text-xs font-medium transition ${
                        isSelected
                          ? 'border-white/20 bg-white/12 text-white'
                          : 'border-transparent text-zinc-300 hover:bg-white/6 hover:text-white'
                      }`}
                    >
                      <span>{label}</span>
                      {isSelected && <Check className="h-3.5 w-3.5 shrink-0 text-amber-300" />}
                    </button>
                  );
                })}
              </div>

              {anatomyLanguage !== 'la' && (
                <>
                  <div className="my-2 border-t border-white/10" />
                  <button
                    type="button"
                    role="switch"
                    aria-checked={showLatinSubtitle}
                    tabIndex={langMenuOpen ? 0 : -1}
                    onClick={onToggleLatinSubtitle}
                    className="flex min-h-[34px] w-full items-center justify-between gap-2 rounded-xl px-2.5 py-1.5 text-left text-xs text-zinc-300 transition hover:bg-white/6 hover:text-white"
                  >
                    <span>{t.showLatinSublabel}</span>
                    <span
                      aria-hidden="true"
                      className={`relative inline-flex h-4 w-7 shrink-0 items-center rounded-full border transition ${
                        showLatinSubtitle
                          ? 'border-white/25 bg-white/25'
                          : 'border-white/12 bg-white/6'
                      }`}
                    >
                      <span
                        className={`inline-block h-2.5 w-2.5 rounded-full bg-white transition-transform ${
                          showLatinSubtitle ? 'translate-x-3.5' : 'translate-x-0.5'
                        }`}
                      />
                    </span>
                  </button>
                </>
              )}
            </div>
          </div>

          <InstallButton language={uiLanguage} />

          <button
            type="button"
            onClick={onOpenInfo}
            title={t.infoModalTitle}
            aria-label={t.infoModalTitle}
            className="flex h-8 w-8 items-center justify-center rounded-full border border-white/12 bg-zinc-900/95 text-zinc-300 shadow-lg transition hover:border-white/25 hover:text-white sm:h-9 sm:w-9"
          >
            <Info className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
          </button>
        </div>
      </div>

      {/* Busca sob demanda no celular/tablet (fora do quiz ativo) */}
      {showSearch && mobileSearchOpen && <div className="md:hidden">{searchBox}</div>}

      {/* Linha 2: Multi-seleção direta de sistemas + popover compacto de Opacidade (md+ apenas; no celular fica no MobileBottomDock) */}
      {showWholeBodyControls && (
        <div className="hidden justify-center md:flex">
          <div ref={opacityMenuRef} className="pointer-events-auto relative max-w-full">
            <div className="no-scrollbar flex max-w-full items-center gap-0.5 overflow-x-auto rounded-full border border-white/12 bg-zinc-900/95 p-0.5 shadow-lg">
              {SECTION_ITEMS.map(({ id, dot, requiredGlb }) => {
                const isActive = Boolean(layers?.[requiredGlb]?.visible);
                const isMissing = anyGlbLoaded && requiredGlb && !availableGlbs[requiredGlb];
                return (
                  <button
                    key={id}
                    type="button"
                    aria-pressed={isActive}
                    title={
                      isMissing
                        ? `${t.viewSections[id]} (${t.systemNotLoadedSuffix})`
                        : t.systemToggleTooltip
                    }
                    onClick={(e) => {
                      // O segundo clique de um duplo clique não liga e desliga a camada de novo
                      if (e.detail < 2) onToggleSystem?.(requiredGlb);
                    }}
                    onDoubleClick={() => onIsolateSystem?.(requiredGlb)}
                    className={`flex min-h-[30px] shrink-0 items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-medium transition sm:px-3 ${
                      isActive
                        ? 'border-white/25 bg-white/15 text-white'
                        : isMissing
                          ? 'border-transparent text-zinc-500 hover:bg-white/5 hover:text-zinc-300'
                          : 'border-transparent text-zinc-400 hover:bg-white/6 hover:text-zinc-200'
                    }`}
                  >
                    <span
                      className={`h-1.5 w-1.5 rounded-full transition-opacity ${dot} ${
                        isActive ? 'opacity-100' : isMissing ? 'opacity-25' : 'opacity-40'
                      }`}
                    />
                    <span>{t.viewSections[id]}</span>
                  </button>
                );
              })}

              {onToggleOpacityMenu && (
                <>
                  <span className="mx-0.5 h-4 w-px shrink-0 bg-white/15" aria-hidden="true" />
                  <button
                    type="button"
                    onClick={onToggleOpacityMenu}
                    aria-expanded={opacityMenuOpen}
                    aria-haspopup="dialog"
                    title={t.opacityAndLayersTitle}
                    className={`flex min-h-[30px] shrink-0 items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-medium transition sm:px-3 ${
                      opacityMenuOpen || hasNonDefaultOpacity
                        ? 'border-white/25 bg-white/15 text-white'
                        : 'border-transparent text-zinc-400 hover:bg-white/6 hover:text-zinc-200'
                    }`}
                  >
                    <SlidersHorizontal className="h-3.5 w-3.5 shrink-0" />
                    <span className="hidden sm:inline">{t.opacityLabel}</span>
                  </button>
                </>
              )}
            </div>

            {/* Popover de Opacidade abaixo do botão; onde cabe, abre para fora do modelo 3D */}
            {onToggleOpacityMenu && (
              <div
                role="dialog"
                aria-label={t.opacityAndLayersTitle}
                aria-hidden={!opacityMenuOpen}
                className={`absolute right-0 top-full z-40 mt-2 w-[324px] origin-top rounded-2xl border border-white/12 bg-zinc-900/98 p-3 shadow-2xl transition-all duration-150 ease-out lg:right-auto lg:left-[calc(100%-6.75rem)] ${
                  opacityMenuOpen
                    ? 'pointer-events-auto translate-y-0 scale-100 opacity-100'
                    : 'pointer-events-none -translate-y-1.5 scale-[0.98] opacity-0'
                }`}
              >
                <div className="mb-2.5 flex items-center justify-between">
                  <span className="text-xs font-semibold tracking-wide text-zinc-100">
                    {t.opacityLabel}
                  </span>
                  <button
                    type="button"
                    tabIndex={opacityMenuOpen ? 0 : -1}
                    onClick={onResetLayers}
                    className="rounded-lg px-2 py-0.5 text-[11px] font-medium text-zinc-400 transition hover:bg-white/8 hover:text-zinc-100"
                  >
                    {t.restoreLayersLabel}
                  </button>
                </div>

                <div className="flex flex-col gap-2">
                  {SECTION_ITEMS.map(({ id, dot, requiredGlb }) => {
                    const state = layers?.[requiredGlb] ?? { visible: false, opacity: 1 };
                    const isVisible = Boolean(state.visible);
                    const isMissing = anyGlbLoaded && !availableGlbs[requiredGlb];
                    const isLastVisible = isVisible && visibleSystemsCount <= 1;

                    return (
                      <div
                        key={requiredGlb}
                        className={`flex items-center gap-2 ${isMissing ? 'opacity-40' : ''}`}
                      >
                        <span
                          className={`h-2 w-2 shrink-0 rounded-full transition-opacity ${dot} ${
                            isVisible ? 'opacity-100' : 'opacity-35'
                          }`}
                        />
                        <span
                          className={`w-[58px] shrink-0 truncate text-xs transition-colors ${
                            isVisible ? 'font-medium text-zinc-100' : 'text-zinc-500'
                          }`}
                        >
                          {t.viewSections[id]}
                        </span>
                        <button
                          type="button"
                          disabled={isMissing}
                          aria-disabled={isLastVisible}
                          tabIndex={opacityMenuOpen ? 0 : -1}
                          onClick={() => onToggleSystem?.(requiredGlb)}
                          aria-label={
                            isVisible
                              ? t.hideSystemAria(t.viewSections[id])
                              : t.showSystemAria(t.viewSections[id])
                          }
                          title={
                            isLastVisible
                              ? t.keepOneSystemVisibleTooltip
                              : isVisible
                                ? t.hideSystemAria(t.viewSections[id])
                                : t.showSystemAria(t.viewSections[id])
                          }
                          className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-md transition ${
                            isLastVisible
                              ? 'cursor-not-allowed text-zinc-500'
                              : isVisible
                                ? 'text-zinc-200 hover:bg-white/10 hover:text-white'
                                : 'text-zinc-500 hover:bg-white/8 hover:text-zinc-300'
                          }`}
                        >
                          {isVisible ? (
                            <Eye className="h-3.5 w-3.5" />
                          ) : (
                            <EyeOff className="h-3.5 w-3.5" />
                          )}
                        </button>
                        <input
                          type="range"
                          min={0.1}
                          max={1}
                          step={0.05}
                          value={state.opacity}
                          disabled={isMissing || !isVisible}
                          tabIndex={opacityMenuOpen && isVisible ? 0 : -1}
                          aria-label={t.systemOpacityAria(t.viewSections[id])}
                          onChange={(e) =>
                            onChangeLayerOpacity?.(requiredGlb, parseFloat(e.target.value))
                          }
                          className={`h-1 w-full min-w-0 flex-1 appearance-none rounded-full bg-zinc-700 accent-white transition-opacity ${
                            isVisible ? 'cursor-pointer opacity-100' : 'cursor-not-allowed opacity-30'
                          }`}
                        />
                        <span
                          className={`w-8 shrink-0 text-right font-mono text-[11px] tabular-nums ${
                            isVisible ? 'text-zinc-200' : 'text-zinc-600'
                          }`}
                        >
                          {Math.round(state.opacity * 100)}%
                        </span>
                        <button
                          type="button"
                          disabled={isMissing || isLastVisible}
                          tabIndex={opacityMenuOpen ? 0 : -1}
                          onClick={() => onIsolateSystem?.(requiredGlb)}
                          aria-label={t.onlyLayerAria(t.viewSections[id])}
                          title={t.onlyLayerAria(t.viewSections[id])}
                          className="min-h-6 shrink-0 whitespace-nowrap rounded-md px-1.5 text-[11px] font-medium text-zinc-300 transition hover:bg-white/10 hover:text-white disabled:text-zinc-600 disabled:hover:bg-transparent"
                        >
                          {t.onlyLayerShort}
                        </button>
                      </div>
                    );
                  })}
                </div>

                {onToggleFascia && (
                  <div className="mt-2.5 border-t border-white/10 pt-2.5">
                    <button
                      type="button"
                      role="switch"
                      aria-checked={showFascia}
                      tabIndex={opacityMenuOpen ? 0 : -1}
                      onClick={onToggleFascia}
                      className="flex w-full items-center justify-between gap-2 rounded-lg px-0.5 py-0.5 text-left text-[11px] text-zinc-300 transition hover:text-white"
                    >
                      <span>{t.showFasciaLabel}</span>
                      <span
                        aria-hidden="true"
                        className={`relative inline-flex h-4 w-7 shrink-0 items-center rounded-full border transition ${
                          showFascia
                            ? 'border-white/25 bg-white/25'
                            : 'border-white/12 bg-white/6'
                        }`}
                      >
                        <span
                          className={`inline-block h-2.5 w-2.5 rounded-full bg-white transition-transform ${
                            showFascia ? 'translate-x-3.5' : 'translate-x-0.5'
                          }`}
                        />
                      </span>
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Sub-barra de sub-sistemas de Órgãos (apenas md+; no celular fica dentro de Camadas) */}
      {showWholeBodyControls && layers?.organs?.visible && onSelectOrganSubsystem && (
        <div className="hidden justify-center md:flex">
          <div
            role="group"
            aria-label={t.organSubsystemsAria}
            className="no-scrollbar pointer-events-auto flex max-w-full items-center gap-0.5 overflow-x-auto rounded-full border border-white/10 bg-zinc-900/92 p-0.5 shadow-lg"
          >
            {ORGAN_SUBSYSTEMS.map(({ id, dot }) => {
              const isSelected = activeOrganSubsystem === id;
              return (
                <button
                  key={id}
                  type="button"
                  aria-pressed={isSelected}
                  onClick={() => onSelectOrganSubsystem(id)}
                  className={`flex min-h-[26px] shrink-0 items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-medium transition ${
                    isSelected
                      ? 'border-amber-300/40 bg-amber-300/18 text-amber-100'
                      : 'border-transparent text-zinc-400 hover:bg-white/6 hover:text-zinc-200'
                  }`}
                >
                  <span
                    className={`h-1.5 w-1.5 rounded-full transition-opacity ${dot} ${
                      isSelected ? 'opacity-100' : 'opacity-45'
                    }`}
                  />
                  <span>{t.organSubsystems[id]}</span>
                </button>
              );
            })}
          </div>
        </div>
      )}
    </header>
  );
}
