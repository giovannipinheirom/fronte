# Fronte, Peteleco, Golfe Sujo, Bolada e Golaço

Cinco jogos online no mesmo site. A página inicial deixa escolher.

- **Fronte** (`/fronte/`): guerra e estratégia por turnos, até 4 jogadores.
- **Peteleco** (`/peteleco/`): futebol de tampinha em 3D e primeira pessoa, com mira simultânea, até 4 pessoas divididas em dois times (time vazio joga com bot). No modo Confronto, as tampinhas evoluem entre as partidas e a sala fica guardada por 60 dias.
- **Golfe Sujo** (`/golfe/`): minigolfe 3D em tempo real, 12 buracos em duas pistas, de 1 a 4 pessoas.
- **Bolada** (`/bolada/`): tabuleiro 3D de comprar cidades, construir e cobrar aluguel, de 2 a 4 pessoas.
- **Golaço** (`/golaco/`): futebol 3D em tempo real, 1x1 ou 2x2, com bots nas vagas. Modos: partida, pênaltis, faltas, caos e campo de treino (sozinho). Funciona com teclado e mouse, celular e controle de Xbox.

## Colocar no ar (Vercel)

1. Envie esta pasta para o GitHub e importe em vercel.com/new (framework "Other"), ou rode `npx vercel --prod` dentro dela.
2. Em **Storage**, crie um banco **Upstash for Redis** e conecte ao projeto. Todos os jogos usam o mesmo banco.
3. Em **Deployments**, faça **Redeploy**.

Se o projeto já estava no ar com o banco conectado, basta publicar de novo.

## Rodar no computador

`npm run dev` e abra http://localhost:3000.

## Onde mexer

- `public/index.html`: escolha do jogo.
- `public/fronte/`: `world.js` (mapa e facções), `engine.js` (regras e bots), `app.js` e `style.css` (tela).
- `public/peteleco/`: `fisica.js` (campo, poderes, formações e colisões), `regras.js` (partida e bot), `cena3d.js` (visual 3D), `three.js` (biblioteca three.js, licença MIT), `app.js` e `style.css` (tela). Sem WebGL, ou com `?2d` no endereço, o jogo usa o desenho 2D.
- `public/golfe/`: `curso.js` (os 12 buracos), `fisica.js` (bola e colisões), `regras.js` (partida), `cena3d.js` (visual 3D), `app.js` e `style.css` (tela).
- `public/bolada/`: `regras.js` (casas, preços, cartas, vitórias e bots), `tab3d.js` (tabuleiro 3D), `app.js` e `style.css` (tela).
- `public/golaco/`: `sim.js` (jogo, física e bots), `atleta.js` (corpo, uniforme e animação dos jogadores), `jogador.bin` (modelo 3D, gerado por `node ferramentas/jogador.mjs`), `perfil.js` (estilos, níveis e visual que cada nível libera), `rede.js` (ligação direta entre os aparelhos), `regras.js` (sala), `cena3d.js` (visual 3D), `app.js` e `style.css` (tela).
- `api/`: salas online de cada jogo. `lib/`: gravação no Redis.

## Golaço: o que fica salvo

O nível, o estilo e o visual de cada jogador ficam no navegador da pessoa. A rivalidade (vitórias, gols e sequência) fica no banco e vale para as mesmas pessoas em qualquer sala, desde que usem o mesmo navegador.

## Golaço: conexão direta

O Golaço liga os aparelhos direto um no outro (WebRTC), e o jogo roda no aparelho de quem criou a sala. Algumas redes (4G, empresa, escola) bloqueiam esse tipo de ligação. Para elas, contrate um servidor TURN e preencha `TURN_URL`, `TURN_USER` e `TURN_PASS` nas variáveis de ambiente da Vercel. Sem isso o jogo funciona na maioria das redes de casa.

Mapa do Fronte: Natural Earth (domínio público).
