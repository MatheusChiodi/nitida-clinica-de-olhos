import * as THREE from 'three';

const sorteio = (semente: number) => () => {
  semente = (semente * 1664525 + 1013904223) >>> 0;
  return semente / 4294967296;
};

const pintar = (l: number, a: number, desenho: (c: CanvasRenderingContext2D) => void, cor = false) => {
  const tela = document.createElement('canvas');
  tela.width = l;
  tela.height = a;
  desenho(tela.getContext('2d')!);
  const t = new THREE.CanvasTexture(tela);
  t.anisotropy = 8;
  if (cor) t.colorSpace = THREE.SRGBColorSpace;
  return t;
};

/** Direção da escova em cada ponto de um disco escovado em círculos. */
const mapaCircular = () => {
  const n = 256;
  const dados = new Uint8Array(n * n * 4);
  for (let y = 0; y < n; y++)
    for (let x = 0; x < n; x++) {
      const a = Math.atan2(y - n / 2 + 0.5, x - n / 2 + 0.5) + Math.PI / 2;
      dados.set([Math.cos(a) * 127 + 128, Math.sin(a) * 127 + 128, 255, 255], (y * n + x) * 4);
    }
  const t = new THREE.DataTexture(dados, n, n);
  t.minFilter = t.magFilter = THREE.LinearFilter;
  t.needsUpdate = true;
  return t;
};

/**
 * Alumínio escovado em círculos. Os riscos são calculados no shader, então
 * continuam finos com a câmera a poucos centímetros.
 */
export const aluminioTorneado = () => {
  const m = new THREE.MeshPhysicalMaterial({
    color: '#a3aeb6',
    metalness: 1,
    roughness: 0.34,
    anisotropy: 0.72,
    anisotropyMap: mapaCircular(),
  });
  m.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vLocal;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvLocal = position;');
    s.fragmentShader = s.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
        varying vec3 vLocal;
        float h1(float x) { return fract(sin(x * 91.345) * 47453.5453); }
        float risco(float r, float a, float f) {
          float x = r * f, i = floor(x);
          float g = mix(h1(i), h1(i + 1.0), smoothstep(0.0, 1.0, fract(x)));
          float some = 1.0 - smoothstep(0.25, 0.9, fwidth(x));
          return (g - 0.5) * some * (0.6 + 0.4 * sin(a * 3.0 + h1(i) * 40.0));
        }`
      )
      .replace(
        '#include <roughnessmap_fragment>',
        `#include <roughnessmap_fragment>
        float rr = length(vLocal.xy), aa = atan(vLocal.y, vLocal.x);
        float fio = risco(rr, aa, 34.0) * 0.5 + risco(rr, aa, 120.0) + risco(rr, aa, 330.0) * 0.8;
        float marca = sin(vLocal.x * 2.1 + sin(vLocal.y * 1.7) * 1.3) * sin(vLocal.y * 2.6 + 1.0);
        roughnessFactor = clamp(roughnessFactor + fio * 0.16 + marca * 0.035, 0.12, 0.9);
        diffuseColor.rgb *= 1.0 + fio * 0.13;`
      );
  };
  return m;
};

export const acoPolido = () =>
  new THREE.MeshPhysicalMaterial({ color: '#d5dade', metalness: 1, roughness: 0.17, roughnessMap: manchas(), clearcoat: 0.15, clearcoatRoughness: 0.3 });

export const anodizado = () =>
  new THREE.MeshPhysicalMaterial({ color: '#18222a', metalness: 0.75, roughness: 0.46, clearcoat: 0.2, clearcoatRoughness: 0.5 });

let cacheManchas: THREE.Texture | null = null;
/** Variação de rugosidade: marcas de dedo muito leves e micro riscos. */
export const manchas = () => {
  if (cacheManchas) return cacheManchas;
  const s = sorteio(7);
  cacheManchas = pintar(512, 512, (c) => {
    c.fillStyle = 'rgb(255,190,255)';
    c.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 46; i++) {
      const x = s() * 512, y = s() * 512, r = 20 + s() * 90;
      const g = c.createRadialGradient(x, y, 0, x, y, r);
      const v = s() > 0.5 ? 255 : 130;
      g.addColorStop(0, `rgba(255,${v},255,${0.12 + s() * 0.2})`);
      g.addColorStop(1, `rgba(255,${v},255,0)`);
      c.fillStyle = g;
      c.fillRect(0, 0, 512, 512);
    }
    for (let i = 0; i < 260; i++) {
      const x = s() * 512, y = s() * 512, a = s() * 6.3, l = 6 + s() * 46;
      c.strokeStyle = `rgba(255,255,255,${0.08 + s() * 0.25})`;
      c.lineWidth = 0.5 + s() * 0.5;
      c.beginPath();
      c.moveTo(x, y);
      c.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l);
      c.stroke();
    }
  });
  cacheManchas.wrapS = cacheManchas.wrapT = THREE.RepeatWrapping;
  return cacheManchas;
};

/** Tampo mineral claro: grãos finos de três tons, sem emenda ao repetir. */
export const tampo = () => {
  const n = 1024;
  const s = sorteio(21);
  const grao = (cor: boolean) => {
    const r = sorteio(99);
    return pintar(n, n, (c) => {
      c.fillStyle = cor ? '#8fa1ac' : 'rgb(255,128,0)';
      c.fillRect(0, 0, n, n);
      const tons = cor ? ['#74889a', '#bccad2', '#556a77', '#8296a1'] : ['rgb(255,96,0)', 'rgb(255,150,0)', 'rgb(255,86,0)', 'rgb(255,140,0)'];
      for (let i = 0; i < 15000; i++) {
        const x = r() * n, y = r() * n, a = r() * 6.3;
        const t = 0.5 + r() * r() * 2.6, k = Math.floor(r() * r() * 4);
        c.fillStyle = tons[k];
        c.globalAlpha = 0.25 + r() * 0.6;
        for (const dx of x < 8 ? [0, n] : x > n - 8 ? [0, -n] : [0])
          for (const dy of y < 8 ? [0, n] : y > n - 8 ? [0, -n] : [0]) {
            c.beginPath();
            c.ellipse(x + dx, y + dy, t, t * (0.45 + (i % 7) * 0.08), a, 0, 6.3);
            c.fill();
          }
      }
    }, cor);
  };
  void s;
  const map = grao(true), roughnessMap = grao(false);
  for (const t of [map, roughnessMap]) {
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(1 / 2.2, 1 / 2.2);
  }
  return new THREE.MeshPhysicalMaterial({ map, roughnessMap, roughness: 0.92, specularIntensity: 0.75 });
};

export const gravacao = (texto: string, cor = '#1b262d', corpo = 120) => {
  const t = pintar(512, 192, (c) => {
    c.font = `600 ${corpo}px "Archivo Expandida"`;
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillStyle = cor;
    c.fillText(texto, 256, 100);
  }, true);
  return new THREE.MeshStandardMaterial({ map: t, transparent: true, roughness: 0.75, metalness: 0.1, polygonOffset: true, polygonOffsetFactor: -2, depthWrite: false });
};

/** Régua de aço da ótica, em milímetros. */
export const regua = () =>
  pintar(2048, 220, (c) => {
    c.fillStyle = '#d2d8dc';
    c.fillRect(0, 0, 2048, 220);
    const s = sorteio(5);
    for (let i = 0; i < 900; i++) {
      c.fillStyle = s() > 0.5 ? 'rgba(255,255,255,.10)' : 'rgba(60,80,95,.08)';
      c.fillRect(s() * 2048 - 300, s() * 220, 300 + s() * 900, 0.6 + s());
    }
    c.fillStyle = '#13202a';
    c.textAlign = 'center';
    c.font = '600 42px "Archivo Expandida"';
    for (let i = 0; i <= 150; i++) {
      const x = 40 + i * 13.1;
      const alto = i % 10 === 0 ? 74 : i % 5 === 0 ? 56 : 38;
      c.fillRect(x - 1.2, 0, 2.4, alto);
      if (i % 10 === 0 && i > 0 && i < 150) c.fillText(String(i), x, 122);
    }
    c.font = '500 28px "Atkinson Next"';
    c.textAlign = 'left';
    c.fillText('Nítida. Distância pupilar em milímetros', 44, 192);
  }, true);

/** Cartão de leitura de perto: o mesmo quadro, na escala da mão. */
export const cartao = () =>
  pintar(1024, 1434, (c) => {
    c.fillStyle = '#f7f9fa';
    c.fillRect(0, 0, 1024, 1434);
    const s = sorteio(3);
    for (let i = 0; i < 5000; i++) {
      c.fillStyle = `rgba(90,110,125,${s() * 0.05})`;
      c.fillRect(s() * 1024, s() * 1434, 1 + s() * 5, 1);
    }
    c.fillStyle = '#0c1c28';
    c.font = '700 74px "Archivo Expandida"';
    c.fillText('Leitura de perto', 84, 164);
    const linhas: [number, string][] = [
      [62, 'Bula de remédio,'], [62, 'cardápio à meia-luz,'], [48, 'o número do ônibus que vem vindo,'],
      [40, 'a legenda do filme sem apertar os olhos,'], [32, 'o ponto do bordado, a escala do violão,'],
      [27, 'o recado que alguém deixou na porta da geladeira,'], [22, 'a data de validade do iogurte, o prazo no rodapé do contrato,'],
      [18, 'e esta linha, que quase ninguém lê na primeira tentativa.'],
    ];
    let y = 290;
    for (const [corpo, texto] of linhas) {
      c.font = `500 ${corpo}px "Atkinson Next"`;
      c.fillText(texto, 84, y);
      y += corpo * 1.75;
    }
    c.fillStyle = '#1f6feb';
    c.fillRect(84, y + 16, 210, 8);
    c.fillStyle = '#4c6674';
    c.font = '500 26px "Atkinson Next"';
    c.fillText('Segure a 40 centímetros dos olhos.', 84, 1340);
  }, true);

/**
 * Máscara da luz principal da mesa: o desenho de uma janela, em baixa
 * resolução de propósito para a sombra dos caixilhos sair macia.
 */
export const luzDeJanela = () => {
  const t = pintar(48, 48, (c) => {
    c.fillStyle = '#4c5157';
    c.fillRect(0, 0, 48, 48);
    c.fillStyle = '#ffffff';
    for (const x of [3, 18, 33]) for (const y of [2, 25]) c.fillRect(x, y, 12, 20);
  });
  t.generateMipmaps = false;
  t.minFilter = THREE.LinearFilter;
  return t;
};
