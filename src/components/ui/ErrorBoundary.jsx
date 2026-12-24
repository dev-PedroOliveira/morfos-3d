import { RotateCcw, TriangleAlert, X } from 'lucide-react';
import { Component } from 'react';
import { readStoredUiLanguage } from '../../i18n/localeHelpers';
import { translations } from '../../i18n/translations';
import { PanelLoadError } from '../../utils/panelLoader';

const buttonClass =
  'pointer-events-auto flex min-h-11 items-center justify-center gap-2 rounded-xl px-4 text-xs font-semibold transition';

// Só recarrega com o clique da pessoa: uma recarga automática viraria laço se a falha persistisse.
const reloadPage = () => window.location.reload();

export function FailureCard({ title, message, uiLanguage, onRetry, onClose }) {
  const t = translations[uiLanguage] ?? translations.pt;
  return (
    <div
      role="alert"
      className="pointer-events-auto relative w-full max-w-sm rounded-2xl border border-white/12 bg-zinc-900/98 p-5 text-zinc-100 shadow-2xl shadow-black/70"
    >
      {onClose && (
        <button
          type="button"
          onClick={onClose}
          aria-label={t.failureClose}
          className="absolute right-2 top-2 flex h-11 w-11 items-center justify-center rounded-xl text-zinc-400 transition hover:bg-white/10 hover:text-white"
        >
          <X className="h-4 w-4" />
        </button>
      )}
      <TriangleAlert className="h-5 w-5 text-amber-300" aria-hidden="true" />
      <h2 className="mt-3 pr-8 text-sm font-semibold">{title}</h2>
      <p className="mt-1.5 text-[13px] leading-relaxed text-zinc-300">{message}</p>
      <div className="mt-4 flex flex-wrap gap-2">
        {onRetry && (
          <button
            type="button"
            onClick={onRetry}
            className={`${buttonClass} bg-zinc-100 text-zinc-900 hover:bg-white`}
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            {t.stageRetry}
          </button>
        )}
        <button
          type="button"
          onClick={reloadPage}
          className={`${buttonClass} border border-white/15 text-zinc-100 hover:bg-white/10`}
        >
          {t.failureReload}
        </button>
      </div>
    </div>
  );
}

function CenteredCard(props) {
  return (
    <div className="pointer-events-none fixed inset-0 z-50 flex items-center justify-center p-4">
      <FailureCard {...props} />
    </div>
  );
}

/** Limite de erro de um painel. `name` entra na mensagem; `inline` mostra o aviso no lugar dele. */
export class ErrorBoundary extends Component {
  state = { error: null };

  static getDerivedStateFromError(error) {
    return { error };
  }

  componentDidCatch(error) {
    console.error(error);
  }

  retry = () => {
    this.props.onRetry?.(this.state.error);
    this.setState({ error: null });
  };

  render() {
    const { error } = this.state;
    const { children, name, uiLanguage, onClose, inline = false, hidden = false } = this.props;
    if (!error) return children;
    if (hidden) return null;
    const t = translations[uiLanguage] ?? translations.pt;
    const loading = error instanceof PanelLoadError;
    const Card = inline ? FailureCard : CenteredCard;
    return (
      <Card
        title={(loading ? t.failureLoadTitle : t.failurePanelTitle)(name)}
        message={loading ? t.failureLoadMessage : t.failurePanelMessage}
        uiLanguage={uiLanguage}
        onRetry={this.retry}
        onClose={onClose}
      />
    );
  }
}

function FullScreen({ children }) {
  return (
    <main className="flex min-h-dvh items-center justify-center bg-[#0d0f13] p-4">{children}</main>
  );
}

/** Último limite: fica fora do LocaleProvider, então lê o idioma salvo. */
export class AppErrorBoundary extends Component {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  componentDidCatch(error) {
    console.error(error);
  }

  render() {
    if (!this.state.failed) return this.props.children;
    const uiLanguage = readStoredUiLanguage(globalThis.localStorage, navigator.languages);
    const t = translations[uiLanguage];
    return (
      <FullScreen>
        <FailureCard
          title={t.failureAppTitle}
          message={t.failureAppMessage}
          uiLanguage={uiLanguage}
          onRetry={() => this.setState({ failed: false })}
        />
      </FullScreen>
    );
  }
}

export function WebglUnavailable() {
  const uiLanguage = readStoredUiLanguage(globalThis.localStorage, navigator.languages);
  const t = translations[uiLanguage];
  return (
    <FullScreen>
      <FailureCard
        title={t.webglMissingTitle}
        message={t.webglMissingMessage}
        uiLanguage={uiLanguage}
      />
    </FullScreen>
  );
}
