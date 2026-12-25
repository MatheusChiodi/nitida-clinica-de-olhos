import { useEffect, useState } from 'react';

export const Topo = () => {
  const [rolou, setRolou] = useState(false);
  useEffect(() => {
    const ver = () => setRolou(window.scrollY > window.innerHeight * 0.6);
    ver();
    window.addEventListener('scroll', ver, { passive: true });
    return () => window.removeEventListener('scroll', ver);
  }, []);
  return (
    <header className={rolou ? 'topo topo-fundo' : 'topo'}>
      <a className="marca" href="#inicio" aria-label="Nítida, início">Nítida</a>
      <nav aria-label="Principal">
        <a href="#consulta">A consulta</a>
        <a href="#precos">Preços</a>
        <a href="#otica">Ótica</a>
        <a href="#onde">Onde fica</a>
      </nav>
      <a className="botao botao-topo" href="#agendar">Agendar</a>
    </header>
  );
};
