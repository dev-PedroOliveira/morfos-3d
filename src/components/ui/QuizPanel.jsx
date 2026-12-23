import {
  ArrowRight,
  BookOpen,
  ChevronDown,
  Lightbulb,
  Minus,
  RotateCcw,
  SkipForward,
  Trophy,
  X,
} from 'lucide-react';
import { useState } from 'react';
import { getLocalizedText } from '../../i18n/localeHelpers';
import { translations } from '../../i18n/translations';
import { getQuizName } from '../../utils/quizLogic';

const QUIZ_SYSTEMS = ['skeletal', 'muscular', 'vascular', 'nervous', 'organs'];
const QUIZ_REGIONS = ['head', 'trunk', 'upper_limb', 'lower_limb'];
const QUESTION_COUNTS = [5, 10, 20];

function escapeRegex(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function maskTargetName(text, target) {
  let masked = text ?? '';
  const names = [target.names.pt, target.names.en, target.names.la].filter(Boolean);
  for (const name of names) {
    masked = masked.replace(new RegExp(escapeRegex(name), 'gi'), '***');
  }
  return masked;
}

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
  embedded = false,
}) {
  const t = translations[uiLanguage] ?? translations.pt;
  const [confirmClose, setConfirmClose] = useState(false);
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
  const hintDescription = target ? maskTargetName(rawHintText, target) : '';

  const handleCloseRequest = () => {
    if (hasProgress && status !== 'config') {
      setConfirmClose(true);
    } else {
      onClose();
    }
  };

  if (minimized && status === 'active') {
    const pillTarget = config.mode === 'identify' ? t.quizIdentifyPill : targetName;
    return (
      <div className="pointer-events-none fixed right-3 top-16 z-20 sm:right-4">
        <button
          type="button"
          onClick={onExpand}
          className="pointer-events-auto flex max-w-[calc(100vw-1.5rem)] items-center gap-2 rounded-full border border-white/15 bg-zinc-900/96 px-3 py-2 text-xs text-zinc-100 shadow-2xl shadow-black/55 transition hover:border-white/30"
        >
          <span className="font-semibold text-white">{t.quizTitle}</span>
          <span className="truncate text-zinc-300">
            {t.quizPillText(round, total, pillTarget, score)}
          </span>
          <ChevronDown className="h-4 w-4 shrink-0 rotate-180 text-zinc-400" />
        </button>
      </div>
    );
  }

  const summaryQuestions = t.quizSummaryQuestions(requestedCountAvailable);
  const summaryStructures = t.quizSummaryStructures(availableCount);

  const panel = (
    <section
      aria-live="polite"
      className={
        embedded
          ? 'overflow-x-hidden'
          : 'pointer-events-auto max-h-[calc(100dvh-8.5rem)] overflow-x-hidden overflow-y-auto rounded-2xl border border-white/12 bg-zinc-900/96 shadow-2xl shadow-black/55 sm:max-h-[calc(100dvh-6rem)]'
      }
    >
      <div className="flex items-center justify-between gap-3 border-b border-white/8 px-3.5 py-2.5">
        <div className="min-w-0">
          <h2 className="text-xs font-semibold tracking-wide text-zinc-100">
            {status === 'config' ? t.quizConfigHeader : t.quizTitle}
          </h2>
          {status === 'active' && (
            <p className="mt-0.5 text-[11px] text-zinc-400">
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
        <div className="p-4">
          {config.mode === 'find' ? (
            <>
              <p className="text-xs text-zinc-400">{t.quizFind}</p>
              <h2 className="mt-1 text-xl font-semibold text-white">{targetName}</h2>
            </>
          ) : (
            <>
              <p className="text-xs text-zinc-400">{t.quizIdentify}</p>
              <div className="mt-2 grid gap-2">
                {choices.map((choice) => (
                  <button
                    key={choice.id}
                    type="button"
                    onClick={() => onChoice(choice.id)}
                    disabled={answered}
                    className="rounded-xl border border-white/10 bg-white/[0.03] px-3 py-2 text-left text-xs font-medium text-zinc-200 transition hover:border-white/30 hover:bg-white/10 disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    {getQuizName(choice, anatomyLanguage, uiLanguage)}
                  </button>
                ))}
              </div>
            </>
          )}

          {feedback && (
            <div
              className={`mt-3 rounded-xl border px-3 py-2 text-sm ${
                feedback === 'correct'
                  ? 'border-emerald-400/25 bg-emerald-400/10 text-emerald-200'
                  : 'border-rose-400/25 bg-rose-400/10 text-rose-200'
              }`}
            >
              {feedback === 'correct'
                ? t.quizCorrect
                : t.quizWrongClicked(getQuizName(wrongStructure, anatomyLanguage, uiLanguage))}
            </div>
          )}

          {hintStep >= 1 && (
            <div className="mt-3 rounded-xl border border-white/10 bg-white/[0.04] px-3 py-2">
              <p className="text-[10px] font-semibold uppercase tracking-wider text-zinc-300">
                {t.quizHintRegion(t.regions[target.region])}
              </p>
              <p className="mt-1 text-xs leading-relaxed text-zinc-300">{hintDescription}</p>
            </div>
          )}

          {hintStep >= 2 && (
            <p className="mt-2 rounded-xl bg-white/5 px-3 py-2 text-xs text-zinc-300">
              {t.quizHintCamera}
            </p>
          )}

          <div className="mt-4 flex items-center justify-between gap-2">
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => onHint(1)}
                disabled={hintStep >= 1 || answered}
                className="inline-flex items-center gap-1.5 rounded-xl border border-white/10 px-2.5 py-2 text-[11px] text-zinc-300 transition hover:border-white/25 hover:bg-white/8 disabled:cursor-not-allowed disabled:opacity-40"
              >
                <Lightbulb className="h-3.5 w-3.5 text-zinc-300" />
                {t.quizHint1}
              </button>
              <button
                type="button"
                onClick={() => onHint(2)}
                disabled={hintStep < 1 || hintStep >= 2 || answered}
                className="inline-flex items-center gap-1.5 rounded-xl border border-white/10 px-2.5 py-2 text-[11px] text-zinc-300 transition hover:border-white/25 hover:bg-white/8 disabled:cursor-not-allowed disabled:opacity-40"
              >
                <Lightbulb className="h-3.5 w-3.5 text-zinc-300" />
                {t.quizHint2}
              </button>
            </div>
            <span className="text-[10px] text-zinc-500">
              {t.quizQuestionPoints(questionPoints)}
            </span>
          </div>

          <div className="mt-3 flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={onSkip}
              disabled={answered}
              className="inline-flex items-center gap-2 rounded-xl border border-white/10 px-3 py-2 text-xs text-zinc-300 transition hover:border-white/25 hover:bg-white/8 disabled:cursor-not-allowed disabled:opacity-40"
            >
              <SkipForward className="h-4 w-4" />
              {t.quizSkip}
            </button>
            {answered && (
              <button
                type="button"
                onClick={onNext}
                className="inline-flex items-center gap-2 rounded-xl bg-white px-3 py-2 text-xs font-semibold text-zinc-950 transition hover:bg-neutral-200"
              >
                {t.quizNext}
                <ArrowRight className="h-4 w-4" />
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
    <div
      className={`pointer-events-none fixed inset-x-2 bottom-2 z-30 pb-[env(safe-area-inset-bottom)] md:inset-x-auto md:bottom-auto md:left-4 md:w-[344px] md:max-w-[calc(100vw-2rem)] md:pb-0 ${
        status === 'active' ? 'md:top-16' : 'md:top-24'
      }`}
    >
      {panel}
    </div>
  );
}
