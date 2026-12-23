import {
  ArrowRight,
  BookOpen,
  ChevronDown,
  Keyboard,
  Lightbulb,
  Minus,
  RotateCcw,
  SkipForward,
  Trophy,
  X,
} from 'lucide-react';
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { getLocalizedText } from '../../i18n/localeHelpers';
import { translations } from '../../i18n/translations';
import { getQuizName, getQuizViewportInsets, maskQuizAnswer, NO_INSETS } from '../../utils/quizLogic';
import { QuizPicker } from './QuizPicker';

const QUIZ_SYSTEMS = ['skeletal', 'muscular', 'vascular', 'nervous', 'organs'];
const QUIZ_REGIONS = ['head', 'trunk', 'upper_limb', 'lower_limb'];
const QUESTION_COUNTS = [5, 10, 20];

export function QuizPanel({
  uiLanguage = 'pt',
  anatomyLanguage = 'pt',
  status,
  minimized,
  config,
  availableCounts,
  regionCounts,
  availableCount,
  identifyAvailable,
  target,
  score,
  round,
  total,
  feedback,
  wrongStructure,
  hintStep,
  questionPoints,
  answered,
  choices,
  correctCount,
  reviewItems,
  hasProgress,
  onSetSystem,
  onSetRegion,
  onSetQuestionCount,
  onSetMode,
  onStart,
  onHint,
  onChoice,
  onSkip,
  onNext,
  onRestart,
  onClose,
  onMinimize,
  onExpand,
  onReview,
  onInsetsChange,
  pickerStructures = [],
  onBrowse,
  onPick,
  embedded = false,
}) {
  const t = translations[uiLanguage] ?? translations.pt;
  const [confirmClose, setConfirmClose] = useState(false);
  const panelRef = useRef(null);
  const headingRef = useRef(null);
  const nextRef = useRef(null);
  const pillRef = useRef(null);
  const pickerListRef = useRef(null);
  const [pickerOpen, setPickerOpen] = useState(false);
  const isPill = minimized && status === 'active';
  const targetName = getQuizName(target, anatomyLanguage, uiLanguage);
  const requestedCountAvailable = Math.min(config.questionCount, availableCount);
  const innervationHint = getLocalizedText(target?.innervation, uiLanguage);
  const originHint = getLocalizedText(target?.proximalInsertion, uiLanguage);
  const clinicalHint = getLocalizedText(target?.clinical, uiLanguage);
  const richHintParts = target
    ? [
        innervationHint ? `${t.quizHintInnervationPrefix}: ${innervationHint}` : null,
        originHint ? `${t.quizHintOriginPrefix}: ${originHint}` : null,
        clinicalHint ? `${t.quizHintClinicalPrefix}: ${clinicalHint}` : null,
      ].filter(Boolean)
    : [];
  const rawHintText =
    richHintParts.length > 0
      ? richHintParts.slice(0, 2).join(' · ')
      : getLocalizedText(target?.summary, uiLanguage);
  const isGroupHint = richHintParts.length === 0 && target?.summaryScope === 'group';
  const maskedHint = maskQuizAnswer(rawHintText, target);
  const hintDescription =
    isGroupHint && maskedHint ? `${t.detailAboutGroup}: ${maskedHint}` : maskedHint;

  const feedbackText =
    feedback === 'correct'
      ? t.quizCorrect
      : feedback === 'wrong'
        ? t.quizWrongClicked(getQuizName(wrongStructure, anatomyLanguage, uiLanguage))
        : '';
  const feedbackTone =
    feedback === 'correct'
      ? 'border-emerald-400/25 bg-emerald-400/10 text-emerald-200'
      : 'border-rose-400/25 bg-rose-400/10 text-rose-200';
  // Fica montado nos dois formatos para o leitor de tela anunciar também com o painel minimizado
  const liveRegion = (
    <p role="status" className="sr-only">
      {feedback === 'wrong'
        ? `${feedbackText} ${t.quizQuestionPoints(questionPoints)}`
        : feedbackText}
    </p>
  );

  // Informa à cena quanto o painel cobre, para a peça ficar na área livre
  useLayoutEffect(() => {
    const element = panelRef.current;
    if (!onInsetsChange || embedded || isPill || !element) return undefined;
    let last = '';
    const report = () => {
      const insets = getQuizViewportInsets(
        element.getBoundingClientRect(),
        window.innerWidth,
        window.innerHeight,
      );
      const key = Object.values(insets).join();
      if (key === last) return;
      last = key;
      onInsetsChange(insets);
    };
    report();
    const observer = new ResizeObserver(report);
    observer.observe(element);
    window.addEventListener('resize', report);
    return () => {
      observer.disconnect();
      window.removeEventListener('resize', report);
      onInsetsChange(NO_INSETS);
    };
  }, [embedded, isPill, onInsetsChange]);

  // Cada etapa troca os botões da tela: sem isto, o foco do teclado se perde
  useEffect(() => {
    if (embedded) return;
    const focused = document.activeElement;
    const isFree = !focused || focused === document.body;
    const element = answered
      ? nextRef.current
      : isPill
        ? pillRef.current
        : (pickerListRef.current ?? headingRef.current);
    if ((answered || isPill) && !isFree && !panelRef.current?.contains(focused)) return;
    element?.focus({ preventScroll: true });
  }, [answered, embedded, isPill, pickerOpen, round, status]);

  const handleCloseRequest = () => {
    if (hasProgress && status !== 'config') {
      setConfirmClose(true);
    } else {
      onClose();
    }
  };

  if (isPill) {
    const pillTarget = config.mode === 'identify' ? t.quizIdentifyPill : targetName;
    return (
      <>
        {liveRegion}
        <div className="pointer-events-none fixed right-3 top-16 z-30 flex max-w-[calc(100vw-1.5rem)] flex-col items-end gap-1.5 sm:right-4 sm:max-w-sm">
          <button
            ref={pillRef}
            type="button"
            onClick={onExpand}
            className="pointer-events-auto flex max-w-full items-center gap-2 rounded-full border border-white/15 bg-zinc-900/96 px-3 py-2 text-xs text-zinc-100 shadow-2xl shadow-black/55 transition hover:border-white/30"
          >
            <span className="shrink-0 font-semibold text-white">{t.quizTitle}</span>
            <span className="truncate text-zinc-300">
              {t.quizPillText(round, total, pillTarget, score)}
            </span>
            <ChevronDown className="h-4 w-4 shrink-0 rotate-180 text-zinc-400" />
          </button>
          {feedback && (
            <div className="pointer-events-auto max-w-full rounded-xl bg-zinc-900 shadow-2xl shadow-black/55">
              <div
                className={`flex items-center gap-3 rounded-xl border px-3 py-2 text-xs ${feedbackTone}`}
              >
                <p>
                  {feedbackText}
                  {feedback === 'wrong' && (
                    <span className="mt-0.5 block text-[11px] text-zinc-300">
                      {t.quizQuestionPoints(questionPoints)}
                    </span>
                  )}
                </p>
                {answered && (
                  <button
                    ref={nextRef}
                    type="button"
                    onClick={onNext}
                    className="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-white px-3 py-2 text-xs font-semibold text-zinc-950 transition hover:bg-neutral-200"
                  >
                    {t.quizNext}
                    <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>
            </div>
          )}
        </div>
      </>
    );
  }

  const summaryQuestions = t.quizSummaryQuestions(requestedCountAvailable);
  const summaryStructures = t.quizSummaryStructures(availableCount);

  const panel = (
    <section
      ref={panelRef}
      aria-label={t.quizTitle}
      className={
        embedded
          ? 'overflow-x-hidden'
          : 'pointer-events-auto max-h-[calc(100dvh-8.5rem)] overflow-x-hidden overflow-y-auto rounded-2xl border border-white/12 bg-zinc-900/96 shadow-2xl shadow-black/55 sm:max-h-[calc(100dvh-6rem)]'
      }
    >
      <div className="flex items-center justify-between gap-3 border-b border-white/8 px-3.5 py-1.5 md:py-2.5">
        <div className="flex min-w-0 items-baseline gap-2 md:block">
          <h2
            ref={status === 'active' ? undefined : headingRef}
            tabIndex={-1}
            className="text-xs font-semibold tracking-wide text-zinc-100 outline-none"
          >
            {status === 'config' ? t.quizConfigHeader : t.quizTitle}
          </h2>
          {status === 'active' && (
            <p className="text-[11px] text-zinc-400 md:mt-0.5">
              {t.quizRoundLabel(round, total)}
            </p>
          )}
        </div>
        <div className="flex items-center gap-1.5">
          {status !== 'config' && (
            <span className="flex items-center gap-1 rounded-full border border-white/10 bg-white/8 px-2.5 py-0.5 text-xs font-medium text-zinc-100">
              <Trophy className="h-3 w-3 text-zinc-300" />
              {t.quizPoints(score)}
            </span>
          )}
          {status === 'active' && (
            <button
              type="button"
              onClick={() => {
                setConfirmClose(false);
                onMinimize();
              }}
              aria-label={t.quizMinimize}
              title={t.quizMinimize}
              className="rounded-lg p-1 text-zinc-400 transition hover:bg-white/8 hover:text-white"
            >
              <Minus className="h-4 w-4" />
            </button>
          )}
          <button
            type="button"
            onClick={handleCloseRequest}
            aria-label={t.quizClose}
            title={t.quizClose}
            className="rounded-lg p-1 text-zinc-400 transition hover:bg-white/8 hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      </div>

      {confirmClose && (
        <div className="mx-3.5 mt-3 flex items-center justify-between gap-3 rounded-xl border border-white/15 bg-white/[0.06] px-3 py-2">
          <p className="text-xs text-zinc-200">{t.quizCloseConfirm}</p>
          <div className="flex shrink-0 gap-1">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg bg-white px-2.5 py-1 text-[11px] font-semibold text-zinc-950 transition hover:bg-neutral-200"
            >
              {t.quizCloseYes}
            </button>
            <button
              type="button"
              onClick={() => setConfirmClose(false)}
              className="rounded-lg border border-white/10 px-2 py-1 text-[11px] text-zinc-300 transition hover:bg-white/8"
            >
              {t.quizCloseCancel}
            </button>
          </div>
        </div>
      )}

      {status === 'config' && (
        <div className="space-y-3.5 p-3.5">
          {/* Sistema: chips compactos 1 linha */}
          <div>
            <p className="mb-1.5 text-[10px] font-semibold uppercase tracking-wider text-zinc-500">
              {t.quizConfigSystems}
            </p>
            <div className="flex flex-wrap gap-1.5">
              {QUIZ_SYSTEMS.map((system) => {
                const enabled = config.system === system;
                const count = availableCounts[system] ?? 0;
                return (
                  <button
                    key={system}
                    type="button"
                    onClick={() => onSetSystem(system)}
                    disabled={count === 0}
                    className={`rounded-full border px-3 py-1 text-xs font-medium transition disabled:cursor-not-allowed disabled:opacity-35 ${
                      enabled
                        ? 'border-white/40 bg-white/12 text-white'
                        : 'border-white/10 bg-zinc-950/60 text-zinc-300 hover:border-white/25 hover:text-white'
                    }`}
                  >
                    {t.systems[system]}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Região: chips compactos 1 linha */}
          <div>
            <p className="mb-1.5 text-[10px] font-semibold uppercase tracking-wider text-zinc-500">
              {t.quizConfigRegion}
            </p>
            <div className="flex flex-wrap gap-1.5">
              <button
                type="button"
                onClick={() => onSetRegion(null)}
                className={`rounded-full border px-3 py-1 text-xs font-medium transition ${
                  config.region === null
                    ? 'border-white/40 bg-white/12 text-white'
                    : 'border-white/10 bg-zinc-950/60 text-zinc-300 hover:border-white/25 hover:text-white'
                }`}
              >
                {t.quizAllRegions}
              </button>
              {QUIZ_REGIONS.map((region) => {
                const count = regionCounts[region] ?? 0;
                return (
                  <button
                    key={region}
                    type="button"
                    onClick={() => onSetRegion(region)}
                    disabled={count === 0}
                    className={`rounded-full border px-3 py-1 text-xs font-medium transition disabled:cursor-not-allowed disabled:opacity-35 ${
                      config.region === region
                        ? 'border-white/40 bg-white/12 text-white'
                        : 'border-white/10 bg-zinc-950/60 text-zinc-300 hover:border-white/25 hover:text-white'
                    }`}
                  >
                    {t.regions[region]}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Formato: 2 colunas lado a lado com micro-descrição */}
          <div>
            <p className="mb-1.5 text-[10px] font-semibold uppercase tracking-wider text-zinc-500">
              {t.quizConfigMode}
            </p>
            <div className="grid grid-cols-2 gap-1.5">
              <button
                type="button"
                onClick={() => onSetMode('identify')}
                disabled={!identifyAvailable}
                className={`rounded-xl border px-2.5 py-2 text-left transition disabled:cursor-not-allowed disabled:opacity-40 ${
                  config.mode === 'identify'
                    ? 'border-white/40 bg-white/12 text-white'
                    : 'border-white/10 bg-zinc-950/60 text-zinc-300 hover:border-white/25 hover:text-white'
                }`}
              >
                <span className="block text-xs font-medium">{t.quizModeIdentify}</span>
                <span className="mt-0.5 block text-[10px] leading-snug text-zinc-400">
                  {t.quizModeIdentifyHint}
                </span>
              </button>
              <button
                type="button"
                onClick={() => onSetMode('find')}
                className={`rounded-xl border px-2.5 py-2 text-left transition ${
                  config.mode === 'find'
                    ? 'border-white/40 bg-white/12 text-white'
                    : 'border-white/10 bg-zinc-950/60 text-zinc-300 hover:border-white/25 hover:text-white'
                }`}
              >
                <span className="block text-xs font-medium">{t.quizModeFind}</span>
                <span className="mt-0.5 block text-[10px] leading-snug text-zinc-400">
                  {t.quizModeFindHint}
                </span>
              </button>
            </div>
          </div>

          {/* Quantidade: controle segmentado compacto */}
          <div>
            <p className="mb-1.5 text-[10px] font-semibold uppercase tracking-wider text-zinc-500">
              {t.quizConfigQuestionCount}
            </p>
            <div className="grid grid-cols-3 gap-0.5 rounded-xl border border-white/10 bg-zinc-950/80 p-0.5">
              {QUESTION_COUNTS.map((count) => (
                <button
                  key={count}
                  type="button"
                  onClick={() => onSetQuestionCount(count)}
                  className={`rounded-lg py-1.5 text-xs font-semibold transition ${
                    config.questionCount === count
                      ? 'bg-white text-zinc-950 shadow-sm'
                      : 'text-zinc-400 hover:bg-white/6 hover:text-zinc-100'
                  }`}
                >
                  {count}
                </button>
              ))}
            </div>
          </div>

          {/* Resumo dinâmico + Botão principal */}
          <div className="pt-0.5">
            <p className="mb-2 text-center text-[11px] text-zinc-400">
              {availableCount > 0 ? `${summaryQuestions} · ${summaryStructures}` : t.quizNoAvailable}
            </p>
            <button
              type="button"
              onClick={onStart}
              disabled={
                availableCount === 0 || (config.mode === 'identify' && !identifyAvailable)
              }
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-white px-4 py-2 text-xs font-semibold text-zinc-950 transition hover:bg-neutral-200 disabled:cursor-not-allowed disabled:opacity-40"
            >
              <span>{t.quizStart}</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      )}

      {status === 'active' && target && (
        <div className="p-3 md:p-4">
          <div ref={headingRef} tabIndex={-1} className="outline-none">
            {/* O retorno ocupa o lugar do enunciado: aparece sempre no topo e quase não aumenta o painel */}
            {feedback ? (
              <div className={`rounded-xl border px-3 py-1.5 text-xs md:py-2 md:text-sm ${feedbackTone}`}>
                {feedbackText}
              </div>
            ) : (
              <p className="text-xs text-zinc-400">
                {config.mode === 'find' ? t.quizFind : t.quizIdentify}
              </p>
            )}

            {config.mode === 'find' && (
              <h2 className="mt-1 text-base font-semibold leading-snug text-white md:text-xl">
                {targetName}
              </h2>
            )}
          </div>

          {config.mode === 'identify' && (
            <div className="mt-2 grid grid-cols-2 gap-1.5 md:grid-cols-1 md:gap-2">
              {choices.map((choice) => (
                <button
                  key={choice.id}
                  type="button"
                  onClick={() => onChoice(choice.id)}
                  disabled={answered}
                  className="min-h-10 rounded-xl border border-white/10 bg-white/[0.03] px-2.5 py-1.5 text-left text-xs font-medium leading-tight text-zinc-200 transition hover:border-white/30 hover:bg-white/10 disabled:cursor-not-allowed disabled:opacity-60 md:min-h-0 md:px-3 md:py-2 md:leading-normal"
                >
                  {getQuizName(choice, anatomyLanguage, uiLanguage)}
                </button>
              ))}
            </div>
          )}

          {hintStep >= 1 && (
            <div className="mt-2 max-h-20 overflow-y-auto rounded-xl border border-white/10 bg-white/[0.04] px-3 py-1.5 md:mt-3 md:max-h-none md:py-2">
              <p className="text-[10px] font-semibold uppercase tracking-wider text-zinc-300">
                {t.quizHintRegion(t.regions[target.region])}
              </p>
              <p className="mt-1 text-xs leading-relaxed text-zinc-300">{hintDescription}</p>
              {hintStep >= 2 && (
                <p className="mt-1 text-xs text-zinc-400">{t.quizHintCamera}</p>
              )}
            </div>
          )}

          {config.mode === 'find' && pickerOpen && (
            <QuizPicker
              uiLanguage={uiLanguage}
              structures={pickerStructures}
              initialRegion={config.region}
              question={`${t.quizFind} ${targetName}`}
              disabled={answered}
              listRef={pickerListRef}
              onBrowse={onBrowse}
              onPick={onPick}
            />
          )}

          <div className="mt-2 flex items-center justify-between gap-2 md:mt-3">
            {config.mode === 'find' && (
              <button
                type="button"
                aria-expanded={pickerOpen}
                onClick={() => setPickerOpen((open) => !open)}
                className="inline-flex min-h-8 items-center gap-1.5 rounded-lg text-[11px] text-zinc-300 underline-offset-2 transition hover:text-white hover:underline"
              >
                <Keyboard className="h-3.5 w-3.5" />
                {t.quizPickerToggle}
              </button>
            )}
            <p className="ml-auto text-[10px] text-zinc-400">
              {t.quizQuestionPoints(questionPoints)}
            </p>
          </div>
          <div className="mt-1 flex items-center gap-1.5">
            {[t.quizHint1, t.quizHint2].map((label, index) => (
              <button
                key={label}
                type="button"
                onClick={() => onHint(index + 1)}
                disabled={hintStep !== index || answered}
                className="inline-flex min-h-9 items-center gap-1 whitespace-nowrap rounded-xl border border-white/10 px-2 text-[11px] text-zinc-300 transition hover:border-white/25 hover:bg-white/8 disabled:cursor-not-allowed disabled:opacity-40"
              >
                <Lightbulb className="h-3.5 w-3.5 text-zinc-300" />
                {label}
              </button>
            ))}
            {answered ? (
              <button
                key="next"
                ref={nextRef}
                type="button"
                onClick={onNext}
                className="ml-auto inline-flex min-h-9 items-center gap-1.5 rounded-xl bg-white px-3 text-xs font-semibold text-zinc-950 transition hover:bg-neutral-200"
              >
                {t.quizNext}
                <ArrowRight className="h-4 w-4" />
              </button>
            ) : (
              <button
                key="skip"
                type="button"
                onClick={onSkip}
                className="ml-auto inline-flex min-h-9 items-center gap-1.5 rounded-xl border border-white/10 px-2.5 text-xs text-zinc-300 transition hover:border-white/25 hover:bg-white/8"
              >
                <SkipForward className="h-4 w-4" />
                {t.quizSkip}
              </button>
            )}
          </div>
        </div>
      )}

      {status === 'finished' && (
        <div className="p-4">
          <div className="text-center">
            <Trophy className="mx-auto h-7 w-7 text-zinc-200" />
            <h2 className="mt-2 text-base font-semibold text-white">{t.quizFinishedTitle}</h2>
            <p className="mt-1 text-sm text-zinc-300">{t.quizFinishedText(score)}</p>
            <p className="mt-1 text-xs text-zinc-400">
              {t.quizAccuracy(total ? Math.round((correctCount / total) * 100) : 0)}
            </p>
          </div>

          {reviewItems.length > 0 && (
            <div className="mt-4">
              <p className="text-[10px] font-semibold uppercase tracking-wider text-zinc-500">
                {t.quizReviewTitle}
              </p>
              <div className="mt-2 grid gap-2">
                {reviewItems.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => onReview(item.structure)}
                    className="flex items-center justify-between gap-3 rounded-xl border border-white/8 bg-white/[0.03] px-3 py-2 text-left transition hover:border-white/25 hover:bg-white/[0.06]"
                  >
                    <span className="min-w-0">
                      <span className="block truncate text-xs font-medium text-zinc-100">
                        {getQuizName(item.structure, anatomyLanguage, uiLanguage)}
                      </span>
                      <span className="text-[10px] text-zinc-500">
                        {item.status === 'skipped' ? t.quizReviewSkipped : t.quizReviewWrong}
                      </span>
                    </span>
                    <BookOpen className="h-4 w-4 shrink-0 text-zinc-400" />
                  </button>
                ))}
              </div>
            </div>
          )}

          <button
            type="button"
            onClick={onRestart}
            className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-white px-4 py-2 text-xs font-semibold text-zinc-950 transition hover:bg-neutral-200"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            {t.quizRestart}
          </button>
        </div>
      )}

      {status === 'active' && !target && (
        <div className="p-4 text-sm text-zinc-300">{t.quizNoStructures}</div>
      )}
    </section>
  );

  if (embedded) return panel;

  return (
    <>
      {liveRegion}
      <div
        className={`pointer-events-none fixed inset-x-2 bottom-2 z-30 pb-[env(safe-area-inset-bottom)] md:inset-x-auto md:bottom-auto md:left-4 md:w-[344px] md:max-w-[calc(100vw-2rem)] md:pb-0 ${
          status === 'active' ? 'md:top-16' : 'md:top-24'
        }`}
      >
        {panel}
      </div>
    </>
  );
}
