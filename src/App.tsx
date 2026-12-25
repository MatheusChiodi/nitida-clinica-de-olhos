import { Component, lazy, Suspense, useCallback, useEffect, useState, type ReactNode } from 'react';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { hasWebGL } from './lib/device';
import { prefersReducedMotion, trackProgress, useSmoothScroll } from './lib/scroll';
import { Abertura } from './components/Abertura';
import { Agenda } from './components/Agenda';
import { Exame } from './components/Exame';
import { Onde } from './components/Onde';
import { Otica } from './components/Otica';
import { Precos } from './components/Precos';
import { Rodape } from './components/Rodape';
import { Teste } from './components/Teste';
import { Topo } from './components/Topo';

const Cena = lazy(async () => {
  // O quadro é desenhado com as fontes da página: espera por elas.
  const [modulo] = await Promise.all([
    import('./scene/Cena'),
    document.fonts.load('700 40px "Archivo Expandida"'),
    document.fonts.load('500 40px "Atkinson Next"'),
  ]);
  return modulo;
});

const usar3D = hasWebGL && !prefersReducedMotion();

/** Se a cena falhar, a página continua inteira, com as fotos no lugar. */
class Protecao extends Component<{ children: ReactNode; aoFalhar: () => void }, { falhou: boolean }> {
  state = { falhou: false };
  static getDerivedStateFromError() {
    return { falhou: true };
  }
  componentDidCatch() {
    this.props.aoFalhar();
  }
  render() {
    return this.state.falhou ? null : this.props.children;
  }
}

export const App = () => {
  const [com3D, setCom3D] = useState(usar3D);
  const [pronta, setPronta] = useState(false);
  const [ativa, setAtiva] = useState(true);
  const [motivo, setMotivo] = useState('');
  useSmoothScroll();

  useEffect(() => {
    if (!com3D) {
      ScrollTrigger.refresh();
      return;
    }
    const por = (id: string) => document.getElementById(id)!;
    const limpar = [
      trackProgress('abertura', por('inicio'), { start: 'top top', end: 'bottom top' }),
      trackProgress('exame', por('consulta'), { start: 'top top', end: 'bottom bottom' }),
      trackProgress('otica', por('otica'), { start: 'top bottom', end: 'bottom bottom' }),
      trackProgress('agenda', por('agendar'), { start: 'top bottom', end: 'bottom bottom' }),
    ];
    const visiveis = new Set<Element>();
    const olho = new IntersectionObserver((entradas) => {
      entradas.forEach((e) => (e.isIntersecting ? visiveis.add(e.target) : visiveis.delete(e.target)));
      setAtiva(visiveis.size > 0);
    });
    document.querySelectorAll('[data-cena]').forEach((s) => olho.observe(s));
    // Alturas mudam quando o formulário troca de passo ou a fonte chega.
    const medir = new ResizeObserver(() => ScrollTrigger.refresh());
    medir.observe(document.querySelector('main')!);
    return () => {
      limpar.forEach((f) => f());
      olho.disconnect();
      medir.disconnect();
    };
  }, [com3D]);

  const escolherMotivo = useCallback((m: string) => setMotivo(m), []);

  return (
    <div className={`pagina ${com3D ? 'com3d' : 'sem3d'} ${pronta ? 'cena-pronta' : ''}`}>
      <a className="pular" href="#conteudo">Ir para o conteúdo</a>
      {com3D && (
        <div className="cena" aria-hidden="true">
          <Protecao aoFalhar={() => setCom3D(false)}>
            <Suspense fallback={null}>
              <Cena ativa={ativa} aoFicarPronta={() => setPronta(true)} />
            </Suspense>
          </Protecao>
        </div>
      )}
      <Topo />
      <main id="conteudo" tabIndex={-1}>
        <Abertura />
        <Exame com3D={com3D} />
        <Precos aoEscolher={escolherMotivo} />
        <Otica com3D={com3D} />
        <Teste />
        <Onde />
        <Agenda motivoInicial={motivo} />
      </main>
      <Rodape />
    </div>
  );
};
