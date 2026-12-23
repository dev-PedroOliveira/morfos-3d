import { useEffect, useMemo, useRef, useState } from 'react';
import { translations } from '../../i18n/translations';
import { buildQuizPickerOptions } from '../../utils/quizLogic';

const REGIONS = ['head', 'trunk', 'upper_limb', 'lower_limb'];
const SIDES = ['left', 'right', 'middle'];
const PAGE_STEP = 10;
const SELECT_CLASS =
  'min-h-9 min-w-0 flex-1 rounded-lg border border-white/10 bg-zinc-950 px-2 text-xs text-zinc-200 focus-visible:outline-2 focus-visible:outline-white/70';

/** Alternativa ao clique no 3D: percorre as peças visíveis, sem mostrar o nome delas. */
export function QuizPicker({
  uiLanguage = 'pt',
  structures,
  initialRegion = null,
  question,
  disabled = false,
  listRef,
  onBrowse,
  onPick,
}) {
  const t = translations[uiLanguage] ?? translations.pt;
  const [region, setRegion] = useState(initialRegion ?? '');
  const [side, setSide] = useState('');
  const [activeId, setActiveId] = useState(null);
  const activeRef = useRef(null);
  const options = useMemo(
    () => buildQuizPickerOptions(structures, { region: region || null, side: side || null }),
    [region, side, structures],
  );
  const activeIndex = options.findIndex((option) => option.id === activeId);

  useEffect(() => () => onBrowse(null), [onBrowse]);

  useEffect(() => {
    activeRef.current?.scrollIntoView({ block: 'nearest' });
  }, [activeId]);

  const moveTo = (index) => {
    const option = options[Math.min(Math.max(index, 0), options.length - 1)];
    if (!option) return;
    setActiveId(option.id);
    onBrowse(option.id);
  };

  const changeFilter = (setter) => (event) => {
    setter(event.target.value);
    setActiveId(null);
    onBrowse(null);
  };

  const handleKeyDown = (event) => {
    const targets = {
      ArrowDown: activeIndex + 1,
      ArrowUp: activeIndex - 1,
      PageDown: activeIndex + PAGE_STEP,
      PageUp: activeIndex - PAGE_STEP,
      Home: 0,
      End: options.length - 1,
    };
    if (event.key in targets) {
      event.preventDefault();
      moveTo(targets[event.key]);
    } else if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      if (!disabled && !event.repeat && activeIndex >= 0) onPick(options[activeIndex].id);
    }
  };

  return (
    <div className="mt-2 rounded-xl border border-white/10 bg-white/[0.03] p-2">
      <p id="quiz-picker-help" className="sr-only text-[11px] leading-snug text-zinc-400 md:not-sr-only">
        {t.quizPickerHelp}
      </p>
      <div className="flex gap-1.5 md:mt-1.5">
        <select
          aria-label={t.quizConfigRegion}
          value={region}
          onChange={changeFilter(setRegion)}
          className={SELECT_CLASS}
        >
          <option value="">{t.quizPickerAllRegions}</option>
          {REGIONS.map((id) => (
            <option key={id} value={id}>
              {t.regions[id]}
            </option>
          ))}
        </select>
        <select
          aria-label={t.quizPickerSide}
          value={side}
          onChange={changeFilter(setSide)}
          className={SELECT_CLASS}
        >
          <option value="">{t.quizPickerAllSides}</option>
          {SIDES.map((id) => (
            <option key={id} value={id}>
              {t.quizPickerSides[id]}
            </option>
          ))}
        </select>
      </div>
      <div
        ref={listRef}
        role="listbox"
        tabIndex={0}
        aria-label={question}
        aria-describedby="quiz-picker-help"
        aria-disabled={disabled}
        aria-activedescendant={activeIndex >= 0 ? `quiz-piece-${activeIndex}` : undefined}
        onFocus={() => {
          if (activeIndex < 0) moveTo(0);
          else onBrowse(activeId);
        }}
        onKeyDown={handleKeyDown}
        className="custom-scrollbar mt-1.5 max-h-[4.5rem] overflow-y-auto rounded-lg border border-white/10 bg-zinc-950 focus-visible:outline-2 focus-visible:outline-white/70 md:max-h-40"
      >
        {options.map((option, index) => (
          <div
            key={option.id}
            id={`quiz-piece-${index}`}
            ref={index === activeIndex ? activeRef : undefined}
            role="option"
            aria-selected={index === activeIndex}
            onClick={() => moveTo(index)}
            onDoubleClick={() => !disabled && onPick(option.id)}
            className={`cursor-pointer px-2.5 py-1.5 text-xs ${
              index === activeIndex ? 'bg-white/15 text-white' : 'text-zinc-300 hover:bg-white/8'
            }`}
          >
            {t.quizPickerOption(
              index + 1,
              region ? null : t.regions[option.region],
              t.quizPickerSides[option.side],
              option.heightCm,
            )}
          </div>
        ))}
      </div>
      {options.length === 0 && (
        <p role="status" className="mt-1.5 text-xs text-zinc-400">
          {t.quizPickerEmpty}
        </p>
      )}
      <button
        type="button"
        disabled={disabled || activeIndex < 0}
        onClick={() => onPick(options[activeIndex].id)}
        className="mt-1.5 min-h-9 w-full rounded-xl border border-white/15 px-3 text-xs font-medium text-zinc-100 transition hover:bg-white/8 disabled:cursor-not-allowed disabled:opacity-40"
      >
        {t.quizPickerConfirm}
      </button>
    </div>
  );
}
