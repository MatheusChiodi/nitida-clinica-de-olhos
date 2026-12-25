export const SERVICOS = [
  { nome: 'Consulta completa', detalhe: '50 minutos, com receita', preco: 'R$ 380' },
  { nome: 'Consulta infantil', detalhe: '40 minutos, a partir de 3 anos', preco: 'R$ 380' },
  { nome: 'Lentes de contato', detalhe: '60 minutos, adaptação e treino', preco: 'R$ 290' },
  { nome: 'Mapeamento de retina', detalhe: '30 minutos, com dilatação', preco: 'R$ 240' },
  { nome: 'Topografia da córnea', detalhe: '20 minutos, sem contato', preco: 'R$ 190' },
  { nome: 'Retorno em até 30 dias', detalhe: '20 minutos, para tirar dúvida', preco: 'Sem custo' },
];

export const Precos = ({ aoEscolher }: { aoEscolher: (motivo: string) => void }) => (
  <section id="precos" className="precos" aria-labelledby="precos-titulo">
    <h2 id="precos-titulo">Preços que dá para ler</h2>
    <ul>
      {SERVICOS.map((s) => (
        <li key={s.nome}>
          <a href="#agendar" onClick={() => aoEscolher(s.nome)} aria-label={`${s.nome}, ${s.detalhe}, ${s.preco}. Agendar`}>
            <span className="precos-detalhe">{s.detalhe}</span>
            <span className="precos-nome">{s.nome}</span>
            <span className="precos-valor">{s.preco}</span>
          </a>
        </li>
      ))}
    </ul>
    <p className="nota">
      Valores de exemplo. Escolha uma linha para agendar. Em exames com dilatação a vista fica embaçada por
      algumas horas: venha com alguém e não dirija na volta.
    </p>
  </section>
);
