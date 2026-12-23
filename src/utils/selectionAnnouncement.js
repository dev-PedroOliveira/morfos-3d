import { getAnatomyName } from '../i18n/localeHelpers.js';

/**
 * Frase que o leitor de tela ouve quando a seleção muda. Vazia sem seleção e durante o quiz,
 * em que o nome entregaria a resposta. Texto igual ao anterior não é lido de novo.
 */
export function getSelectionAnnouncement({
  structure,
  landmark = null,
  selectedCount = 1,
  quizActive = false,
  anatomyLanguage,
  t,
}) {
  if (quizActive || !structure) return '';
  const name = getAnatomyName(structure, anatomyLanguage);
  if (!name) return '';
  if (landmark) return t.landmarkAnnouncement(getAnatomyName(landmark, anatomyLanguage), name);
  return selectedCount > 1
    ? t.multiSelectionAnnouncement(name, selectedCount)
    : t.selectionAnnouncement(name);
}
