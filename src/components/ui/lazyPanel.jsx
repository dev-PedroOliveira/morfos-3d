import { lazy, Suspense, useState } from 'react';
import { translations } from '../../i18n/translations';
import { createRenewablePanel, PanelLoadError } from '../../utils/panelLoader';
import { ErrorBoundary } from './ErrorBoundary';

/**
 * Painel baixado sob demanda, com o próprio limite de erro: se o arquivo não vier
 * ou o painel quebrar, o resto do app continua de pé.
 */
export function lazyPanel(importer, exportName, { nameKey, closeProp = 'onClose' }) {
  const panel = createRenewablePanel(importer, exportName, lazy);

  return function LazyPanel(props) {
    const [retrying, setRetrying] = useState(false);
    const t = translations[props.uiLanguage] ?? translations.pt;
    const Panel = panel.get();

    return (
      <ErrorBoundary
        name={t[nameKey]}
        uiLanguage={props.uiLanguage}
        hidden={props.open === false}
        onClose={props[closeProp]}
        onRetry={(error) => {
          if (error instanceof PanelLoadError) panel.renew();
          setRetrying(true);
        }}
      >
        <Suspense
          fallback={
            retrying ? (
              <div className="pointer-events-none fixed inset-0 z-50 flex items-center justify-center p-4">
                <p
                  role="status"
                  className="rounded-xl border border-white/12 bg-zinc-900/98 px-4 py-3 text-xs text-zinc-200"
                >
                  {t.stageRetrying}
                </p>
              </div>
            ) : null
          }
        >
          <Panel {...props} />
        </Suspense>
      </ErrorBoundary>
    );
  };
}
