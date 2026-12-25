import { useLayoutEffect, useRef } from 'react';
import { CAIXA_ALTA, cameraInicial, LINHAS, QUADRO } from '../lib/quadro';

export const Abertura = () => {
  const secao = useRef<HTMLElement>(null);

  // O quadro em HTML ocupa o mesmo lugar do quadro da cena 3D.
  useLayoutEffect(() => {
    const alinhar = () => {
      const el = secao.current!;
      const l = el.clientWidth, a = el.clientHeight;
      const cam = cameraInicial(l / a);
      const u = a / cam.alturaVisivel;
      el.style.setProperty('--u', `${u}px`);
      el.style.setProperty('--cx', `${l / 2 - cam.x * u}px`);
      el.style.setProperty('--cy', `${a / 2 + cam.y * u}px`);
    };
    alinhar();
    window.addEventListener('resize', alinhar);
    return () => window.removeEventListener('resize', alinhar);
  }, []);

  const linha = (i: number) => ({
    fontSize: `calc(var(--u) * ${LINHAS[i].caixa / CAIXA_ALTA})`,
    top: `calc(var(--u) * ${QUADRO.altura / 2 - LINHAS[i].y})`,
  });

  return (
    <section id="inicio" className="abertura" data-cena ref={secao}>
      <div
        className="quadro"
        style={{ width: `calc(var(--u) * ${QUADRO.largura})`, height: `calc(var(--u) * ${QUADRO.altura})` }}
      >
        <h1>
          {LINHAS.slice(0, 4).map((l, i) => (
            <span key={l.texto} style={linha(i)}>{l.texto} </span>
          ))}
        </h1>
        <p>
          {LINHAS.slice(4).map((l, i) => (
            <span key={l.texto} style={linha(i + 4)}>{l.texto} </span>
          ))}
        </p>
      </div>
      <div className="abertura-texto">
        <p className="chamada">Consulta sem pressa, exame lente por lente e óculos montados no mesmo endereço.</p>
        <div className="acoes">
          <a className="botao" href="#agendar">Agendar consulta</a>
          <a className="link" href="#precos">Ver preços</a>
        </div>
        <p className="dica">Passe a lente sobre o quadro para ler.</p>
      </div>
    </section>
  );
};
