/**
 * Margens que as barras e os painéis ocupam sobre o palco, em px. A câmera centraliza o corpo
 * no que sobra. `quizInsets` já vem medido do painel do quiz; o Laboratório usa só ele.
 */
export function getStageInsets({
  width,
  height,
  labOpen = false,
  quizActive = false,
  organsVisible = false,
  toolRows = 0,
  dockOpen = false,
  tutorOpen = false,
  cutPanelOpen = false,
  quizInsets,
}) {
  if (labOpen) return quizInsets;
  const phone = width < 768;
  const wide = width >= 1280;

  const base = {
    top: phone || quizActive ? 56 : organsVisible ? 130 : 92,
    right: wide && dockOpen ? 376 : 0,
    bottom: phone ? 70 : width >= 1024 ? 68 : 124,
    left: wide && tutorOpen ? 368 : 0,
  };
  // O controle de Separação e o aviso de seleção múltipla ficam logo acima das ferramentas
  if (!phone) base.bottom += 44 * toolRows;
  // Fora do desktop, os painéis abrem como folha na base
  if (!wide && tutorOpen) base.bottom = Math.round(height * (phone ? 0.7 : 0.76)) + 12;
  else if (!wide && dockOpen) base.bottom = phone ? 92 : 140;
  else if (phone && cutPanelOpen) base.bottom = Math.round(Math.min(height * 0.48, 330)) + 12;

  return Object.fromEntries(
    Object.entries(base).map(([side, value]) => [side, Math.max(value, quizInsets[side])]),
  );
}
