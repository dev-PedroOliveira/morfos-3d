import { RotateCw } from 'lucide-react';
import { useEffect, useState } from 'react';
import { SYSTEM_GLB_PATHS } from '../../hooks/useAvailableGlbSystems';
import { getJointProgress } from '../../utils/modelLoads';
import { normalizeInsets } from '../../utils/viewportInsets';
import { modelLoads, useModelLoad } from './gltfCache';

// Em rede rápida o modelo chega antes disto e nenhum aviso pisca
const SHOW_DELAY_MS = 350;
// Tempo mínimo de resposta do botão, para a nova tentativa ser percebida mesmo sem rede
const RETRY_FEEDBACK_MS = 600;
// Onde o corpo começa e termina na altura da imagem
const BODY_TOP = 0.16;
const BODY_BOTTOM = 0.945;
// A imagem foi feita com a câmera mais longe: ampliada assim, coincide com o esqueleto real.
// O mesmo ajuste está em #stage-boot, no index.html
const IMAGE_BOX = { top: '-12.3%', height: '115.2%', aspectRatio: '286 / 800' };
const SECTION_LABELS = {
  skeletal: 'bones',
  muscular: 'muscles',
  vascular: 'vessels',
  nervous: 'nervous',
  organs: 'organs',
};

// A página já abre com a silhueta desenhada (index.html): o palco continua dela, sem piscar
const bootSilhouette = globalThis.document?.getElementById('stage-boot');
const startedVisible = bootSilhouette
  ? Number(getComputedStyle(bootSilhouette).opacity) > 0
  : false;

function useDelayedFlag(on, initial = false) {
  const [shown, setShown] = useState(initial);
  if (!on && shown) setShown(false);
  useEffect(() => {
    if (!on) return undefined;
    const timer = setTimeout(() => setShown(true), SHOW_DELAY_MS);
    return () => clearTimeout(timer);
  }, [on]);
  return on && shown;
}

function BodySilhouette({ visible, progress }) {
  const filled = BODY_BOTTOM - (BODY_BOTTOM - BODY_TOP) * (progress ?? 0);
  return (
    <div
      aria-hidden="true"
      className={`absolute inset-0 flex justify-center transition-opacity duration-300 ${
        visible ? 'opacity-100' : 'opacity-0'
      }`}
    >
      <div className="relative" style={IMAGE_BOX}>
        <img src="/stage-skeleton.webp" alt="" className="absolute inset-0 h-full w-full opacity-10" />
        <img
          src="/stage-skeleton.webp"
          alt=""
          className="absolute inset-0 h-full w-full opacity-25 transition-[clip-path] duration-300 ease-out motion-reduce:transition-none"
          style={{ clipPath: `inset(${filled * 100}% 0 0 0)` }}
        />
      </div>
    </div>
  );
}

function LoadingPill({ visible, text, progress }) {
  const percent = progress === null ? null : Math.round(progress * 100);
  return (
    <div
      className={`flex flex-col items-center gap-1.5 rounded-2xl border border-white/10 bg-zinc-950/85 px-3.5 py-2 shadow-xl transition-opacity duration-300 ${
        visible ? 'opacity-100' : 'opacity-0'
      }`}
    >
      <p className="text-xs text-zinc-300">
        <span role="status">{visible ? text : ''}</span>
        {percent !== null && (
          <span aria-hidden="true" className="ml-1.5 tabular-nums text-zinc-400">
            {percent}%
          </span>
        )}
      </p>
      <div
        role="progressbar"
        aria-label={text}
        aria-hidden={!visible}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={percent ?? undefined}
        className="h-0.5 w-32 overflow-hidden rounded-full bg-white/10"
      >
        <div
          className={`h-full rounded-full bg-zinc-200 transition-[width] duration-300 ease-out motion-reduce:transition-none ${
            percent === null ? 'w-1/3 animate-pulse motion-reduce:animate-none' : ''
          }`}
          style={percent === null ? undefined : { width: `${percent}%` }}
        />
      </div>
    </div>
  );
}

function LoadFailure({ url, load, name, t }) {
  const [pressed, setPressed] = useState(false);
  const busy = pressed || load.status !== 'error';

  useEffect(() => {
    if (!pressed) return undefined;
    const timer = setTimeout(() => {
      setPressed(false);
      modelLoads.retry(url);
    }, RETRY_FEEDBACK_MS);
    return () => clearTimeout(timer);
  }, [pressed, url]);

  return (
    <div className="pointer-events-auto flex max-w-full items-center gap-3 rounded-2xl border border-amber-400/30 bg-zinc-950/95 py-1.5 pl-3.5 pr-1.5 shadow-xl">
      <p role="alert" className="text-xs text-zinc-200">
        {t.stageLoadError.replace('{layer}', name)}
      </p>
      <button
        type="button"
        aria-disabled={busy}
        aria-label={`${busy ? t.stageRetrying : t.stageRetry}: ${name}`}
        onClick={() => !busy && setPressed(true)}
        className="flex min-h-11 shrink-0 items-center gap-1.5 rounded-xl bg-white/10 px-3 text-xs font-semibold text-zinc-100 transition hover:bg-white/16 aria-disabled:cursor-default aria-disabled:text-zinc-400 md:min-h-9"
      >
        <RotateCw
          aria-hidden="true"
          className={`h-3.5 w-3.5 ${busy ? 'animate-spin motion-reduce:animate-none' : ''}`}
        />
        {busy ? t.stageRetrying : t.stageRetry}
      </button>
    </div>
  );
}

/** Carregamento e falha das camadas do corpo inteiro, desenhados no próprio palco. */
export function StageLoading({ layers, activatedSystems, insets, uiLanguage, t }) {
  const loads = {
    skeletal: useModelLoad(SYSTEM_GLB_PATHS.skeletal),
    muscular: useModelLoad(SYSTEM_GLB_PATHS.muscular),
    vascular: useModelLoad(SYSTEM_GLB_PATHS.vascular),
    nervous: useModelLoad(SYSTEM_GLB_PATHS.nervous),
    organs: useModelLoad(SYSTEM_GLB_PATHS.organs),
  };
  const nameOf = (system) => t.viewSections[SECTION_LABELS[system]];
  const wanted = Object.keys(loads).filter(
    (system) => activatedSystems[system] && layers[system]?.visible,
  );
  // Quem já falhou continua no aviso durante a nova tentativa, em vez de sumir e voltar
  const failed = wanted.filter(
    (system) =>
      loads[system].status === 'error' ||
      (loads[system].attempt > 0 && loads[system].status === 'loading'),
  );
  const pending = wanted.filter(
    (system) => loads[system].status !== 'ready' && !failed.includes(system),
  );

  // O corpo só é desenhado em silhueta enquanto não há nenhuma camada no palco
  const stageIsEmpty = !wanted.some((system) => loads[system].status === 'ready');
  const showSilhouette = useDelayedFlag(
    stageIsEmpty && wanted.includes('skeletal'),
    startedVisible,
  );
  const showPill = useDelayedFlag(pending.length > 0);

  useEffect(() => {
    const retryFailed = () => {
      for (const url of Object.values(SYSTEM_GLB_PATHS)) modelLoads.retry(url);
    };
    window.addEventListener('online', retryFailed);
    return () => window.removeEventListener('online', retryFailed);
  }, []);

  // Guarda o último texto para o aviso sair de cena sem esvaziar antes
  const progress = getJointProgress(pending.map((system) => loads[system]));
  const names = new Intl.ListFormat(uiLanguage === 'en' ? 'en' : 'pt-BR').format(
    pending.map(nameOf),
  );
  const [last, setLast] = useState({ names, progress });
  if (pending.length && (last.names !== names || last.progress !== progress)) {
    setLast({ names, progress });
  }

  const { top, right, bottom, left } = normalizeInsets(insets);

  return (
    <div className="pointer-events-none absolute z-10" style={{ top, right, bottom, left }}>
      <BodySilhouette visible={showSilhouette} progress={modelProgress(loads.skeletal)} />
      <div className="absolute inset-x-3 bottom-[calc(1rem+env(safe-area-inset-bottom))] flex flex-col items-center gap-2">
        <LoadingPill
          visible={showPill}
          text={t.stageLoading.replace('{layers}', last.names)}
          progress={last.progress}
        />
        {failed.map((system) => (
          <LoadFailure
            key={system}
            url={SYSTEM_GLB_PATHS[system]}
            load={loads[system]}
            name={nameOf(system)}
            t={t}
          />
        ))}
      </div>
    </div>
  );
}

function modelProgress(load) {
  return load.status === 'ready' ? 1 : getJointProgress([load]);
}
