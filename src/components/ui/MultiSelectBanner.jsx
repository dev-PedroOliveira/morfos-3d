import { ListChecks } from 'lucide-react';

/** Lembra que a seleção múltipla está ligada e oferece a saída, perto das ferramentas. */
export function MultiSelectBanner({ onExit, t }) {
  return (
    <div className="mb-2 flex max-w-full items-center gap-2 rounded-full border border-white/12 bg-zinc-900/95 py-0.5 pr-1 pl-3 text-xs text-zinc-200 shadow-xl">
      <ListChecks aria-hidden="true" className="h-3.5 w-3.5 shrink-0 text-zinc-400" />
      <span role="status">{t.multiSelectOnNotice}</span>
      <button
        type="button"
        onClick={onExit}
        aria-label={t.multiSelectDisableTooltip}
        className="pointer-events-auto min-h-8 shrink-0 rounded-full px-2.5 font-semibold text-cyan-300 transition hover:bg-white/10"
      >
        {t.multiSelectExit}
      </button>
    </div>
  );
}
