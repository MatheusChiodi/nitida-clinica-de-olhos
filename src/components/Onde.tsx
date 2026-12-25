const HORARIOS = [
  { dias: 'Segunda a sexta', horas: '8h às 18h', de: [1, 2, 3, 4, 5] },
  { dias: 'Sábado', horas: '8h às 12h', de: [6] },
  { dias: 'Domingo', horas: 'Fechado', de: [0] },
];

export const Onde = () => {
  const hoje = new Date().getDay();
  return (
    <section id="onde" className="onde" aria-labelledby="onde-titulo">
      <h2 id="onde-titulo">Onde fica</h2>
      <address>
        <span>Rua do Foco, 20</span>
        <span>Segundo andar, sala 2</span>
        <span>Bairro da Última Linha, Cidade Exemplo</span>
        <span className="onde-ficticio">Endereço fictício, como a clínica.</span>
      </address>
      <div className="onde-lado">
        <h3>Horários</h3>
        <dl>
          {HORARIOS.map((h) => (
            <div key={h.dias} className={h.de.includes(hoje) ? 'hoje' : ''}>
              <dt>{h.dias}{h.de.includes(hoje) && <em> (hoje)</em>}</dt>
              <dd>{h.horas}</dd>
            </div>
          ))}
        </dl>
        <h3>O que trazer</h3>
        <p>
          Os óculos que você usa agora, mesmo riscados, e a última receita, se tiver. Quem usa lentes de contato
          vem de óculos e traz as lentes no estojo.
        </p>
        <p>Tem elevador, piso sem degrau e cadeira para acompanhante.</p>
      </div>
    </section>
  );
};
