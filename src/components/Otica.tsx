import { useEffect, useRef, useState } from 'react';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

const ITENS = [
  { nome: 'Armação Fio, aço escovado', preco: 'R$ 540' },
  { nome: 'Armação Fio, infantil', preco: 'R$ 390' },
  { nome: 'Par de lentes, visão simples', preco: 'R$ 320' },
  { nome: 'Par de lentes, multifocais', preco: 'R$ 1.180' },
  { nome: 'Ajuste de haste e plaqueta', preco: 'Sem custo' },
];

export const Otica = ({ com3D }: { com3D: boolean }) => {
  const secao = useRef<HTMLElement>(null);
  const [parte, setParte] = useState(0);
  useEffect(() => {
    if (!com3D) return;
    const t = ScrollTrigger.create({
      trigger: secao.current!,
      start: 'top top',
      end: 'bottom bottom',
      onUpdate: ({ progress }) => setParte(progress < 0.52 ? 0 : 1),
    });
    return () => t.kill();
  }, [com3D]);

  return (
    <section id="otica" className="otica" data-cena ref={secao} aria-labelledby="otica-titulo">
      <div className="otica-palco">
        <img className="foto" src="/fotos/oculos.webp" alt="Óculos redondos de aço com ponteiras azuis, apoiados na mesa da ótica" width="1440" height="900" loading="lazy" />
        <div className="otica-textos">
          <div className={`etapa ${parte === 0 ? 'ativa' : ''}`}>
            <h2 id="otica-titulo">Da receita para a mesa</h2>
            <p>
              A ótica fica na sala ao lado. Medimos a distância entre as pupilas com régua de aço, montamos as lentes
              e ajustamos as hastes com você sentado aqui.
            </p>
          </div>
          <div className={`etapa ${parte === 1 ? 'ativa' : ''}`}>
            <h3>Armações e lentes</h3>
            <dl>
              {ITENS.map((i) => (
                <div key={i.nome}>
                  <dt>{i.nome}</dt>
                  <dd>{i.preco}</dd>
                </div>
              ))}
            </dl>
            <p className="nota">Valores de exemplo. Montagem em até cinco dias úteis.</p>
          </div>
        </div>
      </div>
    </section>
  );
};
