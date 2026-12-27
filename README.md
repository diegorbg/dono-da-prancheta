# Dono da Prancheta

Jogo de técnico de futebol para navegador, feito com HTML, CSS e JavaScript puro, sem frameworks. Você assume um dos 20 clubes da Série A de 2027, escala o time, negocia jogadores, cuida do caixa e acompanha a rodada ao vivo.

**Jogar online:** https://diegorbg.github.io/dono-da-prancheta/

## O que tem no jogo

- Visão geral, elenco, escalação, táticas, mercado, competições, calendário, finanças, notícias e histórico
- 7 formações e 3 estilos de jogo
- 10 partidas simuladas ao mesmo tempo, minuto a minuto, com os dois times no campo, pausa e até 5 trocas
- Energia, cartões, suspensões e lesões
- Mercado com ofertas, recusas e propostas de outros clubes
- Bilheteria, salários, ampliação do estádio e confiança da diretoria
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
| `elencos.js` | Dados: clubes, estádios e jogadores |
| `motor.js` | Regras: tabela, simulação, mercado e finanças |
| `som.js` | Vinheta de gol e apito do juiz, feitos pelo navegador |
| `tela.js` | Interface: desenha as telas e responde aos cliques |
| `teste.js` | Simulação de temporadas pelo terminal |

O `motor.js` não depende da tela, e por isso pode ser testado no terminal.

## Como a partida é simulada

A cada minuto, o jogo compara o ataque de um time com a defesa do outro. A diferença entra numa função exponencial que define a média de gols esperados, dividida pelos 90 minutos. Mando de campo, estilo, energia e expulsões mudam essa média.

## Próximos passos

- [ ] Série B, com acesso e rebaixamento
- [ ] Copa do Brasil
- [ ] Idade e evolução dos jogadores

## Créditos

Projeto desenvolvido com apoio do Claude, da Anthropic.

Elencos consultados na Wikipédia, com dados de 2026. Forças, valores e finanças são estimativas criadas para o jogo. Projeto independente e sem fins comerciais, sem ligação com clubes, atletas ou ligas.
