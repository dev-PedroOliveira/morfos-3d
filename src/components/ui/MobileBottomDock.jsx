import {
  Bot,
  Eye,
  EyeOff,
  Layers,
  ListChecks,
  RotateCcw,
  Scissors,
  SlidersHorizontal,
  Target,
  X,
} from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { translations } from '../../i18n/translations';
import { ORGAN_SUBSYSTEMS } from '../../utils/organSubsystems';

const SYSTEM_ITEMS = [
  { id: 'bones', dot: 'bg-stone-300', requiredGlb: 'skeletal' },
  { id: 'muscles', dot: 'bg-rose-400', requiredGlb: 'muscular' },
  { id: 'vessels', dot: 'bg-red-500', requiredGlb: 'vascular' },
  { id: 'nervous', dot: 'bg-yellow-300', requiredGlb: 'nervous' },
  { id: 'organs', dot: 'bg-amber-400', requiredGlb: 'organs' },
];

const VIEW_PRESETS = ['front', 'back', 'right', 'left'];

export function MobileBottomDock({
  uiLanguage = 'pt',
  layers,
  activeOrganSubsystem = 'all',
  visibleSystemsCount = 1,
  showFascia = false,
  availableGlbs = {},
  currentSystem,
  explodeMode = 'none',
  explodeIntensity = 0.5,
  cutActive = false,
  multiSelectMode = false,
  selectedCount = 0,
  detachedCount = 0,
  tutorOpen = false,
  quizActive = false,
  onToggleSystem,
  onChangeLayerOpacity,
  onResetLayers,
  onToggleFascia,
  onSelectOrganSubsystem,
  onExplodeSystem,
  onRestoreExploded,
  onChangeExplodeIntensity,
  onToggleMultiSelect,
  onReturnAllDetached,
  onToggleCutPanel,
  canRestart = true,
  onPreset,
  onRestart,
  onIsolateSystem,
  onToggleTutor,
  onToggleQuiz,
}) {
  const t = translations[uiLanguage] ?? translations.pt;
  const [activePopover, setActivePopover] = useState(null); // 'layers' | 'tools' | null
  const containerRef = useRef(null);

  const anyGlbLoaded = Object.values(availableGlbs).some(Boolean);
  const isExploded = explodeMode === 'all';
  const hasToolsActive = isExploded || multiSelectMode || cutActive || detachedCount > 0;
  const intensityPercent = Math.round(explodeIntensity * 100);

  useEffect(() => {
    if (!activePopover) return undefined;
    const handlePointerDown = (event) => {
      if (containerRef.current && !containerRef.current.contains(event.target)) {
        setActivePopover(null);
      }
    };
    const handleKeyDown = (event) => {
      if (event.key === 'Escape') setActivePopover(null);
    };
    document.addEventListener('pointerdown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('pointerdown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [activePopover]);

  return (
    <div
      ref={containerRef}
      className="pointer-events-none fixed inset-x-3 bottom-[max(0.75rem,env(safe-area-inset-bottom))] z-30 flex flex-col gap-2 md:hidden"
    >
      {/* Popover Camadas */}
      {activePopover === 'layers' && (
        <div
          role="dialog"
          aria-label={t.opacityAndLayersTitle}
          className="custom-scrollbar pointer-events-auto max-h-[62dvh] overflow-y-auto rounded-2xl border border-white/12 bg-zinc-900/98 p-3.5 shadow-2xl shadow-black/75"
        >
          <div className="mb-2.5 flex items-center justify-between gap-2">
            <span className="text-xs font-semibold tracking-wide text-zinc-100">
              {t.layersTitle}
            </span>
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={onResetLayers}
                className="rounded-lg px-2 py-1 text-[11px] font-medium text-zinc-400 transition hover:bg-white/8 hover:text-zinc-100"
              >
                {t.restoreLayersLabel}
              </button>
              <button
                type="button"
                onClick={() => setActivePopover(null)}
                aria-label={t.clearSelection}
                className="flex h-7 w-7 items-center justify-center rounded-lg text-zinc-400 transition hover:bg-white/10 hover:text-white"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>

          <div className="flex flex-col gap-2.5">
            {SYSTEM_ITEMS.map(({ id, dot, requiredGlb }) => {
              const state = layers?.[requiredGlb] ?? { visible: false, opacity: 1 };
              const isVisible = Boolean(state.visible);
              const isMissing = anyGlbLoaded && !availableGlbs[requiredGlb];
              const isLastVisible = isVisible && visibleSystemsCount <= 1;

              return (
                <div
                  key={requiredGlb}
                  className={`flex items-center gap-2 ${isMissing ? 'opacity-40' : ''}`}
                >
                  <button
                    type="button"
                    disabled={isMissing}
                    aria-disabled={isLastVisible}
                    onClick={() => onToggleSystem?.(requiredGlb)}
                    aria-pressed={isVisible}
                    aria-label={
                      isVisible
                        ? t.hideSystemAria(t.viewSections[id])
                        : t.showSystemAria(t.viewSections[id])
                    }
                    className={`flex min-h-[30px] w-[106px] shrink-0 items-center gap-1.5 rounded-xl border px-2 py-1 text-left text-xs font-medium transition ${
                      isVisible
                        ? 'border-white/20 bg-white/12 text-white'
                        : 'border-white/8 bg-white/[0.03] text-zinc-400'
                    } ${isLastVisible ? 'opacity-80' : ''}`}
                  >
                    <span
                      className={`h-2 w-2 shrink-0 rounded-full ${dot} ${
                        isVisible ? 'opacity-100' : 'opacity-35'
                      }`}
                    />
                    <span className="min-w-0 flex-1 truncate">{t.viewSections[id]}</span>
                    {isVisible ? (
                      <Eye className="h-3 w-3 shrink-0 text-zinc-300" />
                    ) : (
                      <EyeOff className="h-3 w-3 shrink-0 text-zinc-500" />
                    )}
                  </button>

                  <input
                    type="range"
                    min={0.1}
                    max={1}
                    step={0.05}
                    value={state.opacity}
                    disabled={isMissing || !isVisible}
                    aria-label={t.systemOpacityAria(t.viewSections[id])}
                    onChange={(e) =>
                      onChangeLayerOpacity?.(requiredGlb, parseFloat(e.target.value))
                    }
                    className={`h-1 w-full min-w-0 flex-1 appearance-none rounded-full bg-zinc-700 accent-white ${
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

          {layers?.organs?.visible && onSelectOrganSubsystem && (
            <div className="mt-3 border-t border-white/10 pt-3">
              <p className="mb-1.5 text-[10px] font-semibold uppercase tracking-wider text-zinc-500">
                {t.systems.organs}
              </p>
              <div
                role="group"
                aria-label={t.organSubsystemsAria}
                className="flex flex-wrap gap-1.5"
              >
                {ORGAN_SUBSYSTEMS.map(({ id, dot }) => {
                  const isSelected = activeOrganSubsystem === id;
                  return (
                    <button
                      key={id}
                      type="button"
                      aria-pressed={isSelected}
                      onClick={() => onSelectOrganSubsystem(id)}
                      className={`flex min-h-[28px] items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-medium transition ${
                        isSelected
                          ? 'border-amber-300/40 bg-amber-300/18 text-amber-100'
                          : 'border-white/10 bg-white/[0.03] text-zinc-300 hover:bg-white/8 hover:text-white'
                      }`}
                    >
                      <span
                        className={`h-1.5 w-1.5 rounded-full ${dot} ${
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

          {onToggleFascia && (
            <div className="mt-3 border-t border-white/10 pt-2.5">
              <button
                type="button"
                role="switch"
                aria-checked={showFascia}
                onClick={onToggleFascia}
                className="flex w-full items-center justify-between gap-2 rounded-lg py-0.5 text-left text-xs text-zinc-300 transition hover:text-white"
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

      {/* Popover Ferramentas */}
      {activePopover === 'tools' && (
        <div
          role="dialog"
          aria-label={t.toolsLabel}
          className="pointer-events-auto rounded-2xl border border-white/12 bg-zinc-900/98 p-3.5 shadow-2xl shadow-black/75"
        >
          <div className="mb-2.5 flex items-center justify-between gap-2">
            <span className="text-xs font-semibold tracking-wide text-zinc-100">
              {t.toolsLabel}
            </span>
            <button
              type="button"
              onClick={() => setActivePopover(null)}
              aria-label={t.clearSelection}
              className="flex h-7 w-7 items-center justify-center rounded-lg text-zinc-400 transition hover:bg-white/10 hover:text-white"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>

          {/* Ações principais: Explodir, Multi, Cortar */}
          <div className="grid grid-cols-3 gap-1.5">
            {(currentSystem || isExploded) && (
              <button
                type="button"
                onClick={isExploded ? onRestoreExploded : onExplodeSystem}
                className={`flex min-h-[38px] items-center justify-center gap-1.5 rounded-xl border px-2 py-2 text-xs font-medium transition ${
                  isExploded
                    ? 'border-white/25 bg-white/15 text-white'
                    : 'border-white/10 bg-white/[0.04] text-zinc-200 hover:bg-white/10'
                }`}
              >
                {isExploded ? (
                  <RotateCcw className="h-3.5 w-3.5 shrink-0" />
                ) : (
                  <Layers className="h-3.5 w-3.5 shrink-0" />
                )}
                <span className="truncate">
                  {isExploded ? t.restoreExplodedLabel : t.separateShort}
                </span>
              </button>
            )}

            {onToggleMultiSelect && (
              <button
                type="button"
                onClick={onToggleMultiSelect}
                aria-pressed={multiSelectMode}
                className={`flex min-h-[38px] items-center justify-center gap-1.5 rounded-xl border px-2 py-2 text-xs font-medium transition ${
                  multiSelectMode
                    ? 'border-white/25 bg-white/15 text-white'
                    : 'border-white/10 bg-white/[0.04] text-zinc-200 hover:bg-white/10'
                }`}
              >
                <ListChecks className="h-3.5 w-3.5 shrink-0" />
                <span>{t.multiSelectShort}</span>
                {selectedCount >= 2 && (
                  <span className="rounded-full bg-white/20 px-1.5 text-[10px] font-semibold tabular-nums text-white">
                    {selectedCount}
                  </span>
                )}
              </button>
            )}

            {onToggleCutPanel && (
              <button
                type="button"
                onClick={() => {
                  setActivePopover(null);
                  onToggleCutPanel();
                }}
                aria-pressed={cutActive}
                className={`flex min-h-[38px] items-center justify-center gap-1.5 rounded-xl border px-2 py-2 text-xs font-medium transition ${
                  cutActive
                    ? 'border-amber-300/40 bg-amber-300/18 text-amber-100'
                    : 'border-white/10 bg-white/[0.04] text-zinc-200 hover:bg-white/10'
                }`}
              >
                <Scissors className="h-3.5 w-3.5 shrink-0" />
                <span>{t.cutButton}</span>
              </button>
            )}
          </div>

          {/* Slider de intensidade de separação quando ativo */}
          {isExploded && onChangeExplodeIntensity && (
            <div className="mt-2.5 flex items-center gap-2.5 rounded-xl border border-white/10 bg-zinc-950/70 px-3 py-2">
              <span className="text-[11px] font-medium text-zinc-400">
                {t.separationLabel}
              </span>
              <input
                type="range"
                min={0}
                max={1}
                step={0.01}
                value={explodeIntensity}
                aria-label={t.separationIntensityAria}
                onChange={(e) => onChangeExplodeIntensity(parseFloat(e.target.value))}
                className="h-1 flex-1 cursor-pointer appearance-none rounded-full bg-zinc-700 accent-white"
              />
              <span className="w-8 text-right font-mono text-[11px] tabular-nums text-zinc-200">
                {intensityPercent}%
              </span>
            </div>
          )}

          {/* Devolver peças destacadas quando houver */}
          {detachedCount > 0 && onReturnAllDetached && (
            <button
              type="button"
              onClick={() => {
                setActivePopover(null);
                onReturnAllDetached();
              }}
              className="mt-2 flex w-full items-center justify-center gap-1.5 rounded-xl border border-white/20 bg-white/10 px-3 py-2 text-xs font-medium text-white transition hover:bg-white/15"
            >
              <RotateCcw className="h-3.5 w-3.5 shrink-0" />
              <span>{t.returnAllDetachedLabel}</span>
            </button>
          )}

          {/* Vista + Recomeçar */}
          <div className="mt-3 border-t border-white/10 pt-2.5">
            <p className="mb-1.5 text-[10px] font-semibold uppercase tracking-wider text-zinc-500">
              {t.cameraViewButton}
            </p>
            <div className="flex items-center gap-1">
              <div className="grid flex-1 grid-cols-4 gap-1">
                {VIEW_PRESETS.map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => onPreset?.(preset)}
                    className="min-h-[34px] rounded-xl border border-white/8 bg-white/[0.03] px-1.5 text-xs font-medium text-zinc-300 transition hover:bg-white/8 hover:text-white"
                  >
                    {t.cameraPresets[preset]}
                  </button>
                ))}
              </div>
              <button
                type="button"
                onClick={() => {
                  onRestart?.();
                  setActivePopover(null);
                }}
                aria-label={canRestart ? t.restartLabel : t.centerCameraLabel}
                title={canRestart ? t.restartTooltip : t.centerCameraLabel}
                className="flex h-[34px] w-[34px] shrink-0 items-center justify-center rounded-xl border border-white/10 bg-white/[0.04] text-zinc-200 transition hover:bg-white/12 hover:text-white"
              >
                <RotateCcw className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Barra flutuante única na base */}
      <nav
        aria-label={t.mobileNavAria}
        className="pointer-events-auto flex items-center justify-between gap-0.5 rounded-full border border-white/12 bg-zinc-900/95 p-1 shadow-xl"
      >
        <button
          type="button"
          onClick={() => setActivePopover((prev) => (prev === 'layers' ? null : 'layers'))}
          aria-expanded={activePopover === 'layers'}
          className={`flex min-h-[38px] shrink-0 items-center justify-center gap-1 rounded-full px-2.5 py-1.5 text-[11px] font-medium transition ${
            activePopover === 'layers'
              ? 'bg-white/15 text-white'
              : 'text-zinc-200 hover:bg-white/8 hover:text-white'
          }`}
        >
          <Layers className="h-3.5 w-3.5 shrink-0" />
          <span className="whitespace-nowrap">{t.layersTitle}</span>
        </button>

        <button
          type="button"
          onClick={() => setActivePopover((prev) => (prev === 'tools' ? null : 'tools'))}
          aria-expanded={activePopover === 'tools'}
          className={`relative flex min-h-[38px] shrink-0 items-center justify-center gap-1 rounded-full px-2.5 py-1.5 text-[11px] font-medium transition ${
            activePopover === 'tools' || hasToolsActive
              ? 'bg-white/15 text-white'
              : 'text-zinc-200 hover:bg-white/8 hover:text-white'
          }`}
        >
          <SlidersHorizontal className="h-3.5 w-3.5 shrink-0" />
          <span className="whitespace-nowrap">{t.toolsLabel}</span>
          {hasToolsActive && (
            <span
              aria-hidden="true"
              className="h-1.5 w-1.5 shrink-0 rounded-full bg-amber-300"
            />
          )}
        </button>

        <button
          type="button"
          onClick={() => {
            setActivePopover(null);
            onToggleTutor?.();
          }}
          aria-pressed={tutorOpen}
          className={`flex min-h-[38px] shrink-0 items-center justify-center gap-1 rounded-full px-2.5 py-1.5 text-[11px] font-medium transition ${
            tutorOpen
              ? 'bg-white/15 text-white'
              : 'text-zinc-200 hover:bg-white/8 hover:text-white'
          }`}
        >
          <Bot className="h-3.5 w-3.5 shrink-0" />
          <span className="whitespace-nowrap">{t.aiTutorButton}</span>
        </button>

        <button
          type="button"
          onClick={() => {
            setActivePopover(null);
            onToggleQuiz?.();
          }}
          aria-pressed={quizActive}
          className={`flex min-h-[38px] shrink-0 items-center justify-center gap-1 rounded-full px-2.5 py-1.5 text-[11px] font-medium transition ${
            quizActive
              ? 'bg-white/15 text-white'
              : 'text-zinc-200 hover:bg-white/8 hover:text-white'
          }`}
        >
          <Target className="h-3.5 w-3.5 shrink-0" />
          <span className="whitespace-nowrap">{t.quizButton}</span>
        </button>
      </nav>
    </div>
  );
}
