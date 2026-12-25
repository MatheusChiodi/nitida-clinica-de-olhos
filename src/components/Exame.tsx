import { useEffect, useRef, useState } from 'react';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

/** Onde cada etapa termina no progresso da seção; casa com o giro do foróptero. */
const LIMITES = [0.23, 0.45, 0.67, 0.8];

export const Exame = ({ com3D }: { com3D: boolean }) => {
  const secao = useRef<HTMLElement>(null);
  const [etapa, setEtapa] = useState(0);
  const [lente, setLente] = useState<0 | 1>(0);

  useEffect(() => {
    if (!com3D) return;
    const t = ScrollTrigger.create({
      trigger: secao.current!,
      start: 'top top',
      end: 'bottom bottom',
      onUpdate: ({ progress }) => {
        const i = LIMITES.findIndex((l) => progress < l);
        setEtapa(i < 0 ? 4 : i);
      },
    });
    return () => t.kill();
  }, [com3D]);

  const comparar = (qual: 0 | 1) => {
    setLente(qual);
    if (com3D) void import('../scene/estado').then((m) => m.escolherLente(qual));
  };
  const irPara = (i: number) => {
    if (!com3D || etapa === i) return;
    const s = secao.current!;
    const curso = s.offsetHeight - window.innerHeight;
    window.scrollTo({ top: s.offsetTop + curso * (LIMITES[i] - 0.1) });
  };
  const classe = (i: number) => `etapa ${etapa === i ? 'ativa' : ''}`;

  return (
    <section id="consulta" className="exame" data-cena ref={secao} aria-labelledby="exame-titulo">
      <div className="exame-palco">
        <img className="foto" src="/fotos/foroptero.webp" alt="Disco de alumínio do foróptero com lentes de prova diante do quadro de letras" width="1440" height="900" loading="lazy" />
        <div className={`exame-textos ${com3D && etapa === 4 ? "fora" : ""}`}>
          <h2 id="exame-titulo">A consulta, uma lente por vez</h2>
          <ol>
            <li className={classe(0)}>
              <h3>Primeiro, conversa</h3>
              <p>Dez minutos sem aparelho nenhum. O que incomoda, a que horas incomoda, quanto tempo você passa na tela e que remédio toma.</p>
            </li>
            <li className={classe(1)}>
              <h3>Depois, medida</h3>
              <p>Olho direito, olho esquerdo, pressão ocular. A primeira lente do foróptero quase sempre embaça. É de propósito: a gente parte de longe e vem chegando.</p>
            </li>
            <li className={classe(2)}>
              <h3>Melhor com a 1 ou com a 2?</h3>
              <p>Não existe resposta errada. Pode pedir para voltar, piscar, pensar e comparar de novo.</p>
              <div className="comparar" role="group" aria-label="Comparar lentes" onFocus={() => irPara(2)}>
                <button type="button" aria-pressed={lente === 0} onClick={() => comparar(0)}>Lente 1</button>
                <button type="button" aria-pressed={lente === 1} onClick={() => comparar(1)}>Lente 2</button>
              </div>
            </li>
            <li className={classe(3)}>
              <h3>É esta</h3>
              <p>Quando você para de hesitar, anotamos o grau e explicamos o que ele quer dizer. A receita sai impressa, e você usa onde quiser.</p>
            </li>
          </ol>
        </div>
      </div>
    </section>
  );
};
