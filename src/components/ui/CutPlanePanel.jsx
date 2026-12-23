import { Eye, EyeOff, FlipHorizontal2, Scissors, X } from 'lucide-react';
import { getAnatomyName } from '../../i18n/localeHelpers';
import { translations } from '../../i18n/translations';
import { CUT_AXES, CUT_PRESETS, getCutPresetById, getCutRange } from '../../utils/cutPlane';

export function CutPlanePanel({
  open = true,
  cutState,
  uiLanguage = 'pt',
  anatomyLanguage = 'pt',
  catalogById,
  selectedId,
  selectedStructure,
  cutTargetStructures = null,
  detachedOffsetsById = null,
  layerExplodeOffsets = null,
  explodeIntensity = 0,
  studyDockOpen,
  onChangeAxis,
  onChangePosition,
  onToggleInvert,
  onToggleGuide,
  onApplyPreset,
  onSelectInternalStructure,
  onDisableCut,
  onClose,
}) {
  const t = translations[uiLanguage] ?? translations.pt;
  const effectiveCutTarget =
    Array.isArray(cutTargetStructures) && cutTargetStructures.length > 0
      ? cutTargetStructures
      : selectedStructure;
  const [min, max] = getCutRange(
    cutState.axis,
    effectiveCutTarget,
    cutState.presetId,
    detachedOffsetsById,
    layerExplodeOffsets,
    explodeIntensity,
  );
  const clampedPos = Math.min(Math.max(cutState.position, min), max);
  const cmLabel = `${(clampedPos * 100).toFixed(1)} cm`;
  const activePreset = getCutPresetById(cutState.presetId);
  const internalStructures = (activePreset?.featuredIds ?? [])
    .map((id) => catalogById[id])
    .filter(Boolean);

  return (
    <section
      aria-label={t.cutPanelTitle}
      aria-hidden={!open}
      className={`fixed inset-x-3 bottom-[max(0.75rem,env(safe-area-inset-bottom))] z-40 max-h-[48dvh] flex-col overflow-hidden rounded-2xl border border-white/12 bg-zinc-900/96 p-3 text-zinc-100 shadow-2xl transition-all duration-200 ease-out md:inset-x-auto md:z-20 md:w-[272px] md:max-w-[272px] md:[@media(max-height:600px)]:z-40 md:bg-zinc-900/95 ${
        open
          ? 'pointer-events-auto translate-y-0 scale-100 opacity-100'
          : 'pointer-events-none translate-y-2 scale-[0.98] opacity-0'
      } ${
        studyDockOpen
          ? 'hidden xl:bottom-[calc(4.75rem+env(safe-area-inset-bottom))] xl:left-3 xl:flex xl:max-h-[calc(100dvh-10.75rem-env(safe-area-inset-bottom))]'
          : 'flex md:bottom-[calc(8.25rem+env(safe-area-inset-bottom))] md:left-3 md:max-h-[calc(100dvh-14.25rem-env(safe-area-inset-bottom))] lg:bottom-[4.5rem] lg:left-4 lg:max-h-[calc(100dvh-10.5rem)]'
      }`}
    >
      {/* Topo: cabeçalho + Desativar discreto + fechar */}
      <div className="mb-2.5 flex shrink-0 items-center justify-between gap-2">
        <div className="flex items-center gap-1.5">
          <Scissors className="h-3.5 w-3.5 text-zinc-400" />
          <h2 className="text-xs font-semibold tracking-wide text-zinc-100">
            {t.cutPanelTitle}
          </h2>
        </div>
        <div className="flex items-center gap-1">
          {cutState.enabled && onDisableCut && (
            <button
              type="button"
              onClick={onDisableCut}
              title={t.cutDisableLabel}
              className="rounded-lg px-2 py-0.5 text-[11px] font-medium text-zinc-400 transition hover:bg-white/8 hover:text-zinc-100"
            >
              {t.cutDisableShort}
            </button>
          )}
          <button
            type="button"
            onClick={onClose}
            aria-label={t.cutCloseLabel}
            title={t.cutCloseLabel}
            className="flex h-6 w-6 items-center justify-center rounded-full text-zinc-400 transition hover:bg-white/10 hover:text-zinc-100"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      {/* Só o corpo rola: o fechar fica sempre à vista em telas baixas */}
      <div className="custom-scrollbar -mr-1.5 min-h-0 overflow-y-auto pr-1.5">
      {/* 1º bloco — Plano */}
      <div className="mb-2.5">
        <p className="mb-1 text-[11px] font-medium text-zinc-400">{t.cutPlaneLabel}</p>
        <div className="grid grid-cols-3 gap-0.5 rounded-xl border border-white/10 bg-zinc-950/80 p-0.5">
          {CUT_AXES.map((axis) => {
            const active = cutState.enabled && cutState.axis === axis;
            return (
              <button
                key={axis}
                type="button"
                onClick={() => onChangeAxis(axis)}
                className={`rounded-lg px-2 py-1 text-xs font-medium transition ${
                  active
                    ? 'bg-white text-zinc-950 shadow-sm'
                    : 'text-zinc-400 hover:bg-white/6 hover:text-zinc-100'
                }`}
              >
                {t.cutAxes[axis]}
              </button>
            );
          })}
        </div>
      </div>

      {/* 2º bloco — Profundidade + Inverter / Guia */}
      <div className="mb-2.5">
        <div className="mb-1 flex items-center justify-between text-[11px]">
          <span className="font-medium text-zinc-400">{t.cutDepthShort}</span>
          <span className="font-mono text-zinc-200">{cmLabel}</span>
        </div>
        <input
          type="range"
          min={min}
          max={max}
          step={0.002}
          value={clampedPos}
          onChange={(e) => onChangePosition(Number(e.target.value))}
          aria-label={t.cutDepthLabel}
          className="h-1 w-full cursor-pointer appearance-none rounded-full bg-zinc-700 accent-white"
        />
        {!cutState.presetId &&
          ((cutTargetStructures?.length ?? 0) >= 2 ? (
            <p className="mt-1 truncate text-[10px] text-zinc-500">
              {t.cutFocusedMultipleHint(cutTargetStructures.length)}
            </p>
          ) : (cutTargetStructures?.[0] ?? selectedStructure) ? (
            <p className="mt-1 truncate text-[10px] text-zinc-500">
              {t.cutFocusedHint(
                getAnatomyName(cutTargetStructures?.[0] ?? selectedStructure, anatomyLanguage),
              )}
            </p>
          ) : null)}

        <div className="mt-2 flex items-center gap-1.5">
          <button
            type="button"
            onClick={onToggleInvert}
            className={`flex flex-1 items-center justify-center gap-1.5 rounded-xl border px-2.5 py-1.5 text-[11px] font-medium transition ${
              cutState.inverted
                ? 'border-white/15 bg-white/12 text-white'
                : 'border-white/10 bg-zinc-950/60 text-zinc-300 hover:bg-white/8 hover:text-white'
            }`}
          >
            <FlipHorizontal2 className="h-3.5 w-3.5 shrink-0" />
            <span>{t.cutInvertLabel}</span>
          </button>

          <button
            type="button"
            onClick={onToggleGuide}
            title={cutState.showGuide ? t.cutGuideHideTooltip : t.cutGuideShowTooltip}
            aria-label={cutState.showGuide ? t.cutGuideHideTooltip : t.cutGuideShowTooltip}
            aria-pressed={cutState.showGuide}
            className={`flex items-center justify-center gap-1.5 rounded-xl border px-2.5 py-1.5 text-[11px] font-medium transition ${
              cutState.showGuide
                ? 'border-white/15 bg-white/12 text-white'
                : 'border-white/10 bg-zinc-950/40 text-zinc-500 hover:bg-white/6 hover:text-zinc-300'
            }`}
          >
            {cutState.showGuide ? (
              <Eye className="h-3.5 w-3.5 shrink-0" />
            ) : (
              <EyeOff className="h-3.5 w-3.5 shrink-0" />
            )}
            <span>{t.cutGuideShort}</span>
          </button>
        </div>
      </div>

      {/* 3º bloco — Atalhos (4 chips compactos em grade 2x2) */}
      <div>
        <p className="mb-1 text-[11px] font-medium text-zinc-400">{t.cutPresetsLabel}</p>
        <div className="grid grid-cols-2 gap-1.5">
          {CUT_PRESETS.map((preset) => {
            const label = t.cutPresets[preset.id]?.title ?? preset.id;
            const active = cutState.enabled && cutState.presetId === preset.id;
            return (
              <button
                key={preset.id}
                type="button"
                onClick={() => onApplyPreset(preset.id)}
                className={`truncate rounded-xl border px-2.5 py-1.5 text-left text-[11px] font-medium transition ${
                  active
                    ? 'border-white/15 bg-white/12 text-white'
                    : 'border-white/10 bg-zinc-950/60 text-zinc-300 hover:border-white/20 hover:bg-white/6 hover:text-white'
                }`}
              >
                {label}
              </button>
            );
          })}
        </div>
      </div>

      {internalStructures.length > 0 && (
        <div className="mt-2.5 border-t border-white/10 pt-2">
          <p className="mb-1 text-[11px] font-medium text-zinc-400">
            {t.cutInternalListLabel} ({internalStructures.length})
          </p>
          <div className="no-scrollbar flex max-h-24 flex-wrap gap-1 overflow-y-auto pr-0.5">
            {internalStructures.map((item) => {
              const isSelected = selectedId === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onSelectInternalStructure(item.id)}
                  className={`rounded-lg border px-2 py-0.5 text-left text-[11px] transition ${
                    isSelected
                      ? 'border-white bg-white font-semibold text-zinc-950'
                      : 'border-white/10 bg-zinc-950/70 text-zinc-300 hover:border-white/20 hover:text-white'
                  }`}
                >
                  {getAnatomyName(item, anatomyLanguage)}
                </button>
              );
            })}
          </div>
        </div>
      )}
      </div>
    </section>
  );
}
