/**
 * O quadro de letras é a peça central da marca e existe em dois lugares: no
 * HTML (o h1) e na parede da cena 3D. As medidas ficam aqui para os dois
 * coincidirem. Unidade: 1 = 10 cm na cena.
 */
export const QUADRO = { largura: 9.6, altura: 12.6 };

/** `caixa` é a altura da maiúscula; `y` é a linha de base, com 0 no centro do quadro. */
export const LINHAS = [
  { texto: 'LEIA', caixa: 2.3, y: 3.2, acuidade: '0,1' },
  { texto: 'ATÉ A', caixa: 1.55, y: 0.85, acuidade: '0,2' },
  { texto: 'ÚLTIMA', caixa: 1.15, y: -1.05, acuidade: '0,3' },
  { texto: 'LINHA', caixa: 0.88, y: -2.5, acuidade: '0,4' },
  { texto: 'SEM PRESSA', caixa: 0.52, y: -3.62, acuidade: '0,6' },
  { texto: 'A GENTE TROCA AS LENTES', caixa: 0.32, y: -4.42, acuidade: '0,8' },
  { texto: 'E VOCÊ DIZ QUAL É MELHOR', caixa: 0.23, y: -5.08, acuidade: '1,0' },
];

/** Altura da maiúscula da Archivo em relação ao corpo da fonte. */
export const CAIXA_ALTA = 0.686;

export const FOV = 28;
/** Abertura vertical que mantém o enquadramento horizontal em telas em pé. */
export const fovPara = (aspecto: number) => {
  const meia = Math.tan((FOV * Math.PI) / 360);
  return aspecto >= 1 ? FOV : (Math.atan(meia / Math.max(aspecto, 0.42)) * 360) / Math.PI;
};

/** Onde a câmera está quando a página abre. */
export const cameraInicial = (aspecto: number) => {
  const z = 20;
  const alturaVisivel = 2 * z * Math.tan((fovPara(aspecto) * Math.PI) / 360);
  if (aspecto >= 1) {
    const larguraVisivel = alturaVisivel * aspecto;
    return { x: -Math.max(0, (larguraVisivel - QUADRO.largura) / 2 - 0.5), y: 2.25, z, alturaVisivel };
  }
  return { x: 0, y: QUADRO.altura / 2 + alturaVisivel * 0.1 - alturaVisivel / 2, z, alturaVisivel };
};

export const desenharQuadro = (largura: number) => {
  const tela = document.createElement('canvas');
  const escala = largura / QUADRO.largura;
  tela.width = largura;
  tela.height = Math.round(QUADRO.altura * escala);
  const c = tela.getContext('2d')!;
  c.fillStyle = '#ffffff';
  c.fillRect(0, 0, tela.width, tela.height);
  c.translate(tela.width / 2, tela.height / 2);
  c.scale(escala, escala);
  c.textBaseline = 'alphabetic';
  for (const linha of LINHAS) {
    // Desenha em corpo grande e reduz: o canvas arredonda fontes muito pequenas.
    const corpo = linha.caixa / CAIXA_ALTA / 100;
    c.save();
    c.translate(0, -linha.y);
    c.scale(corpo, corpo);
    c.fillStyle = '#0a1a26';
    c.textAlign = 'center';
    c.font = '700 100px "Archivo Expandida"';
    c.fillText(linha.texto, 0, 0);
    c.restore();
    c.save();
    c.translate(QUADRO.largura / 2 - 0.3, -linha.y);
    c.scale(0.0021, 0.0021);
    c.textAlign = 'right';
    c.fillStyle = '#52707f';
    c.font = '500 100px "Atkinson Next"';
    c.fillText(linha.acuidade, 0, 0);
    c.restore();
  }
  c.fillStyle = '#1f6feb';
  c.fillRect(-3.1, 2.86, 6.2, 0.07);
  c.save();
  c.translate(-QUADRO.largura / 2 + 0.3, 5.95);
  c.scale(0.0016, 0.0016);
  c.fillStyle = '#52707f';
  c.font = '500 100px "Atkinson Next"';
  c.fillText('Nítida, sala 2. Leitura a quatro metros.', 0, 0);
  c.restore();
  return tela;
};
