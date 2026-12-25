import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import { SERVICOS } from './Precos';

type Periodo = 'manhã' | 'tarde';
const PASSOS = ['Motivo', 'Dia e período', 'Seu nome'];
const MOTIVOS = SERVICOS.map((s) => s.nome);

/** Próximos dias de atendimento a partir de amanhã. Domingo não abre. */
const proximosDias = () => {
  const dias: Date[] = [];
  const d = new Date();
  d.setHours(12, 0, 0, 0);
  while (dias.length < 8) {
    d.setDate(d.getDate() + 1);
    if (d.getDay() !== 0) dias.push(new Date(d));
  }
  return dias;
};
const formato = (d: Date, o: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat('pt-BR', o).format(d);
const chave = (d: Date) => `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`;

export const Agenda = ({ motivoInicial }: { motivoInicial: string }) => {
  const dias = useMemo(proximosDias, []);
  const [passo, setPasso] = useState(0);
  const [motivo, setMotivo] = useState('');
  const [dia, setDia] = useState('');
  const [periodo, setPeriodo] = useState<Periodo | ''>('');
  const [nome, setNome] = useState('');
  const [erro, setErro] = useState('');
  const titulo = useRef<HTMLHeadingElement>(null);
  const mudou = useRef(false);

  useEffect(() => {
    if (!motivoInicial) return;
    setMotivo(motivoInicial);
    setErro('');
    setPasso(0);
  }, [motivoInicial]);

  useEffect(() => {
    const t = titulo.current;
    if (!mudou.current || !t) return;
    t.focus({ preventScroll: true });
    const { top } = t.getBoundingClientRect();
    if (top < 80 || top > window.innerHeight * 0.7) t.scrollIntoView({ block: 'start' });
  }, [passo]);

  const ir = (p: number) => {
    mudou.current = true;
    setErro('');
    setPasso(p);
  };

  const escolhido = dias.find((d) => chave(d) === dia);
  const sabado = escolhido?.getDay() === 6;

  const enviar = (e: FormEvent) => {
    e.preventDefault();
    if (passo === 0 && !motivo) return setErro('Escolha o motivo da visita para continuar.');
    if (passo === 1 && !dia) return setErro('Escolha um dia.');
    if (passo === 1 && !periodo) return setErro('Escolha manhã ou tarde.');
    if (passo === 2 && nome.trim().length < 2) {
      document.getElementById('nome')?.focus();
      return setErro('Escreva seu nome com pelo menos duas letras.');
    }
    ir(passo + 1);
  };

  const recomecar = () => {
    setMotivo('');
    setDia('');
    setPeriodo('');
    setNome('');
    ir(0);
  };

  return (
    <section id="agendar" className="agenda" data-cena aria-labelledby="agenda-titulo">
      <img className="foto" src="/fotos/lente.webp" alt="O quadro de letras visto pela lente dos óculos apoiados na mesa" width="1440" height="900" loading="lazy" />
      <div className="agenda-painel">
        <h2 id="agenda-titulo">Agendar consulta</h2>
        {passo < 3 ? (
          <form onSubmit={enviar} noValidate>
            <p className="agenda-passo">Passo {passo + 1} de 3</p>
            <h3 ref={titulo} tabIndex={-1}>{PASSOS[passo]}</h3>
            {passo === 0 && (
              <fieldset>
                <legend className="so-leitor">Motivo da visita</legend>
                <div className="opcoes">
                  {MOTIVOS.map((m) => (
                    <label key={m}>
                      <input type="radio" name="motivo" value={m} checked={motivo === m} onChange={() => { setMotivo(m); setErro(''); }} />
                      <span>{m}</span>
                    </label>
                  ))}
                </div>
              </fieldset>
            )}
            {passo === 1 && (
              <>
                <fieldset>
                  <legend>Dia</legend>
                  <div className="dias">
                    {dias.map((d) => (
                      <label key={chave(d)}>
                        <input
                          type="radio" name="dia" value={chave(d)} checked={dia === chave(d)}
                          aria-label={formato(d, { weekday: 'long', day: 'numeric', month: 'long' })}
                          onChange={() => {
                            setDia(chave(d));
                            if (d.getDay() === 6 && periodo === 'tarde') setPeriodo('');
                            setErro('');
                          }}
                        />
                        <span>
                          <small>{formato(d, { weekday: 'short' }).replace('.', '')}</small>
                          <b>{d.getDate()}</b>
                          <small>{formato(d, { month: 'short' }).replace('.', '')}</small>
                        </span>
                      </label>
                    ))}
                  </div>
                </fieldset>
                <fieldset>
                  <legend>Período</legend>
                  <div className="opcoes opcoes-duas">
                    {(['manhã', 'tarde'] as Periodo[]).map((p) => (
                      <label key={p}>
                        <input type="radio" name="periodo" value={p} checked={periodo === p} disabled={p === 'tarde' && sabado} onChange={() => { setPeriodo(p); setErro(''); }} />
                        <span>{p === 'manhã' ? 'Manhã, 8h às 12h' : sabado ? 'Tarde, fechado no sábado' : 'Tarde, 13h às 18h'}</span>
                      </label>
                    ))}
                  </div>
                </fieldset>
              </>
            )}
            {passo === 2 && (
              <div className="campo">
                <label htmlFor="nome">Como devemos chamar você?</label>
                <input
                  id="nome" type="text" autoComplete="name" maxLength={60} value={nome}
                  aria-invalid={Boolean(erro)} aria-describedby={erro ? 'agenda-erro' : undefined}
                  onChange={(e) => { setNome(e.target.value); setErro(''); }}
                />
                <p className="nota">
                  {motivo}, {escolhido && formato(escolhido, { weekday: 'long', day: 'numeric', month: 'long' })}, de {periodo}.
                </p>
              </div>
            )}
            <p id="agenda-erro" className="erro" role="alert">{erro}</p>
            <div className="acoes">
              <button className="botao" type="submit">{passo === 2 ? 'Agendar consulta' : 'Continuar'}</button>
              {passo > 0 && <button type="button" className="link" onClick={() => ir(passo - 1)}>Voltar</button>}
            </div>
          </form>
        ) : (
          <div className="confirmada">
            <h3 ref={titulo} tabIndex={-1}>Horário escolhido, {nome.trim()}</h3>
            <p className="confirmada-quadro">
              <span>{escolhido && formato(escolhido, { day: 'numeric', month: 'short' }).replace('.', '').replace(' de ', ' ')}</span>
              <span>{escolhido && formato(escolhido, { weekday: 'long' })}</span>
              <span>{periodo === 'manhã' ? 'de manhã, a partir das 8h' : 'de tarde, a partir das 13h'}</span>
              <span>{motivo}</span>
            </p>
            <p className="confirmada-aviso">
              Isto é uma demonstração. Nada foi enviado nem guardado, e nenhum horário foi reservado.
            </p>
            <div className="acoes">
              <button type="button" className="botao" onClick={recomecar}>Fazer outro agendamento</button>
              <button type="button" className="link" onClick={() => ir(1)}>Trocar o dia</button>
            </div>
          </div>
        )}
      </div>
    </section>
  );
};
