// Mundo do jogo: territórios, continentes, fronteiras e facções.
// [nome, continente, dinheiro por turno, petróleo por turno, cidade estratégica (★)]
const T = {
  alasca: ['Alasca', 'na', 10, 2], canada_o: ['Canadá Ocidental', 'na', 10, 2], canada_l: ['Canadá Oriental', 'na', 20, 0],
  groenlandia: ['Groenlândia', 'na', 10, 0], eua_o: ['EUA Ocidental', 'na', 25, 1], eua_l: ['EUA Oriental', 'na', 30, 0, 'Washington'],
  mexico: ['México', 'na', 15, 1], centroam: ['América Central', 'na', 10, 0],
  andes_n: ['Venezuela e Colômbia', 'sa', 10, 3], peru: ['Peru e Bolívia', 'sa', 10, 0], brasil_n: ['Brasil Norte', 'sa', 15, 0],
  brasil_s: ['Brasil Sul', 'sa', 30, 2, 'Brasília'], cone_sul: ['Cone Sul', 'sa', 20, 0],
  islandia: ['Islândia', 'eu', 10, 0], britanicas: ['Ilhas Britânicas', 'eu', 25, 1, 'Londres'], iberia: ['Península Ibérica', 'eu', 15, 0],
  franca: ['França', 'eu', 20, 0], alemanha: ['Europa Central', 'eu', 30, 0, 'Berlim'], italia: ['Itália', 'eu', 20, 0],
  escandinavia: ['Escandinávia', 'eu', 15, 1], polonia: ['Polônia e Bálticos', 'eu', 15, 0], balcas: ['Bálcãs', 'eu', 15, 1],
  ucrania: ['Ucrânia', 'eu', 20, 0], russia_o: ['Rússia Ocidental', 'eu', 30, 2, 'Moscou'],
  magreb: ['Magrebe', 'af', 10, 1], egito: ['Egito e Líbia', 'af', 30, 2, 'Cairo'], africa_oc: ['África Ocidental', 'af', 15, 1],
  africa_c: ['África Central', 'af', 10, 0], sudao: ['Sudão e Chade', 'af', 10, 1], africa_or: ['África Oriental', 'af', 15, 0],
  africa_s: ['África Austral', 'af', 20, 0, 'Pretória'], madagascar: ['Madagascar', 'af', 10, 0],
  turquia: ['Turquia e Cáucaso', 'om', 15, 1], levante: ['Levante', 'om', 15, 2], arabia: ['Arábia', 'om', 15, 4, 'Riade'], ira: ['Irã', 'om', 15, 2],
  asia_c: ['Ásia Central', 'as', 10, 2], paquistao: ['Paquistão e Afeganistão', 'as', 10, 0], india: ['Índia', 'as', 25, 0, 'Nova Déli'],
  siberia: ['Sibéria', 'as', 10, 2], russia_l: ['Extremo Oriente Russo', 'as', 10, 1], mongolia: ['Mongólia', 'as', 10, 0],
  china_o: ['China Ocidental', 'as', 15, 0], china_l: ['China Oriental', 'as', 30, 1, 'Pequim'], coreia: ['Coreia', 'as', 20, 0],
  japao: ['Japão', 'as', 25, 0, 'Tóquio'], sudeste: ['Sudeste Asiático', 'as', 15, 0],
  filipinas: ['Filipinas e Taiwan', 'oc', 15, 0], indonesia: ['Indonésia e Malásia', 'oc', 15, 2], papua: ['Nova Guiné', 'oc', 10, 0],
  aus_o: ['Austrália Ocidental', 'oc', 10, 1], aus_l: ['Austrália Oriental', 'oc', 20, 0, 'Sydney'], nz: ['Nova Zelândia', 'oc', 10, 0],
};
export const TERR = Object.fromEntries(Object.entries(T).map(([id, [nome, cont, din, oleo, cidade]]) => [id, { nome, cont, din, oleo, cidade: cidade || null }]));
export const IDS = Object.keys(TERR);
export const CITIES = IDS.filter((i) => TERR[i].cidade);

export const CONT = {
  na: { nome: 'América do Norte', bonus: 45 }, sa: { nome: 'América do Sul', bonus: 30 }, eu: { nome: 'Europa', bonus: 70 },
  af: { nome: 'África', bonus: 45 }, om: { nome: 'Oriente Médio', bonus: 30 }, as: { nome: 'Ásia', bonus: 70 }, oc: { nome: 'Oceania', bonus: 30 },
};

const LAND = `mexico:centroam,eua_o,eua_l centroam:andes_n andes_n:peru,brasil_n peru:cone_sul,brasil_s,brasil_n cone_sul:brasil_s
iberia:franca franca:alemanha,italia alemanha:italia,polonia,balcas italia:balcas escandinavia:russia_o polonia:balcas,ucrania,russia_o
balcas:ucrania,turquia ucrania:russia_o magreb:egito,africa_oc egito:africa_oc,sudao,levante africa_oc:africa_c,sudao
africa_c:sudao,africa_or,africa_s sudao:africa_or africa_or:africa_s turquia:levante,ira,russia_o levante:arabia,ira ira:asia_c,paquistao
asia_c:paquistao,china_o,russia_o,siberia paquistao:india,china_o india:sudeste,china_o mongolia:china_o,china_l,siberia,russia_l
coreia:china_l,russia_l sudeste:indonesia,china_o,china_l indonesia:papua alasca:canada_o eua_o:eua_l,canada_o eua_l:canada_l
canada_o:canada_l brasil_s:brasil_n china_o:china_l,siberia china_l:russia_l aus_o:aus_l russia_o:siberia siberia:russia_l`;
const SEA = `alasca:russia_l groenlandia:canada_l,islandia islandia:britanicas,escandinavia britanicas:franca,eua_l alemanha:escandinavia
iberia:magreb italia:magreb,egito brasil_n:africa_oc brasil_s:africa_s africa_s:madagascar africa_or:madagascar,arabia egito:arabia
japao:coreia,russia_l,filipinas filipinas:china_l,indonesia indonesia:aus_o papua:aus_l aus_l:nz`;
export const ADJ = Object.fromEntries(IDS.map((i) => [i, {}])); // ADJ[a][b] = 'l' (terra) | 's' (mar)
export const SEA_LINKS = [];
for (const [src, kind] of [[LAND, 'l'], [SEA, 's']]) for (const part of src.split(/\s+/)) {
  const [a, bs] = part.split(':');
  for (const b of bs.split(',')) { ADJ[a][b] = kind; ADJ[b][a] = kind; if (kind === 's') SEA_LINKS.push([a, b]); }
}

// base = infantaria inicial em cada território; cof = tropas na capital (equilibra quem começa cercado)
export const FACTIONS = {
  atlantica: { base: 3, cof: [5, 2, 1], nome: 'União Atlântica', cap: 'eua_l', ini: ['eua_o', 'canada_l', 'mexico'], perk: 'Fábricas custam 25% menos', cor: '#3f78b5' },
  condor: { base: 3, cof: [5, 1, 1], nome: 'Pacto do Condor', cap: 'brasil_s', ini: ['brasil_n', 'cone_sul', 'peru'], perk: '+15 de dinheiro por turno', cor: '#4d9257' },
  europa: { base: 4, cof: [6, 2, 1], nome: 'Liga Europeia', cap: 'alemanha', ini: ['franca', 'italia', 'polonia'], perk: 'Pesquisas custam 25% menos', cor: '#e9e4da' },
  eurasia: { base: 5, cof: [9, 4, 1], nome: 'Comando Eurasiático', cap: 'russia_o', ini: ['siberia', 'ucrania', 'asia_c'], perk: 'Fortes pela metade do preço', cor: '#bf4a35' },
  oriente: { base: 4, cof: [6, 2, 1], nome: 'Frente do Oriente', cap: 'china_l', ini: ['china_o', 'mongolia', 'coreia'], perk: 'Infantaria custa 26 em vez de 30', cor: '#d6a02a' },
  crescente: { base: 5, cof: [9, 3, 2], nome: 'Coalizão do Nilo', cap: 'egito', ini: ['magreb', 'sudao', 'levante'], perk: '+3 de petróleo por turno', cor: '#a2609a' },
};
