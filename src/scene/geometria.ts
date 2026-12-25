import * as THREE from 'three';

type Par = [raio: number, z: number];

/** Peça torneada em volta do eixo z, com cantos chanfrados a partir do perfil. */
export const tornear = (perfil: Par[], segmentos = 96) => {
  const pontos = perfil.map(([r, z]) => new THREE.Vector2(r, z));
  const g = new THREE.LatheGeometry(pontos, segmentos);
  g.rotateX(Math.PI / 2);
  return g;
};

/** Anel de seção retangular com chanfro. `z` cresce em direção à câmera. */
export const anel = (dentro: number, fora: number, atras: number, frente: number, chanfro: number, seg = 96) => {
  const c = chanfro;
  const quinas: Par[] = [
    [dentro, atras + c], [dentro, frente - c], [dentro + c, frente], [fora - c, frente],
    [fora, frente - c], [fora, atras + c], [fora - c, atras], [dentro + c, atras], [dentro, atras + c],
  ];
  // Vértices duplicados em cada quina mantêm as faces planas e o chanfro vivo.
  const g: THREE.BufferGeometry[] = [];
  for (let i = 0; i < quinas.length - 1; i++) g.push(tornear([quinas[i + 1], quinas[i]], seg));
  return juntar(g);
};

export const juntar = (partes: THREE.BufferGeometry[]) => {
  const pos: number[] = [], nor: number[] = [], uv: number[] = [], idx: number[] = [];
  let base = 0;
  for (const g of partes) {
    const p = g.attributes.position, n = g.attributes.normal, u = g.attributes.uv;
    for (let i = 0; i < p.count; i++) {
      pos.push(p.getX(i), p.getY(i), p.getZ(i));
      nor.push(n.getX(i), n.getY(i), n.getZ(i));
      uv.push(u ? u.getX(i) : 0, u ? u.getY(i) : 0);
    }
    if (g.index) for (let i = 0; i < g.index.count; i++) idx.push(g.index.getX(i) + base);
    else for (let i = 0; i < p.count; i++) idx.push(i + base);
    base += p.count;
    g.dispose();
  }
  const saida = new THREE.BufferGeometry();
  saida.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  saida.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  saida.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  saida.setIndex(idx);
  return saida;
};

/** Lente biconvexa com borda fina, eixo em z. */
export const lente = (raio: number, flecha: number, borda: number, seg = 96) => {
  const passos = 14;
  const face = (sinal: number): Par[] =>
    Array.from({ length: passos + 1 }, (_, i) => {
      const r = (raio * i) / passos;
      return [Math.max(r, 1e-4), sinal * (borda / 2 + flecha * (1 - (r / raio) ** 2))];
    });
  const frente = face(1).reverse();
  const tras = face(-1);
  return juntar([
    tornear(frente, seg),
    tornear([[raio, -borda / 2], [raio, borda / 2]], seg),
    tornear(tras, seg),
  ]);
};

/**
 * Varredura de uma seção elíptica ao longo de uma curva, com raio variável e
 * pontas arredondadas. Serve para hastes, ponte e braços das plaquetas.
 */
export const varrer = (
  curva: THREE.Curve<THREE.Vector3>,
  raio: (t: number) => [number, number],
  segmentos = 80,
  radial = 16,
  acima = new THREE.Vector3(0, 1, 0)
) => {
  const pos: number[] = [], uv: number[] = [], idx: number[] = [];
  const p = new THREE.Vector3(), t = new THREE.Vector3(), l = new THREE.Vector3(), c = new THREE.Vector3();
  const comprimento = curva.getLength();
  for (let i = 0; i <= segmentos; i++) {
    // Mais anéis perto das pontas, para a calota sair redonda.
    const u = 0.5 - 0.5 * Math.cos((Math.PI * i) / segmentos);
    curva.getPointAt(u, p);
    curva.getTangentAt(u, t);
    l.crossVectors(acima, t).normalize();
    c.crossVectors(t, l).normalize();
    const [ra, rb] = raio(u);
    const ponta = Math.min(u, 1 - u) * comprimento;
    const calota = Math.min(ra, rb);
    const k = ponta >= calota ? 1 : Math.sqrt(Math.max(0, 1 - (1 - ponta / calota) ** 2));
    for (let j = 0; j <= radial; j++) {
      const a = (j / radial) * Math.PI * 2;
      const x = Math.cos(a) * ra * k, y = Math.sin(a) * rb * k;
      pos.push(p.x + l.x * x + c.x * y, p.y + l.y * x + c.y * y, p.z + l.z * x + c.z * y);
      uv.push(j / radial, u * comprimento);
      if (i < segmentos && j < radial) {
        const q = i * (radial + 1) + j, r = q + radial + 1;
        idx.push(q, q + 1, r, q + 1, r + 1, r);
      }
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
};

export const curva = (...pontos: [number, number, number][]) =>
  new THREE.CatmullRomCurve3(pontos.map((p) => new THREE.Vector3(...p)), false, 'centripetal');
