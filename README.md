# Fronte e Peteleco

Dois jogos online no mesmo site. A página inicial deixa escolher.

- **Fronte** (`/fronte/`): guerra e estratégia por turnos, até 4 jogadores.
- **Peteleco** (`/peteleco/`): futebol de tampinha com mira simultânea, 1 contra 1. No modo Confronto, as tampinhas evoluem entre as partidas e a sala fica guardada por 60 dias.

## Colocar no ar (Vercel)

1. Envie esta pasta para o GitHub e importe em vercel.com/new (framework "Other"), ou rode `npx vercel --prod` dentro dela.
2. Em **Storage**, crie um banco **Upstash for Redis** e conecte ao projeto. Os dois jogos usam o mesmo banco.
3. Em **Deployments**, faça **Redeploy**.

Se o projeto já estava no ar com o banco conectado, basta publicar de novo.

## Rodar no computador

`npm run dev` e abra http://localhost:3000.

## Onde mexer

- `public/index.html`: escolha do jogo.
- `public/fronte/`: `world.js` (mapa e facções), `engine.js` (regras e bots), `app.js` e `style.css` (tela).
- `public/peteleco/`: `fisica.js` (campo, poderes, formações e colisões), `regras.js` (partida e bot), `app.js` e `style.css` (tela).
- `api/`: salas online de cada jogo. `lib/`: gravação no Redis.

Mapa do Fronte: Natural Earth (domínio público).
