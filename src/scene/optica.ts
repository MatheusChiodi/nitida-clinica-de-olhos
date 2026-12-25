import * as THREE from 'three';
import { QUADRO, desenharQuadro } from '../lib/quadro';
import { quality } from '../lib/device';

const alta = quality === 'high';

/** Uniforms da parede, compartilhados entre a própria parede e todas as lentes. */
export const parede = {
  uQuadro: { value: null as THREE.Texture | null },
  uDensidade: { value: 200 },
  uDesfoque: { value: 0.31 },
};

export const prepararParede = (maxAnisotropia: number) => {
  const largura = alta ? 2400 : 1536;
  const textura = new THREE.CanvasTexture(desenharQuadro(largura));
  textura.colorSpace = THREE.SRGBColorSpace;
  textura.anisotropy = Math.min(8, maxAnisotropia);
  textura.generateMipmaps = true;
  textura.minFilter = THREE.LinearMipmapLinearFilter;
  parede.uQuadro.value = textura;
  parede.uDensidade.value = largura / QUADRO.largura;
};

/** A parede inteira como função: quadro retroiluminado, moldura, sombra e luz da sala. */
export const PAREDE_GLSL = /* glsl */ `
uniform sampler2D uQuadro;
uniform float uDensidade;
const vec2 MEIO = vec2(${(QUADRO.largura / 2).toFixed(2)}, ${(QUADRO.altura / 2).toFixed(2)});
float caixaQuadro(vec2 p, float r) {
  vec2 d = abs(p) - MEIO + r;
  return length(max(d, 0.0)) + min(max(d.x, d.y), 0.0) - r;
}
float ruidoP(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  #define HP(q) fract(sin(dot(q, vec2(127.1, 311.7))) * 43758.5453)
  return mix(mix(HP(i), HP(i + vec2(1., 0.)), f.x), mix(HP(i + vec2(0., 1.)), HP(i + vec2(1., 1.)), f.x), f.y);
}
vec3 corParede(vec2 p, float lod, float borda) {
  float d = caixaQuadro(p, 0.22);
  // Parede pintada: janela à esquerda, queda de luz para o chão, luz do quadro vazando.
  float janela = exp(-pow((p.x + 15.0) * 0.055, 2.0) - pow((p.y - 5.0) * 0.05, 2.0));
  vec3 c = vec3(0.57, 0.74, 0.87) * (0.62 + 0.66 * janela + 0.012 * p.y);
  c += vec3(0.80, 0.90, 1.0) * 0.17 * exp(-max(d, 0.0) * 0.62);
  c *= 1.0 - 0.34 * exp(-pow(max(caixaQuadro(p + vec2(-0.22, 0.42), 0.4), 0.0) * 2.1, 2.0));
  c *= 0.985 + 0.03 * ruidoP(p * 9.0) * step(lod, 1.5);
  // Moldura de alumínio com filete claro em cima.
  vec3 moldura = vec3(0.46, 0.53, 0.58) * (0.7 + 0.5 * smoothstep(-MEIO.y, MEIO.y, p.y)) + 0.35 * smoothstep(0.03, 0.0, abs(d - 0.13));
  c = mix(c, moldura, smoothstep(borda, -borda, d - 0.16));
  // Acrílico aceso por trás, um pouco mais forte no centro.
  vec3 papel = textureLod(uQuadro, p / (MEIO * 2.0) + 0.5, lod).rgb;
  papel *= vec3(1.75, 1.92, 2.0) * (1.0 - 0.10 * dot(p / MEIO, p / MEIO) * 0.5);
  c = mix(c, papel, smoothstep(borda, -borda, d));
  return c;
}
/** Disco de amostras: desfoque de lente fotográfica, não de caixa. */
vec3 paredeDesfocada(vec2 p, float r, int n) {
  if (r < 0.004) return corParede(p, 0.0, 0.006 + fwidth(p.x));
  // Longe do quadro a parede já é lisa: uma amostra basta.
  if (caixaQuadro(p, 0.22) > r + 0.8) return corParede(p, 2.0, 0.01);
  float lod = max(0.0, log2(r * uDensidade * 2.6 / sqrt(float(n))));
  float borda = 0.01 + r * 1.6 / sqrt(float(n));
  vec3 soma = vec3(0.0);
  float peso = 0.0;
  for (int i = 0; i < n; i++) {
    float k = (float(i) + 0.5) / float(n);
    float a = float(i) * 2.39996323;
    float w = 0.8 + 0.5 * k;
    soma += corParede(p + vec2(cos(a), sin(a)) * sqrt(k) * r, lod, borda) * w;
    peso += w;
  }
  return soma / peso;
}
`;

export const materialParede = () =>
  new THREE.ShaderMaterial({
    uniforms: parede,
    vertexShader: /* glsl */ `
      varying vec2 vP;
      void main() {
        vec4 w = modelMatrix * vec4(position, 1.0);
        vP = w.xy;
        gl_Position = projectionMatrix * viewMatrix * w;
      }`,
    fragmentShader: /* glsl */ `
      varying vec2 vP;
      uniform float uDesfoque;
      ${PAREDE_GLSL}
      void main() {
        float grao = fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453) - 0.5;
        gl_FragColor = vec4(paredeDesfocada(vP, uDesfoque, ${alta ? 44 : 22}) * (1.0 + grao * 0.022), 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });

export type Optica = {
  uCentro: { value: THREE.Vector3 };
  uRaio: { value: number };
  /** Potência em 1/distância focal: positiva aumenta, negativa reduz. */
  uPotencia: { value: number };
  uTurvo: { value: number };
  uPrisma: { value: THREE.Vector2 };
  /** Quanto do que se vê pela lente vem do traçado até a parede. */
  uMistura: { value: number };
  /** Dispersão: quanto o índice muda do vermelho ao azul. */
  uDispersao: { value: number };
};

export const novaOptica = (raio: number, potencia: number, turvo: number, mistura = 1, dispersao = 0.075): Optica => ({
  uCentro: { value: new THREE.Vector3() },
  uRaio: { value: raio },
  uPotencia: { value: potencia },
  uTurvo: { value: turvo },
  uPrisma: { value: new THREE.Vector2() },
  uMistura: { value: mistura },
  uDispersao: { value: dispersao },
});

/**
 * Vidro de verdade para as lentes: o MeshPhysicalMaterial cuida dos reflexos e
 * do antirreflexo; a transmissão traça o raio refratado até a parede, um por
 * cor, o que dá aumento, borda lapidada e aberração cromática nítidos.
 */
export const aplicarOptica = (material: THREE.MeshPhysicalMaterial, optica: Optica) => {
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, optica, { uQuadro: parede.uQuadro, uDensidade: parede.uDensidade });
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vMundo;')
      .replace('#include <fog_vertex>', '#include <fog_vertex>\nvMundo = (modelMatrix * vec4(transformed, 1.0)).xyz;');
    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <clipping_planes_pars_fragment>',
        `#include <clipping_planes_pars_fragment>
        varying vec3 vMundo;
        uniform vec3 uCentro;
        uniform float uRaio, uPotencia, uTurvo, uMistura, uDispersao;
        uniform vec2 uPrisma;
        ${PAREDE_GLSL}
        vec2 raioNaParede(vec3 dir, float indice) {
          vec2 r = (vMundo - uCentro).xy;
          float k = length(r) / uRaio;
          vec2 desvio = -r * uPotencia * indice * (1.0 + uDispersao * 4.5 * k * k);
          // Borda lapidada: o prisma do bisel joga o raio para fora.
          float bisel = smoothstep(0.905, 0.995, k);
          desvio += normalize(r + 1e-5) * bisel * bisel * 0.55 * indice;
          return vMundo.xy + (dir.xy / -dir.z + desvio) * vMundo.z + uPrisma;
        }`
      )
      .replace(
        '#include <transmission_fragment>',
        `#include <transmission_fragment>
        {
          vec3 dir = normalize(vMundo - cameraPosition);
          float k = length((vMundo - uCentro).xy) / uRaio;
          vec3 visto;
          #define AMOSTRA(i) paredeDesfocada(raioNaParede(dir, i), uTurvo + smoothstep(0.89, 0.97, k) * 0.32, ${alta ? 16 : 9})
          visto.r = AMOSTRA(1.0 - uDispersao).r;
          visto.g = AMOSTRA(1.0).g;
          visto.b = AMOSTRA(1.0 + uDispersao).b;
          // Absorção do vidro cresce com o caminho dentro dele, junto da borda.
          visto *= mix(vec3(0.955, 0.975, 0.975), vec3(0.50, 0.66, 0.70), smoothstep(0.80, 1.0, k) * 0.75);
          float f = 0.04 + 0.96 * pow(1.0 - saturate(dot(normalize(vNormal), normalize(vViewPosition))), 5.0);
          totalDiffuse = mix(totalDiffuse, visto * (1.0 - f), uMistura);
        }`
      );
  };
  material.customProgramCacheKey = () => 'optica-nitida';
  return material;
};
