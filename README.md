# Dono da Prancheta

Jogo de técnico de futebol para navegador, feito com HTML, CSS e JavaScript puro, sem frameworks. Você começa num clube da Série B de 2027, escala o time, negocia jogadores, cuida do caixa e acompanha a rodada ao vivo.

**Jogar online:** https://diegorbg.github.io/dono-da-prancheta/

## O que tem no jogo

- Visão geral, elenco, escalação, táticas, mercado, competições, calendário, finanças, notícias e histórico
- Escalação montada por você, com opção de salvar o time titular
- 7 formações e 3 estilos de jogo, que também mudam durante a partida
- Séries A e B com 20 clubes cada, acesso e rebaixamento
- 20 partidas simuladas ao mesmo tempo, minuto a minuto, com os dois times no campo, pausa e até 5 trocas
- Energia, cartões, suspensões e lesões
- Jogadores envelhecem, evoluem e se aposentam, e garotos da base ocupam as vagas
- Mercado com ofertas, recusas e propostas de outros clubes
- Bilheteria, salários, ampliação do estádio e confiança da diretoria
- Libertadores em mata-mata com 16 clubes, e pênaltis em que você escolhe o canto
- Copa do Mundo com 48 seleções, no fim de toda temporada: convite, fase de grupos, mata-mata e propostas de clubes depois dela
- Duas escalações salvas, titulares e reservas, para poupar o time quando o técnico quiser
- Aviso de aposentadoria: o jogo mostra quantas temporadas cada veterano ainda joga
- Cartões e suspensões separados por competição
- Fase do time: vitórias seguidas embalam, derrotas abatem, e a torcida cobra reação
- Reputação do técnico, de Iniciante a Elite
- Convites de outros clubes para o técnico que faz um bom trabalho
- Progresso salvo no navegador (localStorage)

## Como rodar

Baixe o projeto e abra o `index.html` no navegador. Não precisa instalar nada.

Para rodar o teste, que simula temporadas inteiras e confere os resultados (precisa do Node.js):

```bash
node teste.js
```

## Como o código está organizado

| Arquivo | Responsabilidade |
| --- | --- |
| `index.html` | Estrutura da página |
| `estilo.css` | Visual: cores, espaços, componentes e telas menores |
| `elencos.js` | Dados da Série A: clubes, estádios e jogadores |
| `elencos-b.js` | Dados da Série B |
| `modo-teste.js` | Abre direto num momento do jogo: `index.html?teste=oitavas`, `penaltis`, `final`, `campeao`, `brasileirao`, `selecao`, `copa` ou `finalcopa` |
| `elencos-lib.js` | Dados dos clubes de fora do Brasil na Libertadores |
| `motor.js` | Regras: tabela, simulação, mercado e finanças |
| `som.js` | Vinheta de gol e apito do juiz, feitos pelo navegador |
| `tela.js` | Interface: desenha as telas e responde aos cliques |
| `teste.js` | Simulação de temporadas pelo terminal |

O `motor.js` não depende da tela, e por isso pode ser testado no terminal.

## Como a partida é simulada

A cada minuto, o jogo compara o ataque de um time com a defesa do outro. A diferença entra numa função exponencial que define a média de gols esperados, dividida pelos 90 minutos. Mando de campo, estilo, energia e expulsões mudam essa média.

## Próximos passos

- [x] Série B, com acesso e rebaixamento
- [x] Propostas de outros clubes para o técnico
- [x] Idade, evolução e aposentadoria dos jogadores
- [x] Libertadores
- [x] Seleção e Copa do Mundo
- [ ] Premier League, La Liga e Champions

## Créditos

Projeto desenvolvido com apoio do Claude, da Anthropic.

Elencos consultados na Wikipédia e datas de nascimento no Wikidata, com dados de 2026. Jogadores revelados pela base são inventados. Forças, valores e finanças são estimativas criadas para o jogo. Projeto independente e sem fins comerciais, sem ligação com clubes, atletas ou ligas.
