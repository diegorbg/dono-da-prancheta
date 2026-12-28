# Dono da Prancheta

Jogo web original de técnico de futebol, em HTML, CSS e JavaScript puro, sem frameworks nem build. É um projeto de estudo e portfólio.

`DOCUMENTACAO.md` descreve o objetivo final, não o estado atual.

## Teste

```bash
node teste.js
```

Rode depois de qualquer mudança em `motor.js` ou `elencos.js`. O teste não cobre a tela: mudanças em `tela.js` ou `index.html` precisam ser conferidas no navegador.

## Arquivos

- `elencos.js` e `elencos-b.js`: clubes e jogadores das Séries A e B
- `elencos-lib.js`: clubes de fora do Brasil, só para a Libertadores (`serie:'L'`)
- `selecoes.js`: as 48 seleções da Copa; `Nome@fla` aponta para um jogador que já está num clube
- `motor.js`: regras, sem nada de tela (também roda no Node)
- `tela.js`: interface e cliques, sem regras do jogo
- `index.html`: estrutura; carrega os scripts na ordem elencos, elencos-b, elencos-lib, selecoes, motor, som, modo-teste, tela
- `estilo.css`: todo o visual. Cores e espaços são variáveis no topo; em `tela.js`, `style=""` só para valor calculado
- `modo-teste.js`: `?teste=oitavas`, `penaltis`, `final` ou `campeao` (a festa do título) abre a Libertadores direto, `selecao`, o convite para a Copa, e `copa` ou `finalcopa`, a própria Copa, sem tocar no jogo salvo
- `som.js`: vinheta de gol e apito do juiz, feitos pelo navegador, sem arquivos
- `teste.js`: simula temporadas no terminal

## Como trabalhar com o Diego

- Ele estuda Engenharia de Software e precisa entender o código. Explique antes de alterar.
- Vá em passos pequenos, uma mudança por vez.
- Deixe as partes principais das regras para ele escrever: explique, indique o lugar e revise depois.
- Encontrou um problema fora do pedido? Aponte, sem corrigir por conta própria.

## Regras do projeto

- Nome, telas, textos e visual são próprios. Não copie nenhum outro jogo.
- Clubes e jogadores são reais, mas sem escudos oficiais: use camisas nas cores dos clubes.
- Todo mata-mata usa o mesmo desenho de chave: a função `chaveamento`, em `tela.js`. Não crie outro para cada competição.
- Todo título ganho tem festa: `tituloSemFesta`, em `motor.js`, e `mostraFesta`, em `tela.js`.
- Durante a Copa do Mundo, `S.clubes`, `S.jog` e `S.meu` são os das seleções; os do clube esperam em `S.mundial.outro` (`trocaDeMundo`, em `motor.js`).
- Código, textos e commits em português.
- O jogo salvo fica no localStorage. Se mudar o formato de `S`, trate os jogos salvos antigos (`S.v` guarda a versão).
