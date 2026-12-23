// Espelham MAX_HISTORY_MESSAGES e MAX_MESSAGE_LENGTH de api/chat.js (há teste que garante a igualdade).
export const TUTOR_HISTORY_MESSAGES = 6;
export const TUTOR_HISTORY_MESSAGE_CHARS = 500;

/**
 * Recorta o histórico no mesmo formato que o servidor usa: só as últimas mensagens,
 * cada uma limitada. Assim o tamanho do pedido não cresce com a conversa.
 */
export function buildRequestHistory(messages) {
  if (!Array.isArray(messages)) return [];
  return messages
    .filter(
      (m) =>
        (m?.role === 'user' || m?.role === 'assistant') &&
        typeof m.text === 'string' &&
        m.text.trim().length > 0,
    )
    .slice(-TUTOR_HISTORY_MESSAGES)
    .map((m) => ({
      role: m.role,
      text: m.text.replace(/\s+/g, ' ').trim().slice(0, TUTOR_HISTORY_MESSAGE_CHARS),
    }));
}
