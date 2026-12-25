# Nítida

Landing page de uma clínica de olhos fictícia, com uma cena 3D contínua guiada pela rolagem. A página abre fora de foco; uma lente de vidro deixa nítido o que passa por ela, o foróptero troca as lentes até o quadro entrar em foco, e a câmera termina olhando o mesmo quadro pela lente de um par de óculos.

**Marca fictícia.** Endereço, horários e preços são exemplos. O agendamento é uma demonstração e não envia nada. O jogo das letras não é exame e não substitui consulta. Site criado por [Matheus Chiodi](https://www.mchiodi.com).

## Rodar

```sh
npm ci
npm run dev       # desenvolvimento
npm run build     # gera dist/
npm run preview   # serve o build
```

`?q=high` ou `?q=low` força a qualidade da cena. `?medir` desliga a suavização da câmera, para tirar fotos da página.

## Como é feito

Vite, React 19, TypeScript, three.js com React Three Fiber, drei e postprocessing, GSAP ScrollTrigger e Lenis. CSS próprio.

- `src/lib/quadro.ts`: medidas do quadro de letras, usadas no HTML e na cena.
- `src/scene/optica.ts`: a parede desfocada e o vidro, com refração, bisel e dispersão calculados por raio.
- `src/scene/Maestro.tsx`: rolagem, câmera e foco de cada trecho.
- Sem WebGL ou com movimento reduzido, a página usa fotos da própria cena e já começa nítida.

## Créditos

- Luz: HDRI de estúdio do [Poly Haven](https://polyhaven.com/hdris) (CC0), na versão reduzida do pacote [@pmndrs/assets](https://github.com/pmndrs/assets) (CC0).
- Lentes, foróptero, óculos, mesa e texturas: modelados e gerados por código neste repositório.
- Fontes, ambas sob a [SIL Open Font License](https://openfontlicense.org): [Archivo](https://fonts.google.com/specimen/Archivo) e [Atkinson Hyperlegible Next](https://fonts.google.com/specimen/Atkinson+Hyperlegible+Next), do Braille Institute.
