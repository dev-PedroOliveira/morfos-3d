import { Eye, Undo2 } from 'lucide-react';

const ROW =
  'flex max-w-full items-center gap-2 rounded-xl border border-white/10 bg-zinc-900/96 py-1 pr-1 pl-3.5 text-xs text-zinc-200 shadow-2xl';
const ACTION =
  'pointer-events-auto flex min-h-11 shrink-0 cursor-pointer items-center gap-1.5 rounded-lg px-3 font-medium text-cyan-300 transition hover:bg-white/10 sm:min-h-9';

/**
 * Avisos sobre o palco, no alto e ao centro, e a lembrança de que há peças ocultas. A região de
 * status existe sempre para que o leitor de tela perceba a mudança de texto.
 */
export function StageNotice({
  text,
  undoNotice,
  onUndo,
  hiddenCount,
  onShowAllHidden,
  lowered,
  t,
}) {
  // O aviso recém-dado já conta as peças que acabaram de sair
  const showHiddenCount = hiddenCount > (undoNotice?.hiddenCount ?? 0);
  return (
    <div
      className={`pointer-events-none fixed inset-x-0 z-30 flex flex-col items-center gap-2 px-4 ${
        lowered ? 'top-36' : 'top-28'
      }`}
    >
      <div role="status" className="flex max-w-full flex-col items-center gap-2">
        {text && (
          <div className="rounded-xl border border-amber-400/30 bg-zinc-900/96 px-3.5 py-2 text-center text-xs text-amber-200 shadow-2xl">
            {text}
          </div>
        )}
        {undoNotice && (
          <div className={ROW}>
            <span className="min-w-0">{undoNotice.text}</span>
            <button
              type="button"
              onClick={onUndo}
              className={ACTION}
            >
              <Undo2 size={14} aria-hidden="true" />
              {t.undoHideLabel}
            </button>
          </div>
        )}
      </div>
      {showHiddenCount && (
        <div className={ROW}>
          <span className="min-w-0">{t.hiddenCountLabel(hiddenCount)}</span>
          <button type="button" onClick={onShowAllHidden} className={ACTION}>
            <Eye size={14} aria-hidden="true" />
            {t.showAllHiddenLabel}
          </button>
        </div>
      )}
    </div>
  );
}
