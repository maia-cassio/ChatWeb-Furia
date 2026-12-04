# FURIA Fan Hub

O hub do torcedor da FURIA no CS2: elenco atual, a temporada 2026, os momentos marcantes de 2023 a 2026 e um chat que responde sobre o time.

**Site:** https://maia-cassio.github.io/ChatWeb-Furia/

> Projeto de **Cassio Maia Novaes**, criado a partir do desafio técnico da FURIA e reformulado em dezembro de 2026, com autorização da FURIA, para acompanhar o momento atual do time.

## O que tem no site

- **Agora:** a faixa no topo mostra o torneio em andamento (PGL Major Singapore 2026).
- **Placar:** #1 no ranking da HLTV, 3 títulos em 28 dias e #3 no ranking da Valve (VRS).
- **Temporada 2026:** cada torneio em ordem, com cor por resultado (ouro para título, prata para vice, vermelho para em andamento).
- **Letreiro:** os resultados da temporada correndo como o ticker de uma transmissão.
- **Quatro anos de Pantera:** galeria de selos colecionáveis, com carimbo de cidade e data, de 2023 a 2026. Tem filtro por ano, e cada selo abre a história completa com o link da notícia.
- **Elenco:** cartas com inclinação 3D que viram ao toque. São os cinco titulares (FalleN, KSCERATO, yuurih, YEKINDAR e molodoy) e o técnico sidde, com a bandeira de cada país.
- **Chat da Pantera:** responde sobre jogadores, títulos, MVPs, ranking, o Major e a história recente. Funciona sem servidor, com os mesmos dados da página. Se `window.FANPULSE_API` apontar para o backend FastAPI ([fanpulse-ai](https://github.com/maia-cassio/fanpulse-ai)), o chat passa a usar o agente com LLM e volta para o modo local se o backend falhar.

## Como atualizar os dados

Todo o conteúdo vem de um único arquivo: `data/furia.json`. Depois de editar, gere o `data/furia.js` usado pela página:

```bash
python3 -c "import json;d=json.load(open('data/furia.json'));open('data/furia.js','w').write('window.FURIA = '+json.dumps(d,ensure_ascii=False)+';\n')"
```

### Fotos oficiais

Jogadores (`elenco[].foto`), comissão técnica (`staff[].foto`) e momentos (`momentos[].foto`) aceitam o caminho de uma imagem, por exemplo `assets/fotos/fallen.webp`. Sem foto, o cartão usa o visual tipográfico. Use apenas imagens oficiais cedidas pela FURIA.

## Tecnologia

HTML, CSS e JavaScript puros, sem etapa de build. O movimento fica em `assets/motion.js`: fumaça e brasas em canvas no topo, parallax da marca, revelação ao rolar, números que contam, inclinação 3D das cartas e barra de progresso. Tudo é desligado para quem ativa `prefers-reduced-motion`. O site é publicado no GitHub Pages. As fontes são Big Shoulders Display, Familjen Grotesk e Caveat (no rabisco de giz), servidas pelo jsDelivr. O layout é responsivo e tem foco visível no teclado.

## Fontes dos dados

Os links estão no rodapé do site e em `data/furia.json` (`fontes` e `momentos[].fonte`): HLTV, Field Level Media, Dot Esports, Strafe, ESL FACEIT Group, Liquipedia e Wikipedia, entre outros. Dados atualizados em 04/12/2026.

---

FURIA e a marca FURIA pertencem à FURIA Esports.
