import { Vector2, Vector3 } from 'three';

/**
 * Estado por quadro da cena. Objeto simples de propósito: muda a cada frame e
 * nunca deve provocar render do React.
 */
export const estado = {
  /** Progresso suavizado de cada trecho da página. */
  p: { abertura: 0, exame: 0, otica: 0, agenda: 0 },
  ponteiro: new Vector2(),
  ponteiroSuave: new Vector2(),
  /** 0..1: a lente de prova entrando em cena logo depois de carregar. */
  entrada: 0,
  /** Lente 1 ou lente 2 na etapa de comparação. */
  escolha: 0,
  escolhaSuave: 0,
  retrato: false,
  aspecto: 1.6,
  /** Em tela de pé, centro da área livre acima do texto da ótica (fração da altura). */
  livreOtica: 0.18,
  /** Centro da abertura ativa do foróptero. */
  abertura: new Vector3(-1.5, 1.7, 12),
  /** Centro da lente dos óculos usada no enquadramento final. */
  lenteOculos: new Vector3(),
  foco: new Vector3(0, 0, 12),
  bokeh: 2,
  /** Sem suavização: usado só para fotografar e medir a cena (`?medir`). */
  direto: false,
  acordar: () => {},
};

export const MESA_Y = -6.5;
export const PLANO_LENTE = 12;

export const limitar = (x: number) => Math.min(1, Math.max(0, x));
/** Trecho a..b de um progresso, com entrada e saída suaves. */
export const trecho = (p: number, a: number, b: number) => {
  const t = limitar((p - a) / (b - a));
  return t * t * t * (t * (t * 6 - 15) + 10);
};
export const mistura = (a: number, b: number, t: number) => a + (b - a) * t;

export const escolherLente = (qual: 0 | 1) => {
  estado.escolha = qual;
  estado.acordar();
};
