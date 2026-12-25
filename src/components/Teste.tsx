import { useEffect, useRef, useState } from 'react';

type Direcao = 'direita' | 'baixo' | 'esquerda' | 'cima';
const DIRECOES: Direcao[] = ['direita', 'baixo', 'esquerda', 'cima'];
const GIRO: Record<Direcao, number> = { direita: 0, baixo: 90, esquerda: 180, cima: 270 };
const TECLAS: Record<string, Direcao> = { ArrowRight: 'direita', ArrowDown: 'baixo', ArrowLeft: 'esquerda', ArrowUp: 'cima' };
/** Lado da letra em pixels, uma por rodada. */
const TAMANHOS = [170, 104, 64, 40, 25, 15, 10];

const sortear = () => {
  const lista: Direcao[] = [];
  for (let i = 0; i < TAMANHOS.length; i++) {
    const opcoes = DIRECOES.filter((d) => d !== lista[i - 1]);
    lista.push(opcoes[Math.floor(Math.random() * opcoes.length)]);
  }
  return lista;
};

const LetraE = ({ lado, direcao }: { lado: number; direcao: Direcao }) => (
  <svg width={lado} height={lado} viewBox="0 0 5 5" style={{ rotate: `${GIRO[direcao]}deg` }} role="img" aria-label="Letra E girada. Este jogo depende da visão.">
    <path d="M0 0h5v1H1v1h4v1H1v1h4v1H0z" fill="currentColor" />
  </svg>
);

export const Teste = () => {
  const [ordem, setOrdem] = useState(sortear);
  const [respostas, setRespostas] = useState<(Direcao | null)[]>([]);
  const painel = useRef<HTMLDivElement>(null);
  const fim = useRef<HTMLParagraphElement>(null);
  const rodada = respostas.length;
  const acabou = rodada === TAMANHOS.length;
  const acertos = respostas.filter((r, i) => r === ordem[i]).length;

  const responder = (d: Direcao | null) => setRespostas((r) => (r.length < TAMANHOS.length ? [...r, d] : r));
  useEffect(() => {
    if (acabou) fim.current?.focus({ preventScroll: true });
  }, [acabou]);

  const recomecar = () => {
    setOrdem(sortear());
    setRespostas([]);
    painel.current?.focus({ preventScroll: true });
  };

  return (
    <section id="teste" className="teste" aria-labelledby="teste-titulo">
      <div className="teste-texto">
        <h2 id="teste-titulo">Apagamos a luz. Para que lado o E abre?</h2>
        <p>
          São sete letras, cada uma menor que a anterior. Afaste-se um braço da tela e responda com os botões ou com
          as setas do teclado.
        </p>
        <p className="teste-aviso">
          É uma brincadeira, não um exame: o tamanho muda conforme a tela. Não mede sua visão e não substitui consulta.
        </p>
      </div>
      <div
        className="teste-painel"
        ref={painel}
        tabIndex={-1}
        onKeyDown={(e) => {
          const d = TECLAS[e.key];
          if (!d || acabou) return;
          e.preventDefault();
          responder(d);
        }}
      >
        {acabou ? (
          <div className="teste-fim">
            <p className="teste-placar" ref={fim} tabIndex={-1}>
              {acertos} de {TAMANHOS.length}
            </p>
            <p>
              {acertos === TAMANHOS.length
                ? 'Todas as letras, até a menorzinha. Isso diz algo sobre a sua tela também.'
                : 'As menores ficam com poucos pixels, e aí até a tela erra. Quer saber de verdade? Só no consultório.'}
            </p>
            <ol className="teste-resumo" aria-label="Letras mostradas">
              {ordem.map((d, i) => (
                <li key={i} className={respostas[i] === d ? '' : 'errou'}>
                  <LetraE lado={26 - i * 2} direcao={d} />
                  <span>{respostas[i] === d ? 'certa' : 'não'}</span>
                </li>
              ))}
            </ol>
            <button type="button" className="botao botao-claro" onClick={recomecar}>Tentar de novo</button>
          </div>
        ) : (
          <>
            <div className="teste-letra" key={rodada}>
              <LetraE lado={TAMANHOS[rodada]} direcao={ordem[rodada]} />
            </div>
            <p className="teste-conta" aria-live="polite">Letra {rodada + 1} de {TAMANHOS.length}</p>
            <div className="teste-botoes">
              {(['esquerda', 'cima', 'baixo', 'direita'] as Direcao[]).map((d) => (
                <button key={d} type="button" onClick={() => responder(d)}>
                  {d[0].toUpperCase() + d.slice(1)}
                </button>
              ))}
              <button type="button" className="teste-nao" onClick={() => responder(null)}>Não consigo ver</button>
            </div>
          </>
        )}
      </div>
    </section>
  );
};
