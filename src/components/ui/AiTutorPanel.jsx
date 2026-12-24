import {
  ArrowLeft,
  Bot,
  History,
  LoaderCircle,
  Send,
  ShieldAlert,
  Square,
  SquarePen,
  Trash2,
  UserRound,
  X,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { getAnatomyName, getLocalizedText } from '../../i18n/localeHelpers';
import { translations } from '../../i18n/translations';
import { buildAiTutorContext } from '../../utils/aiTutorContext';
import { buildAnatomyLinkIndex } from '../../utils/anatomyLinker';
import { buildRequestHistory } from '../../utils/tutorHistory';
import { MarkdownMessage } from './MarkdownMessage';

const GENERAL_LINK_KEY = '__general__';
const EMPTY_LIST = [];
const MAX_SAVED_CHATS = 15;
const STORAGE_KEY_PREFIX = 'atlas_tutor_chats_v1:';

function createChatId() {
  return `chat-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
}

function getStructureLabel(structure, anatomyLanguage) {
  return getAnatomyName(structure, anatomyLanguage);
}

function deriveChatTitle(messages, structure, anatomyLanguage, fallback) {
  const firstUser = messages.find((m) => m.role === 'user' && m.text.trim());
  if (firstUser) {
    const clean = firstUser.text.replace(/\s+/g, ' ').trim();
    return clean.length > 48 ? `${clean.slice(0, 48)}…` : clean;
  }
  const label = getStructureLabel(structure, anatomyLanguage);
  return label || fallback;
}

function serializeSessions(sessions) {
  return sessions.slice(0, MAX_SAVED_CHATS).map((s) => ({
    id: s.id,
    title: s.title,
    updatedAt: s.updatedAt,
    structureId: s.structureId ?? s.chatContext?.structure?.id ?? null,
    structureLabel: s.structureLabel ?? '',
    messages: s.messages
      .filter((m) => (m.role === 'user' || m.role === 'assistant') && m.text.trim().length > 0)
      .map((m) => ({
        role: m.role,
        text: m.text,
        sourceStructureId: m.sourceStructureId ?? m.sourceStructure?.id ?? null,
      })),
  }));
}

function loadSavedSessions(storageKey) {
  try {
    const raw = window.localStorage.getItem(storageKey);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter((item) => item && typeof item.id === 'string' && Array.isArray(item.messages))
      .slice(0, MAX_SAVED_CHATS);
  } catch {
    return [];
  }
}

function getLabGuidingQuestion(labSpecimen, structure, uiLanguage, anatomyLanguage) {
  if (!labSpecimen) return null;
  const localizedGuiding = getLocalizedText(structure?.guidingQuestion, uiLanguage);
  if (localizedGuiding) return localizedGuiding;

  const isEn = uiLanguage === 'en';
  const specimenTitle = getLocalizedText(labSpecimen.title, uiLanguage);
  const isSpecificPin = Boolean(structure && !structure.id?.startsWith('lab-specimen:'));
  const structureName = isSpecificPin ? getStructureLabel(structure, anatomyLanguage) : '';

  if (isSpecificPin && structureName) {
    return isEn
      ? `Inspect "${structureName}" in ${specimenTitle}: what function changes if this point is injured, and what neighbors help you spot it in this section?`
      : `Observe "${structureName}" em ${specimenTitle}: o que muda na função se este ponto for lesado e quais estruturas vizinhas ajudam a reconhecê-lo no corte?`;
  }

  return isEn
    ? `Looking at ${specimenTitle}: which central landmark in this section would you use first to orient yourself before exploring the rest?`
    : `Observando ${specimenTitle}: qual marco central deste corte você usaria primeiro para se orientar antes de explorar as demais estruturas?`;
}

export function AiTutorPanel({
  uiLanguage = 'pt',
  anatomyLanguage = 'pt',
  structure,
  selectionSource = 'user',
  selectionSeq = 0,
  contextExtras,
  catalog = [],
  labSpecimen = null,
  labGuideItems = null,
  labExamMode = false,
  revealedLabPinIds = null,
  onFocusLandmark,
  onFocusStructure,
  onFocusLabPin,
  blocked = false,
  blockedReason = '',
  open = false,
  onClose,
}) {
  const isEn = uiLanguage === 'en';
  const t = translations[uiLanguage] ?? translations.pt;
  const storageKey = `${STORAGE_KEY_PREFIX}${labSpecimen ? `lab:${labSpecimen.id}` : 'atlas'}`;

  const [savedChats, setSavedChats] = useState(() => loadSavedSessions(storageKey));
  const [activeChatId, setActiveChatId] = useState(() => createChatId());
  const [historyOpen, setHistoryOpen] = useState(false);

  const [chatContext, setChatContext] = useState(() =>
    structure
      ? { structure, landmarks: contextExtras?.landmarks ?? EMPTY_LIST }
      : null,
  );
  const [prevSelectionSeq, setPrevSelectionSeq] = useState(selectionSeq);
  if (selectionSeq !== prevSelectionSeq) {
    setPrevSelectionSeq(selectionSeq);
    if (selectionSource === 'user' && structure) {
      setChatContext({
        structure,
        landmarks: contextExtras?.landmarks ?? EMPTY_LIST,
      });
    }
  }
  const [messages, setMessages] = useState(EMPTY_LIST);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const textareaRef = useRef(null);
  const scrollContainerRef = useRef(null);
  const autoScrollRef = useRef(true);
  const abortControllerRef = useRef(null);
  const messagesRef = useRef(messages);

  const catalogById = useMemo(
    () => Object.fromEntries(catalog.map((item) => [item.id, item])),
    [catalog],
  );

  useEffect(() => {
    messagesRef.current = messages;
  }, [messages]);

  const chatStructure = chatContext?.structure ?? null;
  const chatLandmarks = chatContext?.landmarks ?? EMPTY_LIST;
  const chatStructureName = getStructureLabel(chatStructure, anatomyLanguage);
  const selected3dName = getStructureLabel(structure, anatomyLanguage);
  const showAttachShortcut = Boolean(structure && structure.id !== chatStructure?.id);

  const persistChat = useCallback(
    (chatId, nextMessages, nextChatContext) => {
      const validMessages = nextMessages.filter(
        (m) => (m.role === 'user' || m.role === 'assistant') && m.text.trim().length > 0,
      );
      if (validMessages.length === 0) return;

      const ctxStructure = nextChatContext?.structure ?? null;
      const title = deriveChatTitle(
        validMessages,
        ctxStructure,
        anatomyLanguage,
        t.aiTutorGeneralChat,
      );
      const snapshot = {
        id: chatId,
        title,
        updatedAt: Date.now(),
        structureId: ctxStructure?.id ?? null,
        structureLabel: getStructureLabel(ctxStructure, anatomyLanguage),
        chatContext: nextChatContext,
        messages: validMessages,
      };

      setSavedChats((prev) => {
        const next = [snapshot, ...prev.filter((c) => c.id !== chatId)].slice(
          0,
          MAX_SAVED_CHATS,
        );
        try {
          window.localStorage.setItem(storageKey, JSON.stringify(serializeSessions(next)));
        } catch {
          // Ignora quota/storage indisponível
        }
        return next;
      });
    },
    [anatomyLanguage, storageKey, t.aiTutorGeneralChat],
  );

  const requestContext = useMemo(() => {
    if (blocked) return null;
    const isSyncedWith3d = Boolean(chatStructure && structure?.id === chatStructure.id);
    return buildAiTutorContext(chatStructure, uiLanguage, {
      ...contextExtras,
      anatomyLanguage,
      landmarks: chatLandmarks,
      activeLandmarkId: isSyncedWith3d ? contextExtras?.activeLandmarkId : null,
    });
  }, [
    anatomyLanguage,
    blocked,
    chatLandmarks,
    chatStructure,
    contextExtras,
    structure?.id,
    uiLanguage,
  ]);

  const labGuidingQuestion = useMemo(
    () => getLabGuidingQuestion(labSpecimen, chatStructure, uiLanguage, anatomyLanguage),
    [anatomyLanguage, chatStructure, labSpecimen, uiLanguage],
  );

  const linkIndexBySourceId = useMemo(() => {
    if (blocked) return new Map();
    const map = new Map();

    const ensureIndex = (key, srcStructure, srcLandmarks) => {
      if (map.has(key)) return;
      map.set(
        key,
        buildAnatomyLinkIndex({
          catalog,
          selectedStructure: srcStructure,
          landmarks: srcLandmarks,
          labSpecimen,
          labGuideItems,
          labExamMode,
          revealedLabPinIds,
          anatomyLanguage,
        }),
      );
    };

    ensureIndex(GENERAL_LINK_KEY, null, EMPTY_LIST);
    if (chatStructure) {
      ensureIndex(chatStructure.id, chatStructure, chatLandmarks);
    }
    for (const msg of messages) {
      if (msg.role === 'assistant') {
        const src = msg.sourceStructure ?? (msg.sourceStructureId ? catalogById[msg.sourceStructureId] : null);
        if (src) {
          ensureIndex(src.id, src, msg.sourceLandmarks ?? EMPTY_LIST);
        }
      }
    }

    return map;
  }, [
    anatomyLanguage,
    blocked,
    catalog,
    catalogById,
    chatLandmarks,
    chatStructure,
    labExamMode,
    labGuideItems,
    labSpecimen,
    messages,
    revealedLabPinIds,
  ]);

  const handleEntityClick = useCallback(
    (entry) => {
      if (!entry) return;
      if (entry.kind === 'landmark') {
        onFocusLandmark?.(entry.landmark, entry.ownerStructure);
      } else if (entry.kind === 'labPin') {
        onFocusLabPin?.(entry.pin);
      } else if (entry.kind === 'structure') {
        onFocusStructure?.(entry.structure);
      }
    },
    [onFocusLabPin, onFocusLandmark, onFocusStructure],
  );

  useEffect(() => {
    return () => {
      abortControllerRef.current?.abort();
    };
  }, []);

  useEffect(() => {
    const container = scrollContainerRef.current;
    if (!container || !autoScrollRef.current) return;
    container.scrollTo({
      top: container.scrollHeight,
      behavior: loading ? 'auto' : 'smooth',
    });
  }, [messages, loading]);

  const handleScroll = useCallback(() => {
    const container = scrollContainerRef.current;
    if (!container) return;
    const distanceFromBottom =
      container.scrollHeight - container.scrollTop - container.clientHeight;
    autoScrollRef.current = distanceFromBottom < 48;
  }, []);

  const abortActiveStream = useCallback(() => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
      abortControllerRef.current = null;
    }
    setLoading(false);
    setMessages((prev) => {
      const last = prev[prev.length - 1];
      if (last && last.role === 'assistant' && last.text.trim().length === 0) {
        return prev.slice(0, -1);
      }
      return prev;
    });
  }, []);

  // Inicia nova conversa mantendo a anterior salva no histórico
  const handleNewChat = useCallback(() => {
    abortActiveStream();
    persistChat(activeChatId, messagesRef.current, chatContext);
    setActiveChatId(createChatId());
    setMessages(EMPTY_LIST);
    setError('');
    setHistoryOpen(false);
    setChatContext(
      structure ? { structure, landmarks: contextExtras?.landmarks ?? EMPTY_LIST } : null,
    );
    autoScrollRef.current = true;
    textareaRef.current?.focus();
  }, [abortActiveStream, activeChatId, chatContext, contextExtras?.landmarks, persistChat, structure]);

  const handleOpenSavedChat = useCallback(
    (saved) => {
      abortActiveStream();
      setActiveChatId(saved.id);
      setMessages(saved.messages ?? EMPTY_LIST);
      setError('');
      setHistoryOpen(false);

      if (saved.chatContext?.structure) {
        setChatContext(saved.chatContext);
      } else if (saved.structureId && catalogById[saved.structureId]) {
        setChatContext({ structure: catalogById[saved.structureId], landmarks: EMPTY_LIST });
      } else {
        setChatContext(null);
      }
      autoScrollRef.current = true;
    },
    [abortActiveStream, catalogById],
  );

  const handleDeleteSavedChat = useCallback(
    (chatId, event) => {
      event.stopPropagation();
      setSavedChats((prev) => {
        const next = prev.filter((c) => c.id !== chatId);
        try {
          window.localStorage.setItem(storageKey, JSON.stringify(serializeSessions(next)));
        } catch {
          // ignore
        }
        return next;
      });
      if (chatId === activeChatId) {
        abortActiveStream();
        setActiveChatId(createChatId());
        setMessages(EMPTY_LIST);
        setError('');
      }
    },
    [abortActiveStream, activeChatId, storageKey],
  );

  const handleDetachContext = useCallback(() => {
    setChatContext(null);
    textareaRef.current?.focus();
  }, []);

  const handleAttach3dContext = useCallback(() => {
    if (!structure) return;
    setChatContext({
      structure,
      landmarks: contextExtras?.landmarks ?? EMPTY_LIST,
    });
    textareaRef.current?.focus();
  }, [contextExtras?.landmarks, structure]);

  const sendMessage = useCallback(
    async (rawText) => {
      const message = rawText.trim();
      if (!message || loading || blocked || !requestContext) return;

      abortActiveStream();
      const controller = new AbortController();
      abortControllerRef.current = controller;

      const historySnapshot = buildRequestHistory(messagesRef.current);

      // No Laboratório, se for a primeira mensagem do usuário respondendo à pergunta orientadora,
      // injeta a pergunta como contexto inicial para o Tutor avaliar a resposta naturalmente.
      const effectiveHistory =
        historySnapshot.length === 0 && labSpecimen && labGuidingQuestion
          ? [{ role: 'assistant', text: labGuidingQuestion }]
          : historySnapshot;

      const targetChatId = activeChatId;
      const targetChatContext = chatContext;
      const sourceStructureSnapshot = chatStructure;
      const sourceLandmarksSnapshot = chatLandmarks;

      let assistantText = '';
      const baseHistory = messagesRef.current;

      setInput('');
      setError('');
      setHistoryOpen(false);
      setLoading(true);
      autoScrollRef.current = true;

      setMessages((prev) => [
        ...prev,
        { role: 'user', text: message },
        {
          role: 'assistant',
          text: '',
          sourceStructure: sourceStructureSnapshot,
          sourceStructureId: sourceStructureSnapshot?.id ?? null,
          sourceLandmarks: sourceLandmarksSnapshot,
        },
      ]);

      const appendAssistantDelta = (delta) => {
        if (!delta) return;
        assistantText += delta;
        setMessages((prev) => {
          if (prev.length === 0) return prev;
          const next = [...prev];
          const last = next[next.length - 1];
          if (last.role === 'assistant') {
            next[next.length - 1] = { ...last, text: last.text + delta };
          }
          return next;
        });
      };

      const removeEmptyAssistant = () => {
        setMessages((prev) => {
          if (prev.length === 0) return prev;
          const last = prev[prev.length - 1];
          if (last.role === 'assistant' && last.text.trim().length === 0) {
            return prev.slice(0, -1);
          }
          return prev;
        });
      };

      try {
        const response = await fetch('/api/chat', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          signal: controller.signal,
          body: JSON.stringify({
            message,
            context: requestContext,
            history: effectiveHistory,
          }),
        }).catch((networkError) => {
          // fetch só rejeita assim quando não há conexão
          if (networkError.name === 'TypeError') throw new Error(t.aiTutorOffline);
          throw networkError;
        });

        if (response.status === 404) {
          throw new Error(t.aiTutorUnavailable);
        }

        const contentType = response.headers.get('content-type') || '';

        if (!response.ok) {
          let payload = {};
          try {
            payload = await response.json();
          } catch {
            payload = {};
          }
          throw new Error(payload?.error || t.aiTutorRequestError);
        }

        if (contentType.includes('text/event-stream') && response.body) {
          const reader = response.body.getReader();
          const decoder = new TextDecoder('utf-8');
          let buffer = '';
          let streamError = '';

          const handleLine = (rawLine) => {
            const line = rawLine.trim();
            if (!line.startsWith('data:')) return;
            const dataStr = line.slice(5).trim();
            if (!dataStr || dataStr === '[DONE]') return;
            try {
              const event = JSON.parse(dataStr);
              if (event.delta) {
                appendAssistantDelta(event.delta);
              }
              if (event.error) {
                streamError = event.error;
              }
            } catch {
              // Ignora linha incompleta
            }
          };

          while (true) {
            const { value, done } = await reader.read();
            if (done) break;
            buffer += decoder.decode(value, { stream: true });
            const lines = buffer.split(/\r?\n/);
            buffer = lines.pop() ?? '';
            for (const line of lines) {
              handleLine(line);
            }
          }

          const remainder = buffer + decoder.decode();
          if (remainder.trim()) {
            for (const line of remainder.split(/\r?\n/)) {
              handleLine(line);
            }
          }

          if (streamError) {
            throw new Error(streamError);
          }
          removeEmptyAssistant();
        } else {
          const payload = await response.json();
          if (!payload?.answer) {
            throw new Error(t.aiTutorRequestError);
          }
          appendAssistantDelta(payload.answer);
        }
      } catch (requestError) {
        if (requestError instanceof Error && requestError.name === 'AbortError') {
          removeEmptyAssistant();
          return;
        }
        removeEmptyAssistant();
        setError(
          requestError instanceof Error ? requestError.message : t.aiTutorRequestError,
        );
      } finally {
        if (abortControllerRef.current === controller) {
          abortControllerRef.current = null;
        }
        setLoading(false);
        const finalMessages = [
          ...baseHistory,
          { role: 'user', text: message },
          ...(assistantText.trim()
            ? [
                {
                  role: 'assistant',
                  text: assistantText,
                  sourceStructure: sourceStructureSnapshot,
                  sourceStructureId: sourceStructureSnapshot?.id ?? null,
                  sourceLandmarks: sourceLandmarksSnapshot,
                },
              ]
            : []),
        ];
        persistChat(targetChatId, finalMessages, targetChatContext);
      }
    },
    [
      abortActiveStream,
      activeChatId,
      blocked,
      chatContext,
      chatLandmarks,
      chatStructure,
      labGuidingQuestion,
      labSpecimen,
      loading,
      persistChat,
      requestContext,
      t.aiTutorOffline,
      t.aiTutorRequestError,
      t.aiTutorUnavailable,
    ],
  );

  useEffect(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = 'auto';
    const nextHeight = Math.min(el.scrollHeight, 96);
    el.style.height = `${nextHeight}px`;
    el.style.overflowY = el.scrollHeight > 96 ? 'auto' : 'hidden';
  }, [input]);

  const handleSubmit = (event) => {
    event.preventDefault();
    sendMessage(input);
  };

  const handleTextareaKeyDown = (event) => {
    if (event.key === 'Enter' && !event.shiftKey) {
      event.preventDefault();
      sendMessage(input);
    }
  };

  const canInteract = !blocked;
  const inputPlaceholder = chatStructure ? t.aiTutorPlaceholder : t.aiTutorGeneralPlaceholder;

  return (
    <aside
      aria-hidden={!open}
      className={`pointer-events-none fixed inset-x-3 bottom-[max(0.75rem,env(safe-area-inset-bottom))] z-50 flex flex-col transition-all duration-200 ease-out md:inset-x-auto md:bottom-3 md:left-1/2 md:w-[min(680px,calc(100vw-2rem))] md:-translate-x-1/2 xl:bottom-16 xl:left-4 xl:right-auto xl:top-28 xl:w-[344px] xl:translate-x-0 2xl:w-[356px] ${
        open
          ? 'translate-y-0 opacity-100 xl:translate-x-0'
          : 'translate-y-4 opacity-0 xl:translate-y-0 xl:-translate-x-4'
      }`}
    >
      <section
        className={`flex max-h-[70dvh] flex-col overflow-hidden rounded-2xl border border-white/12 bg-zinc-900/98 shadow-2xl shadow-black/70 md:max-h-[76dvh] xl:h-full xl:max-h-none ${
          open ? 'pointer-events-auto' : 'pointer-events-none'
        }`}
      >
        {/* Único cabeçalho enxuto com ícones discretos: Histórico, Nova conversa e Fechar */}
        <div className="flex shrink-0 items-center justify-between gap-2 border-b border-white/10 px-3.5 py-2.5">
          <div className="flex min-w-0 items-center gap-2">
            {historyOpen ? (
              <button
                type="button"
                onClick={() => setHistoryOpen(false)}
                aria-label={t.aiTutorBackToChat}
                className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md text-zinc-400 transition hover:bg-white/10 hover:text-white"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
              </button>
            ) : (
              <Bot className="h-3.5 w-3.5 shrink-0 text-zinc-300" />
            )}
            <h2 className="truncate text-xs font-semibold text-zinc-100">
              {historyOpen ? t.aiTutorHistory : t.aiTutorButton}
            </h2>
          </div>

          <div className="flex shrink-0 items-center gap-1">
            {!blocked && savedChats.length > 0 && (
              <button
                type="button"
                onClick={() => setHistoryOpen((prev) => !prev)}
                aria-label={t.aiTutorHistory}
                title={t.aiTutorHistory}
                className={`flex h-7 w-7 items-center justify-center rounded-lg transition ${
                  historyOpen
                    ? 'bg-white/12 text-white'
                    : 'text-zinc-400 hover:bg-white/10 hover:text-zinc-100'
                }`}
              >
                <History className="h-3.5 w-3.5" />
              </button>
            )}
            {!blocked && (messages.length > 0 || historyOpen) && (
              <button
                type="button"
                onClick={handleNewChat}
                aria-label={t.aiTutorNewChat}
                title={t.aiTutorNewChat}
                className="flex h-7 w-7 items-center justify-center rounded-lg text-zinc-400 transition hover:bg-white/10 hover:text-zinc-100"
              >
                <SquarePen className="h-3.5 w-3.5" />
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label={t.aiTutorClose}
              className="flex h-7 w-7 items-center justify-center rounded-lg text-zinc-400 transition hover:bg-white/10 hover:text-white"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Vista de Histórico de conversas salvas (substitui o corpo limpo quando aberta) */}
        {historyOpen && !blocked ? (
          <div className="custom-scrollbar min-h-0 flex-1 overflow-x-hidden overflow-y-auto px-3 py-3">
            {savedChats.length === 0 ? (
              <p className="rounded-xl border border-white/10 bg-white/[0.03] px-3 py-2.5 text-xs text-zinc-400">
                {t.aiTutorHistoryEmpty}
              </p>
            ) : (
              <div className="flex flex-col gap-1.5">
                {savedChats.map((saved) => {
                  const isCurrent = saved.id === activeChatId;
                  const subLabel =
                    (saved.structureId && catalogById[saved.structureId]
                      ? getStructureLabel(catalogById[saved.structureId], anatomyLanguage)
                      : '') ||
                    saved.structureLabel ||
                    t.aiTutorGeneralChat;
                  const count = saved.messages?.length ?? 0;

                  return (
                    <div
                      key={saved.id}
                      className={`group flex w-full min-w-0 items-center gap-2 rounded-xl border px-3 py-2 transition ${
                        isCurrent
                          ? 'border-white/25 bg-white/[0.08]'
                          : 'border-white/8 bg-white/[0.02] hover:border-white/20 hover:bg-white/[0.06]'
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => handleOpenSavedChat(saved)}
                        className="min-w-0 flex-1 overflow-hidden text-left"
                      >
                        <p className="truncate text-xs font-medium text-zinc-100">
                          {saved.title}
                        </p>
                        <p className="mt-0.5 truncate text-[10px] text-zinc-500">
                          {subLabel} · {count}
                        </p>
                      </button>
                      <button
                        type="button"
                        onClick={(event) => handleDeleteSavedChat(saved.id, event)}
                        aria-label={t.aiTutorDeleteChat}
                        title={t.aiTutorDeleteChat}
                        className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-zinc-500 transition hover:bg-white/10 hover:text-zinc-100"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        ) : (
          /* Área de mensagens */
          <div
            ref={scrollContainerRef}
            onScroll={handleScroll}
            className="custom-scrollbar min-h-0 flex-1 overflow-y-auto px-3 py-3"
          >
            {blocked ? (
              <div className="flex items-start gap-2.5 rounded-xl border border-white/10 bg-white/[0.03] px-3 py-3 text-xs leading-relaxed text-zinc-300">
                <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-zinc-400" />
                <p>{blockedReason || t.aiTutorBlockedQuiz}</p>
              </div>
            ) : (
              <>
                {messages.length === 0 && (
                  <div>
                    {labSpecimen && labGuidingQuestion ? (
                      <div className="rounded-xl border border-amber-300/20 bg-amber-300/[0.06] p-3">
                        <p className="text-[10px] font-semibold uppercase tracking-wider text-amber-200/90">
                          {isEn ? 'Observe on the specimen' : 'Observe na peça'}
                        </p>
                        <p className="mt-1.5 text-xs font-medium leading-relaxed text-zinc-100">
                          {labGuidingQuestion}
                        </p>
                        <p className="mt-2 text-[11px] text-zinc-400">
                          {isEn
                            ? 'Type your answer below while observing the 3D section.'
                            : 'Responda abaixo observando o corte 3D.'}
                        </p>
                      </div>
                    ) : (
                      <p className="text-xs leading-relaxed text-zinc-400">
                        {chatStructure
                          ? t.aiTutorWelcome(chatStructureName)
                          : t.aiTutorGeneralWelcome}
                      </p>
                    )}
                  </div>
                )}

                <div className="grid gap-2.5">
                  {messages.map((message, index) => {
                    const isStreamingLast =
                      loading &&
                      index === messages.length - 1 &&
                      message.role === 'assistant';
                    const sourceId = message.sourceStructure?.id ?? message.sourceStructureId;
                    const messageLinkIndex =
                      !isStreamingLast && message.role === 'assistant'
                        ? // O lado e os acidentes vêm do contexto da resposta, não da seleção atual
                          (linkIndexBySourceId.get(sourceId ?? GENERAL_LINK_KEY) ??
                          linkIndexBySourceId.get(GENERAL_LINK_KEY) ??
                          null)
                        : null;

                    return (
                      <div
                        key={`${message.role}-${index}`}
                        className={`flex gap-2 ${message.role === 'user' ? 'justify-end' : 'justify-start'}`}
                      >
                        {message.role === 'assistant' && (
                          <Bot className="mt-1.5 h-4 w-4 shrink-0 text-zinc-400" />
                        )}
                        {message.role === 'user' ? (
                          <p className="max-w-[88%] whitespace-pre-wrap rounded-xl bg-white px-3 py-2 text-xs leading-relaxed text-zinc-950">
                            {message.text}
                          </p>
                        ) : (
                          <div className="max-w-[90%] rounded-xl border border-white/10 bg-white/[0.04] px-3 py-2.5">
                            {message.text ? (
                              <MarkdownMessage
                                content={message.text}
                                linkIndex={messageLinkIndex}
                                onEntityClick={handleEntityClick}
                                isEn={isEn}
                              />
                            ) : (
                              <div className="flex items-center gap-2 text-xs text-zinc-400">
                                <LoaderCircle className="h-3.5 w-3.5 animate-spin text-zinc-300" />
                                <span>{t.aiTutorLoading}</span>
                              </div>
                            )}
                            {isStreamingLast && message.text && (
                              <span
                                aria-hidden="true"
                                className="ml-0.5 inline-block h-3 w-1.5 animate-pulse bg-zinc-300 align-middle"
                              />
                            )}
                          </div>
                        )}
                        {message.role === 'user' && (
                          <UserRound className="mt-1.5 h-4 w-4 shrink-0 text-zinc-500" />
                        )}
                      </div>
                    );
                  })}
                </div>
              </>
            )}

            {error && (
              <p className="mt-3 rounded-xl border border-white/15 bg-white/[0.06] px-3 py-2 text-xs text-zinc-200">
                {error}
              </p>
            )}
          </div>
        )}

        {/* Rodapé com moldura unificada (oculto na tela de histórico para manter foco na lista) */}
        {!historyOpen && (
          <div className="shrink-0 border-t border-white/10 p-3">
          <form onSubmit={handleSubmit}>
            <div className="rounded-xl border border-white/10 bg-zinc-950/70 transition focus-within:border-white/30">
              {!blocked && (chatStructure || showAttachShortcut) && (
                <div className="flex flex-wrap items-center gap-1.5 border-b border-white/8 px-2.5 py-1.5">
                  {chatStructure ? (
                    (() => {
                      const multiList =
                        structure?.id === chatStructure.id &&
                        Array.isArray(contextExtras?.selectedStructures) &&
                        contextExtras.selectedStructures.length >= 2
                          ? contextExtras.selectedStructures
                          : null;
                      const multiTooltip = multiList
                        ? multiList
                            .map((item) => getStructureLabel(item, anatomyLanguage))
                            .filter(Boolean)
                            .join(', ')
                        : undefined;
                      const pillLabel = multiList
                        ? isEn
                          ? `${multiList.length} structures`
                          : `${multiList.length} estruturas`
                        : chatStructureName;
                      return (
                        <span
                          title={multiTooltip}
                          className="inline-flex max-w-full items-center gap-1 rounded-md border border-white/12 bg-white/[0.07] px-2 py-0.5 text-[11px] font-medium text-zinc-100"
                        >
                          <span className="truncate">{pillLabel}</span>
                          <button
                            type="button"
                            onClick={handleDetachContext}
                            aria-label={t.aiTutorDetachContext}
                            title={t.aiTutorDetachContext}
                            className="shrink-0 rounded text-zinc-400 transition hover:text-white"
                          >
                            <X className="h-3 w-3" />
                          </button>
                        </span>
                      );
                    })()
                  ) : (
                    <span className="text-[10px] text-zinc-500">{t.aiTutorGeneralChat}</span>
                  )}

                  {showAttachShortcut && (
                    <button
                      type="button"
                      onClick={handleAttach3dContext}
                      className="max-w-full truncate rounded-md px-1.5 py-0.5 text-[11px] text-zinc-400 transition hover:bg-white/8 hover:text-zinc-100"
                    >
                      {t.aiTutorAttachPrefix} {selected3dName}
                    </button>
                  )}
                </div>
              )}

              <div className="flex items-end gap-2 px-2.5 py-2">
                <textarea
                  ref={textareaRef}
                  rows={1}
                  maxLength={500}
                  value={input}
                  disabled={!canInteract || loading}
                  onChange={(event) => setInput(event.target.value)}
                  onKeyDown={handleTextareaKeyDown}
                  aria-label={inputPlaceholder}
                  placeholder={inputPlaceholder}
                  className="custom-scrollbar max-h-24 min-w-0 flex-1 resize-none overflow-hidden bg-transparent py-1.5 text-base leading-snug text-zinc-100 placeholder:text-zinc-500 focus:outline-none sm:text-xs"
                />
                {loading ? (
                  <button
                    type="button"
                    onClick={abortActiveStream}
                    aria-label={t.aiTutorStop}
                    title={t.aiTutorStop}
                    className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-white/20 bg-white/10 text-white transition hover:bg-white/20"
                  >
                    <Square className="h-3 w-3 fill-current" />
                  </button>
                ) : (
                  <button
                    type="submit"
                    disabled={!canInteract || input.trim().length === 0}
                    aria-label={t.aiTutorSend}
                    className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-white text-zinc-950 transition hover:bg-zinc-200 disabled:cursor-not-allowed disabled:opacity-35"
                  >
                    <Send className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>
            </div>
          </form>
          <p className="mt-2 text-[9px] leading-relaxed text-zinc-500">
            {t.aiTutorDisclaimer}
          </p>
          </div>
        )}
      </section>
    </aside>
  );
}
