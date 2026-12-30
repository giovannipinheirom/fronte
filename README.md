# Fronte

Jogo de estratégia e guerra por turnos, online, de 1 a 4 jogadores (com bots). Sem dependências e sem etapa de build.

## Colocar no ar (Vercel)

1. Envie esta pasta para um repositório no GitHub e importe em vercel.com/new. Deixe o framework em "Other" e não mude mais nada.
   Pelo terminal: `npx vercel --prod` dentro da pasta.
2. No projeto, abra **Storage**, crie um banco **Upstash for Redis** (plano gratuito) e conecte ao projeto.
3. Em **Deployments**, faça **Redeploy**. As variáveis `KV_REST_API_URL` e `KV_REST_API_TOKEN` só passam a valer depois disso.

Sem o banco, o treino contra bots funciona, mas as salas online não.

## Rodar no computador

`npm run dev` e abra http://localhost:3000. As salas ficam na memória e somem quando o servidor fecha.

## Onde mexer

- `public/world.js`: territórios, rendas, continentes, fronteiras e facções.
- `public/engine.js`: regras, custos, tropas, pesquisas, cartas, combate e bots.
- `public/app.js` e `public/style.css`: tela do jogo.
- `api/game.js`: salas online. As jogadas são validadas no servidor.
- `lib/store.js`: gravação no Redis. Uma sala expira 7 dias após a última atividade.

Mapa: Natural Earth (domínio público).
