# DOCUMENTAÇÃO COMPLETA — DONO DA PRANCHETA

## 1. CONCEITO GERAL DO JOGO

O jogo é um simulador de gerenciamento de futebol no qual o usuário assume o papel de um treinador profissional. O objetivo é construir uma carreira no futebol, começando em clubes pequenos ou grandes, administrando equipes, contratando jogadores, montando escalações, definindo estratégias, disputando campeonatos e conquistando títulos.

O jogador não controla diretamente os atletas durante as partidas. Em vez disso, ele toma decisões administrativas e táticas que influenciam o desempenho da equipe. As partidas são calculadas por um motor de simulação que considera a qualidade dos jogadores, suas posições, atributos, formação tática, condição física, moral, mando de campo, adversário e acontecimentos aleatórios.

O jogo deve simular todo o universo do futebol, incluindo os clubes controlados pela inteligência artificial. Todos os clubes precisam contratar, vender jogadores, disputar campeonatos, trocar treinadores e evoluir ao longo das temporadas.

O usuário controla exclusivamente a carreira de seu treinador. Ele pode permanecer em um clube durante vários anos, receber propostas de outras equipes, ser demitido, ficar desempregado e posteriormente conseguir um novo emprego.

O objetivo é proporcionar uma experiência contínua, com temporadas sucessivas, evolução dos clubes, surgimento de novos jogadores e construção de uma história própria.

---

## 2. CRIAÇÃO DE UMA NOVA CARREIRA

Ao iniciar uma nova carreira, o usuário deverá configurar seu treinador e escolher onde deseja começar.

O sistema deverá permitir:

- Escolher nome do treinador.
- Escolher nacionalidade.
- Escolher idade.
- Escolher país onde deseja trabalhar.
- Escolher um clube disponível.
- Começar desempregado, se desejado.
- Escolher o nível de dificuldade.
- Definir a quantidade de países e ligas disponíveis.

A reputação inicial do treinador deverá ser influenciada por sua experiência e pelo nível de dificuldade escolhido.

Treinadores iniciantes devem receber oportunidades principalmente de clubes menores. Treinadores com reputação elevada poderão receber propostas de equipes maiores e mais tradicionais.

O jogo deve gerar uma carreira independente para cada novo arquivo salvo.

---

## 3. SISTEMA DE CLUBES

Cada clube deverá possuir informações próprias:

- Nome.
- País.
- Cidade.
- Camisa nas cores do clube.
- Estádio.
- Capacidade do estádio.
- Divisão.
- Reputação.
- Força do elenco.
- Orçamento disponível.
- Dívidas.
- Folha salarial.
- Torcida.
- Diretoria.
- Treinador atual.
- Histórico de títulos.

Os clubes deverão ter diferentes níveis financeiros e esportivos.

Clubes grandes possuem maior orçamento, reputação, torcida e capacidade de contratar jogadores importantes. Clubes pequenos possuem recursos limitados e precisam trabalhar melhor o mercado e desenvolver jovens atletas.

A reputação de um clube deverá influenciar sua capacidade de contratar jogadores, atrair treinadores e conseguir patrocínios.

A força de um clube deverá ser calculada principalmente pela qualidade de seu elenco, sem depender exclusivamente de sua reputação histórica.

---

## 4. SISTEMA DE JOGADORES

Cada jogador deverá possuir um cadastro individual e características próprias.

Informações básicas:

- Nome.
- Sobrenome.
- Idade.
- Nacionalidade.
- Posição principal.
- Posições secundárias.
- Pé dominante.
- Altura.
- Clube atual.
- Valor de mercado.
- Salário.
- Duração do contrato.
- Energia.
- Moral.
- Condição física.
- Potencial.
- Experiência.
- Reputação.

### 4.1. Atributos dos jogadores

Os jogadores deverão possuir atributos individuais, com valores preferencialmente entre 1 e 100.

Goleiros:
- Reflexos.
- Posicionamento.
- Defesa de pênaltis.
- Saída do gol.
- Reposição.

Defensores:
- Marcação.
- Desarme.
- Cabeceio.
- Força física.
- Posicionamento.
- Velocidade.

Meio-campistas:
- Passe.
- Visão de jogo.
- Técnica.
- Controle de bola.
- Marcação.
- Resistência.
- Criatividade.

Atacantes:
- Finalização.
- Velocidade.
- Drible.
- Posicionamento ofensivo.
- Cabeceio.
- Técnica.

Os atributos deverão influenciar diretamente as ações realizadas durante as partidas.

Um atacante com boa finalização deverá ter maior probabilidade de converter oportunidades. Um zagueiro com boa marcação deverá ter maior capacidade de impedir ataques adversários.

### 4.2. Força geral

Cada jogador deverá possuir uma força geral calculada a partir dos atributos mais importantes para sua posição.

A força geral de um goleiro deverá considerar principalmente reflexos e posicionamento.

A força geral de um zagueiro deverá considerar marcação, desarme, posicionamento e força física.

A força geral de um meio-campista deverá considerar passe, visão de jogo, técnica e resistência.

A força geral de um atacante deverá considerar finalização, velocidade, posicionamento ofensivo e técnica.

Os pesos dos atributos devem variar conforme a posição.

### 4.3. Evolução dos jogadores

Os jogadores deverão evoluir conforme idade, potencial, treinamento e desempenho.

Jogadores jovens com potencial elevado terão maiores possibilidades de evolução.

Jogadores experientes poderão atingir seu auge e posteriormente começar a perder atributos físicos e técnicos.

O sistema deverá permitir:
- Evolução natural.
- Desenvolvimento de jovens.
- Queda de rendimento pela idade.
- Lesões.
- Aposentadoria.
- Surgimento de novos jogadores.

A aposentadoria deverá ocorrer de maneira progressiva, considerando idade, condição física e situação profissional.

---

## 5. SISTEMA DE ELENCO E ESCALAÇÃO

O treinador deverá controlar o elenco de sua equipe.

A tela de escalação deverá apresentar um campo de futebol visual, permitindo organizar os onze titulares e os jogadores reservas.

O usuário deverá poder escolher diferentes formações:

- 4-4-2.
- 4-3-3.
- 4-2-3-1.
- 3-5-2.
- 3-4-3.
- 4-5-1.
- 5-3-2.
- Outras formações compatíveis.

Cada jogador deverá possuir uma posição principal e posições secundárias.

Improvisar um jogador em uma posição incompatível deverá reduzir seu rendimento.

A escalação deverá considerar:
- Força.
- Atributos.
- Energia.
- Moral.
- Suspensões.
- Lesões.
- Adequação à posição.
- Condição física.

O treinador também poderá escolher capitão, cobradores de faltas, escanteios e pênaltis.

---

## 6. SISTEMA TÁTICO

O usuário deverá controlar a estratégia da equipe.

As principais configurações deverão incluir:

### Mentalidade
- Muito defensiva.
- Defensiva.
- Equilibrada.
- Ofensiva.
- Muito ofensiva.

### Estilo de jogo
- Posse de bola.
- Contra-ataque.
- Jogo direto.
- Construção de jogadas.
- Pressão alta.
- Marcação recuada.

### Direção dos ataques
- Pelo meio.
- Pelas laterais.
- Distribuído.

### Intensidade de marcação
- Leve.
- Normal.
- Pesada.

### Ritmo
- Lento.
- Normal.
- Rápido.

### Linha defensiva
- Baixa.
- Média.
- Alta.

As decisões táticas deverão alterar o comportamento da equipe durante a simulação.

Por exemplo, uma equipe com pressão alta poderá recuperar mais bolas no campo adversário, mas também consumirá mais energia e poderá deixar espaços na defesa.

Uma equipe defensiva terá maior preocupação em proteger sua própria área, mas poderá criar menos oportunidades ofensivas.

Uma equipe que joga em contra-ataque deverá aproveitar principalmente os espaços deixados pelo adversário.

Não deverá existir uma única tática que vença todas as partidas. A eficiência deverá depender dos jogadores disponíveis e das características do adversário.

---

## 7. MOTOR DE SIMULAÇÃO DAS PARTIDAS

Este é o principal sistema do jogo.

As partidas não deverão ser decididas simplesmente pela comparação da força geral dos clubes.

O motor de simulação deverá calcular o desempenho de cada equipe considerando diversos fatores:

1. Qualidade dos jogadores.
2. Atributos individuais.
3. Adequação às posições.
4. Formação tática.
5. Estratégia escolhida.
6. Energia dos jogadores.
7. Moral da equipe.
8. Entrosamento.
9. Mando de campo.
10. Qualidade do adversário.
11. Condições da partida.
12. Eventos imprevisíveis.

### 7.1. Cálculo do desempenho coletivo

O motor deverá calcular separadamente:

- Potencial ofensivo.
- Potencial defensivo.
- Qualidade do meio-campo.
- Capacidade de criação.
- Eficiência de finalização.
- Capacidade de recuperação da bola.
- Resistência física.

O potencial ofensivo deverá considerar principalmente atacantes, meias criativos, laterais ofensivos e a estratégia escolhida.

O potencial defensivo deverá considerar goleiro, zagueiros, laterais, volantes e organização tática.

O meio-campo deverá influenciar a capacidade de controlar a partida, distribuir passes e criar oportunidades.

Os cálculos deverão considerar os onze titulares e suas funções dentro da formação.

### 7.2. Simulação dos acontecimentos

A partida deverá ser dividida em pequenos intervalos de tempo.

Em cada intervalo, o motor deverá avaliar as possibilidades de:

- Ataques.
- Passes.
- Finalizações.
- Defesas.
- Desarmes.
- Escanteios.
- Faltas.
- Cartões.
- Lesões.
- Gols.

Uma oportunidade de gol deverá passar por diferentes etapas:

1. A equipe consegue construir uma jogada.
2. A jogada supera ou não a organização defensiva adversária.
3. O atacante consegue ou não finalizar.
4. A finalização é avaliada considerando força, técnica, posição e pressão defensiva.
5. O goleiro tenta realizar a defesa.
6. O motor determina se houve gol.

A probabilidade de marcar deverá depender da qualidade da oportunidade, e não apenas da força geral do atacante.

### 7.3. Imprevisibilidade

O motor deverá possuir uma parcela de aleatoriedade controlada.

Isso significa que equipes mais fortes deverão ter, em condições semelhantes, maiores chances de vencer, mas não deverão ganhar obrigatoriamente.

Uma equipe pequena poderá vencer uma equipe grande por causa de uma boa estratégia, grande atuação do goleiro, eficiência ofensiva ou acontecimentos inesperados.

A aleatoriedade não deverá substituir a lógica esportiva.

### 7.4. Durante a partida

O usuário deverá acompanhar:

- Placar.
- Cronômetro.
- Escalação.
- Posse de bola.
- Finalizações.
- Finalizações no gol.
- Escanteios.
- Faltas.
- Cartões.
- Energia dos atletas.
- Notas individuais.

A partida deverá apresentar uma narração textual dos principais acontecimentos.

O usuário poderá realizar substituições, mudar a formação e alterar as estratégias durante o jogo.

As mudanças deverão produzir efeitos a partir do momento em que forem realizadas.

### 7.5. Encerramento da partida

Após o apito final, o sistema deverá apresentar:

- Resultado.
- Estatísticas.
- Melhores jogadores.
- Piores jogadores.
- Artilheiros.
- Assistências.
- Notas individuais.
- Alterações na classificação.
- Atualização das condições físicas.
- Relatório financeiro, quando aplicável.

---

## 8. SISTEMA DE ENERGIA E CONDIÇÃO FÍSICA

Cada jogador deverá possuir um nível de energia.

A energia será reduzida durante as partidas, principalmente conforme intensidade, posição e participação nas jogadas.

Jogadores que participam de muitas partidas consecutivas poderão apresentar desgaste.

A recuperação deverá acontecer durante os períodos sem jogos, respeitando a condição física do atleta.

O treinador deverá administrar o elenco para evitar desgaste excessivo.

A falta de energia deverá reduzir o desempenho, especialmente velocidade, resistência e capacidade de executar ações durante a partida.

---

## 9. SISTEMA DE LESÕES E SUSPENSÕES

Os jogadores poderão sofrer lesões durante treinamentos e partidas.

As lesões deverão possuir diferentes gravidades e períodos de recuperação.

O sistema deverá considerar idade, condição física, desgaste e intensidade de utilização.

Os atletas também poderão receber cartões amarelos e vermelhos.

Suspensões deverão ser aplicadas de acordo com as regras de cada competição.

Jogadores lesionados ou suspensos deverão ficar indisponíveis para as partidas correspondentes.

---

## 10. MERCADO DE TRANSFERÊNCIAS

O mercado deverá funcionar continuamente durante os períodos permitidos pelas regras de cada liga.

O treinador poderá:

- Comprar jogadores.
- Vender jogadores.
- Fazer propostas.
- Negociar salários.
- Trocar jogadores.
- Emprestar atletas.
- Receber jogadores emprestados.
- Renovar contratos.
- Contratar jogadores livres.

Cada negociação deverá considerar:

- Valor de mercado.
- Idade.
- Potencial.
- Qualidade.
- Duração do contrato.
- Salário.
- Reputação do clube comprador.
- Interesse do jogador.
- Interesse do clube vendedor.

Os clubes controlados pela inteligência artificial também deverão negociar entre si.

O mercado deverá ser dinâmico, fazendo com que os elencos mudem ao longo das temporadas.

---

## 11. INTELIGÊNCIA ARTIFICIAL DOS CLUBES

Todos os clubes não controlados pelo usuário deverão possuir uma inteligência artificial própria.

Essa inteligência deverá ser capaz de:

- Escolher escalações.
- Definir formações.
- Escolher estratégias.
- Substituir jogadores.
- Contratar reforços.
- Vender jogadores.
- Renovar contratos.
- Administrar salários.
- Desenvolver jovens.
- Avaliar resultados.
- Demitir treinadores.

Os clubes deverão possuir objetivos diferentes.

Clubes grandes deverão buscar títulos e contratações importantes.

Clubes pequenos deverão priorizar estabilidade financeira, permanência na divisão e desenvolvimento de jogadores.

A inteligência artificial deverá avaliar as necessidades de cada elenco antes de contratar.

Não deverá contratar jogadores aleatoriamente sem considerar orçamento, posição e qualidade.

---

## 12. CAMPEONATOS E CALENDÁRIO

O jogo deverá possuir diferentes competições.

Exemplos:

- Campeonatos nacionais.
- Segundas e terceiras divisões.
- Copas nacionais.
- Campeonatos estaduais.
- Competições continentais.
- Competições internacionais.
- Torneios de seleções.

Cada campeonato deverá possuir suas próprias regras.

Os campeonatos de pontos corridos deverão utilizar:

- Vitórias.
- Empates.
- Derrotas.
- Pontos.
- Gols marcados.
- Gols sofridos.
- Saldo de gols.

As competições eliminatórias deverão possuir jogos de ida e volta quando aplicável, prorrogação e disputa de pênaltis de acordo com o regulamento.

O sistema deverá gerar calendários coerentes, respeitando intervalos entre partidas e evitando conflitos de datas.

As competições deverão atualizar automaticamente suas classificações.

O jogo deverá simular todas as partidas, inclusive aquelas que não envolvem o clube do usuário.

---

## 13. SISTEMA DE TREINADORES E CARREIRA PROFISSIONAL

O treinador controlado pelo usuário deverá possuir:

- Nome.
- Idade.
- Nacionalidade.
- Reputação.
- Experiência.
- Histórico profissional.
- Títulos conquistados.
- Clubes comandados.
- Aproveitamento.
- Vitórias.
- Empates.
- Derrotas.

A reputação deverá evoluir conforme os resultados e as conquistas.

Treinadores bem-sucedidos deverão despertar interesse de clubes maiores.

### 13.1. Confiança da diretoria

Cada clube deverá possuir uma diretoria com expectativas.

Exemplos:

- Permanecer na primeira divisão.
- Classificar para uma competição continental.
- Conquistar determinado campeonato.
- Terminar entre os primeiros colocados.
- Controlar as finanças.
- Desenvolver jovens jogadores.

A confiança deverá aumentar ou diminuir de acordo com os resultados e o cumprimento dos objetivos.

### 13.2. Demissão

O treinador poderá ser demitido quando apresentar resultados muito abaixo das expectativas.

A demissão deverá considerar:

- Posição na tabela.
- Sequência de derrotas.
- Desempenho nas copas.
- Reputação.
- Objetivos da diretoria.
- Situação financeira.
- Relação com a torcida.

A demissão não deverá acontecer de maneira totalmente aleatória.

### 13.3. Propostas de emprego

Clubes controlados pela inteligência artificial poderão demonstrar interesse no treinador.

O interesse deverá depender de:

- Reputação.
- Experiência.
- Títulos.
- Aproveitamento.
- Situação atual do clube interessado.
- Compatibilidade entre o nível do treinador e a importância da equipe.

O usuário poderá receber propostas e decidir se deseja aceitá-las.

Ao aceitar uma proposta, deixará seu clube atual e assumirá a nova equipe.

### 13.4. Desemprego

Após uma demissão ou saída de um clube, o treinador poderá ficar desempregado.

Durante esse período, poderá receber propostas de outras equipes.

A reputação deverá permanecer registrada, permitindo que ele consiga reconstruir sua carreira.

---

## 14. SISTEMA FINANCEIRO

Cada clube deverá possuir uma administração financeira.

O sistema deverá controlar:

- Saldo bancário.
- Receitas.
- Despesas.
- Salários.
- Transferências.
- Premiações.
- Bilheteria.
- Patrocínios.
- Dívidas.
- Empréstimos.

### Receitas

O clube poderá receber dinheiro através de:

- Venda de jogadores.
- Bilheteria.
- Premiações.
- Patrocínios.
- Competições.
- Receitas comerciais.

### Despesas

O clube deverá pagar:

- Salários.
- Contratações.
- Manutenção do estádio.
- Despesas administrativas.
- Dívidas.

O treinador deverá respeitar os limites financeiros estabelecidos pela diretoria.

Gastos excessivos poderão provocar problemas financeiros e diminuir a confiança da administração.

---

## 15. TORCIDA E REPUTAÇÃO DOS CLUBES

A torcida deverá reagir ao desempenho da equipe.

Bons resultados e títulos deverão aumentar a satisfação.

Sequências ruins poderão provocar insatisfação.

A quantidade de torcedores presentes nos jogos deverá depender de:

- Tamanho da torcida.
- Importância da partida.
- Desempenho recente.
- Reputação do adversário.
- Preço dos ingressos.
- Capacidade do estádio.

A reputação do clube deverá evoluir ao longo de várias temporadas, principalmente através de conquistas e participação em competições importantes.

---

## 16. CATEGORIAS DE BASE E JOVENS PROMESSAS

O jogo deverá gerar jovens jogadores periodicamente.

Cada clube poderá possuir uma estrutura de formação de atletas.

Os jovens deverão apresentar diferentes níveis de potencial.

Alguns poderão se transformar em grandes jogadores, enquanto outros poderão não atingir o potencial esperado.

O treinador poderá promover atletas para o elenco principal.

Os clubes também poderão negociar suas promessas com outras equipes.

Esse sistema deverá manter o universo do jogo vivo durante muitas temporadas.

---

## 17. SISTEMA DE NOTÍCIAS E IMPRENSA

O jogo deverá possuir uma seção de notícias.

Exemplos:

- Clube anuncia novo treinador.
- Jogador é contratado.
- Atleta sofre lesão.
- Diretoria demonstra insatisfação.
- Clube conquista título.
- Treinador recebe proposta.
- Jogador anuncia aposentadoria.
- Clube enfrenta crise financeira.

As notícias deverão ser geradas automaticamente a partir dos acontecimentos reais do universo simulado.

O sistema deverá apresentar manchetes e informações coerentes com os acontecimentos da carreira.

---

## 18. ESTATÍSTICAS E HISTÓRICO

O jogo deverá armazenar informações históricas.

Estatísticas individuais:

- Gols.
- Assistências.
- Partidas disputadas.
- Cartões.
- Média de notas.
- Artilharia.
- Prêmios individuais.

Estatísticas dos clubes:

- Títulos.
- Vitórias.
- Empates.
- Derrotas.
- Gols.
- Aproveitamento.
- Participações em competições.

Estatísticas dos treinadores:

- Clubes comandados.
- Partidas disputadas.
- Vitórias.
- Empates.
- Derrotas.
- Títulos.
- Aproveitamento.
- Histórico de demissões e contratações.

O jogo deverá manter esses registros mesmo após várias décadas de carreira.

---

## 19. PASSAGEM DO TEMPO E EVOLUÇÃO DAS TEMPORADAS

O tempo deverá avançar conforme o usuário progride no calendário.

A cada rodada, o sistema deverá:

1. Simular todas as partidas programadas.
2. Atualizar as classificações.
3. Atualizar estatísticas.
4. Atualizar energia.
5. Processar lesões e recuperações.
6. Verificar suspensões.
7. Atualizar confiança das diretorias.
8. Processar negociações.
9. Gerar notícias.
10. Verificar mudanças de treinadores.

Ao final da temporada, deverão ser processados:

- Campeões.
- Rebaixamentos.
- Acessos.
- Premiações.
- Contratos.
- Aposentadorias.
- Evolução dos jogadores.
- Calendário da temporada seguinte.

O universo deverá continuar evoluindo mesmo quando o usuário não estiver envolvido diretamente em determinada competição.

---

## 20. INTERFACE E NAVEGAÇÃO

A interface deverá ser simples, rápida e intuitiva, com identidade visual própria.

As principais seções deverão ser:

1. Visão geral.
2. Elenco.
3. Escalação.
4. Táticas.
5. Mercado.
6. Calendário.
7. Competições.
8. Classificação.
9. Finanças.
10. Notícias.
11. Estatísticas.
12. Perfil do treinador.
13. Histórico da carreira.

A tela principal deverá mostrar informações importantes, como próximo adversário, posição na tabela, últimos resultados, situação financeira e confiança da diretoria.

---

## 21. SALVAMENTO E CONTINUIDADE

O jogo deverá possuir sistema de salvamento automático e manual.

Cada carreira deverá ser independente.

O sistema deverá preservar:

- Jogadores.
- Clubes.
- Transferências.
- Resultados.
- Campeonatos.
- Classificações.
- Finanças.
- Treinadores.
- Notícias.
- Histórico.

O usuário deverá conseguir fechar o jogo e continuar exatamente de onde parou.

---

## 22. PRINCÍPIOS FUNDAMENTAIS DA SIMULAÇÃO

O jogo deverá respeitar os seguintes princípios:

1. A qualidade do elenco deve influenciar os resultados, mas não determinar todas as partidas.
2. A estratégia do treinador deve produzir consequências reais.
3. A condição física deve influenciar o rendimento.
4. Jogadores devem evoluir e envelhecer.
5. Os clubes controlados pela inteligência artificial devem agir de maneira independente.
6. O mercado deverá funcionar para todos os clubes.
7. Treinadores poderão ser contratados e demitidos.
8. A reputação deverá influenciar oportunidades profissionais.
9. Os campeonatos deverão funcionar de maneira coerente.
10. O universo deverá continuar evoluindo durante várias décadas.
11. O jogo não deverá favorecer artificialmente o usuário.
12. Os acontecimentos deverão ser registrados para manter a coerência histórica.

## 23. RESULTADO ESPERADO

O resultado deverá ser um simulador completo de carreira de treinador de futebol, com nome, telas e visual próprios.

O usuário deverá sentir que está realmente trabalhando como treinador profissional, tomando decisões que influenciam o futuro de seu clube e de sua carreira.

Não basta criar uma interface com botões e informações fictícias. Todos os sistemas deverão estar conectados e funcionar de maneira integrada.

O motor de partidas deverá ser consistente, o mercado deverá ser dinâmico, os adversários deverão possuir inteligência artificial e as temporadas deverão continuar evoluindo independentemente das ações do usuário.

A prioridade deverá ser criar uma experiência de gerenciamento de futebol divertida, estratégica, desafiadora e com grande longevidade.