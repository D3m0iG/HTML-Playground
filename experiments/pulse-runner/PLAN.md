# Pulse Runner — Plano

Jogo original do género "auto-runner de ritmo", em HTML e em inglês.
Legenda: [x] feito e verificado · [~] em curso · [ ] por fazer

Última atualização: 2026-12-11 (fim da Fase 3)

## Fase 1 — Primeira versão jogável (concluída)
- [x] Confirmar acesso ao ComfyUI local (SDXL base 1.0, sem custos)
- [x] Script de geração de sprites com remoção do fundo preto (`tools/gen.py`)
- [x] Sprites: jogador, cristal, portal, cenário
- [x] Jogo base: cubo, blocos, espinhos, progresso, tentativas, melhor resultado
- [x] Teste automático do nível com robô

## Fase 2 — Todas as mecânicas + menus (concluída)

### Arte (ComfyUI)
- [x] 3 cubos novos (4 no total: robô, ciclope, mocho, máscara)
- [x] 2 cenários novos (caverna de cristal, espaço), um por nível
- [x] Cenários convertidos para JPEG (de ~1,2 MB para ~120 KB cada)

### Física e mecânicas (`js/sim.js`)
- [x] Almofadas de salto e anéis de salto
- [x] Portal de gravidade (correr no teto)
- [x] Portais de velocidade (lento, normal, rápido, turbo)
- [x] Modo nave
- [x] Modo bola
- [x] Modo onda
- [x] Portal mini
- [x] Modo duplo
- [x] Plataformas móveis e blocos que piscam
- [x] Moedas secretas (3 por nível)

### Níveis
- [x] Nível 1 "First Pulse" (cubo, almofadas, anéis, gravidade, velocidade)
- [x] Nível 2 "Sky Circuit" (nave, mini, bola)
- [x] Nível 3 "Fracture Line" (plataformas, onda, duplo, nave invertida)
- [x] Robô de teste por pesquisa: termina os 3 níveis (`node tools/test.js` ou `?test`)
- [x] As 9 moedas foram alcançadas pelo robô em pelo menos uma execução

### Jogo (`js/game.js`)
- [x] Música original gerada em código (3 temas) e efeitos sonoros
- [x] Efeitos visuais: partículas, rasto, fundo a pulsar, mudanças de cor
- [x] Menu inicial
- [x] Ecrã de personagens: 4 cubos e 6 cores
- [x] Seleção de nível com progresso e moedas
- [x] Pausa e ecrã de nível concluído
- [x] Modo treino com pontos de controlo (automáticos, Z para criar, X para apagar)
- [x] Editor de níveis: construir, testar, verificar com o robô, guardar, apagar

### Validação feita
- [x] Robô termina os 3 níveis (Node e browser)
- [x] Browser: menus, personagens, 3 níveis, todos os modos desenhados, treino, vitória, pausa, editor, som a tocar
- [x] Sem erros de código na consola

## Fase 3 — "Faz tudo" (concluída, exceto APK)

### Arte (ComfyUI)
- [x] 4 cubos novos (8 no total: raposa, alienígena, cavaleiro, dragão)
- [x] 3 cenários novos (fábrica, torre, tempestade)
- [x] Textura da bola
- [ ] Ícone da nave: 2 tentativas no Comfy saíram mal (fundo cinzento; vista de cima). A nave continua desenhada por código

### Mecânicas novas (`js/sim.js`)
- [x] 3 modos novos: Hopper (salta sozinho), Blink (teletransporte), Flutter (bater asas)
- [x] Obstáculos: serras, lasers intermitentes, plataformas que caem, espinhos pequenos
- [x] Anel de gravidade, anel de impulso (dash), almofada de teto
- [x] Portal espelho e portais de zoom; câmara que acompanha níveis altos
- [x] 3 níveis novos: "Gear Garden", "Tower Climb" (nível alto), "Mirror Storm"

### Progressão (`js/game.js`)
- [x] Estrelas (terminar, 3 moedas, à primeira) e moedas totais
- [x] Cubos, cores e rastos desbloqueáveis (4 estilos de rasto)
- [x] 10 conquistas e ecrã de estatísticas, com avisos no ecrã
- [x] Saves antigos (v1 e v2) são convertidos automaticamente

### Editor
- [x] Todas as peças novas; altura do nível (9 a 18)
- [x] Desfazer/refazer, selecionar colunas, copiar/colar
- [x] Testar a partir do sítio onde estás; ver o robô a jogar
- [x] Exportar/importar por código de texto (códigos inválidos são rejeitados)

### Acabamento
- [x] Definições: volume da música, volume dos efeitos, reduzir efeitos, ecrã inteiro
- [x] 6 músicas com introdução, parte principal, pausa e segunda parte
- [x] Efeitos: cubo a desfazer-se, tremor do ecrã, transições
- [x] Instalável (PWA) e jogável sem internet depois da primeira visita; botões maiores em ecrãs táteis
- [ ] APK Android: NÃO feito. Precisa da tua autorização explícita para compilar

### Validação feita (2026-12-11)
- [x] Robô termina os 6 níveis (`node tools/test.js` e `?test` no browser)
- [x] As 9 moedas dos níveis 4 a 6 são alcançáveis pelo robô
- [x] Browser: menus, bloqueios e desbloqueios, estatísticas, conquistas, definições guardadas, vitória com estrelas
- [x] Browser: modos novos, serras, laser, plataformas que caem, zoom, nível alto e espelho desenhados corretamente
- [x] Browser: editor (desfazer, refazer, copiar, colar, altura, verificar, guardar, testar aqui, ver robô, exportar, importar com 4 códigos inválidos rejeitados)
- [x] Ficheiros para jogar offline: serviço ativo e 24 ficheiros em cache
- [x] Sem erros de código na consola

## Fase 4 — 50 ideias (em curso, iniciada a 2026-12-11)

Decisões: sem APK (só HTML). Até 5 agentes autorizados; cada ficheiro só tem um agente de cada vez.

- [~] Vaga 1, agente A (Opus): mecânicas novas, modificadores, gerador de níveis (infinito e diário), tutoriais, chefes e níveis bónus — `js/sim.js`, `tools/test.js`
- [~] Vaga 1, agente B (Sonnet): campanha "The Signal", contra-relógio, uma vida, fantasma, loja, missões, XP, medalhas, conquistas, gráfico de mortes, extras do editor, temas, daltónico, teclas e comando, save exportável — `js/game.js`, `index.html`, `sw.js`
- PONTO DE SITUAÇÃO (2026-12-11, PC desligado a meio): vaga 1 concluída (agentes A e B; `node tools/test.js` = 48 PASS, 0 FAIL). Agente C interrompido a meio da vaga 2: zen, modificadores, modo difícil, infinito, diário e nós bónus já aparecem no código mas NÃO foram verificados; 2 jogadores, peças novas do editor e testes no browser por confirmar. Para retomar: reler `tools/SIM_NOTES.md`, `js/game.js`, `js/screens.js`, `js/meta.js` e terminar a vaga 2, depois vagas 3 e testes finais.
- [x] Vaga 2 (retomada e verificada em 2026-12-11, ver abaixo): desenhar e ligar as mecânicas novas, modo infinito, desafio diário, zen, modo difícil, 2 jogadores, gatilhos e decoração no editor
### Auditoria da vaga 2 (2026-12-11, sessão de retoma — só verificação, ainda sem alterações ao código)
Legenda: [x] visto a funcionar no browser (Chromium headless) · [~] no código mas ainda não verificado · [ ] por fazer

- [x] `node tools/test.js` = 48 PASS, 0 FAIL; `node --check` em todos os JS; `/?test` no browser = TEST PASS (21 níveis + 9 presets difíceis)
- [x] Os 15 níveis novos (9 tutoriais, 3 chefes, 3 bónus) ganham-se no ciclo real do jogo com o caminho do robô; sem erros na consola
- [x] Desenho visto em capturas: planador, íman, chaves/portas, gelo, molas, canhão e voo, vento, blocos de batida, escuridão, escudo, muro perseguidor, luz, textos, etiquetas dos portais
- [x] Campanha completa pelos botões: tutoriais opcionais, chefes a fechar cada mundo, bónus abre com todas as moedas do mundo, créditos, coroa
- [x] Totais: desbloqueios e conquistas contam só os 6 níveis principais (18 estrelas / 18 moedas); extras têm contagem à parte
- [x] Zen (nada é guardado), modificadores (não contam para estrelas/medalhas/fantasma e o ecrã diz), modo difícil (marca própria), contra-relógio, desafio diário (melhor + sequência), 2 jogadores (ecrã dividido, só contador guardado), reduzir efeitos (sem tremor nem clarão)
- [~] Infinito: ecrãs e fim de corrida vistos; a passagem para o 2.º troço NÃO foi vista (o meu script de teste dessincronizou; falta repetir)
- [~] Editor: paleta por grupos, ferramenta de texto, gatilhos/decoração, dificuldade no CHECK e nos cartões, link partilhado com peças novas e textos — no código, por testar no browser
- [~] Temas pastel e alto contraste com modo daltónico nas peças novas — por ver em capturas
- [~] Saves antigos (v1/v2/vaga 1) com a campanha nova — a migração `save.camp.old` existe, por testar com saves semeados
- [ ] Pequenos ajustes encontrados: avisar no menu MODS que algumas combinações tornam o nível impossível (ex.: mini+espelho no nível 1); números das chaves/portas aparecem invertidos com o espelho; vitória com modificadores em treino conta como "nível terminado"; texto da vitória em modo difícil
- [ ] Revisão independente (vaga 3), subir versão da cache em `sw.js` se o código mudar, relatório final

## Não testado / riscos conhecidos
- Toque em telemóvel real; instalação como app num telemóvel real
- Em telemóvel na vertical o jogo fica muito pequeno; foi pensado para a horizontal
- Jogar sem internet: confirmei que os ficheiros ficam guardados, não desliguei a rede para experimentar
- Ecrã inteiro e botão de copiar código: não experimentados
- Ninguém jogou os níveis à mão do princípio ao fim: o robô prova que são possíveis, não que a dificuldade é agradável
- O som foi confirmado como "a tocar" pelo estado do áudio; não foi ouvido
- O servidor local de teste por vezes corta o primeiro pedido de uma imagem; o jogo repete o pedido sozinho
- As moedas dos níveis 1 a 3 não foram verificadas de novo nesta fase (a física desses níveis não mudou)

## Ideias para depois (não aprovadas, só sugestões)
- APK Android (à espera da tua autorização)
- Afinar dificuldade depois de jogares
- Ícone da nave feito à mão ou com outro modelo

### Fecho da Fase 4 (2026-12-11, sessão de retoma na nuvem)
Legenda: [x] visto a funcionar no Chromium headless · [ ] não testado

- [x] Ajustes da auditoria: números das chaves/portas legíveis com o espelho; aviso no menu MODS sobre combinações impossíveis; treino com modificadores já não conta como nível terminado; texto próprio na vitória em modo difícil
- [x] Infinito: 4 passagens seguidas entre troços sem erros (distância soma, melhor guardado, nível seguinte mais difícil)
- [x] Editor: paleta por grupos, ferramenta de texto (HTML escapado, desenhado em canvas), peças novas, CHECK com dificuldade 3/5, link partilhado gerado e aberto com o texto
- [x] Link partilhado com nome/textos maliciosos: rejeitado, sem script executado e sem HTML injetado
- [x] Save antigo (v2): estrelas, moedas e acesso ao nível 3 mantidos (`save.camp.old`)
- [x] Temas alto contraste e pastel com modo daltónico em chefes, bónus e tutoriais de planador/íman: perigos com padrão, portas e chaves com número, escuridão com círculo em volta do jogador
- [x] Revisão independente (agente Sonnet, só leitura): 8 achados, todos confirmados a ler o código e corrigidos:
  - limites do editor (2000 colunas, textos até à coluna 2000) alinhados com a importação; um nível mau já não faz falhar a importação de todo o save
  - sequência do desafio diário certa quando se acaba depois da meia-noite (testado, fim de mês incluído)
  - abrir um link partilhado com o editor aberto já não apaga o trabalho
  - link partilhado grande: estimativa de dificuldade com limite menor, para não bloquear o separador
  - importar save: aviso se o armazenamento estiver cheio; limites de níveis (200), moedas e estatísticas aumentados
  - save estragado à mão (`custom:null`, `mis` incompleto, etc.) já não impede o jogo de arrancar (testado com 3 saves)
  - serviço offline passa a ir buscar os ficheiros ignorando a cache HTTP; cache `pulse-runner-v7`
  - Não corrigido (risco baixo): aviso quando `persist()` falha por falta de espaço; teclas reservadas na importação do save
- [x] Juntado ao `main` (c180f81) a pedido do Luís; jogo em https://d3m0ig.github.io/HTML-Playground/experiments/pulse-runner/
- [ ] Não testado: toque em telemóvel real, som ouvido, jogar sem rede, dificuldade agradável à mão, ecrã inteiro, botão de copiar

## Fase 5 — extras sem Comfy (2026-12-11, ramo claude/pulse-runner-fase5)
- [x] Treino: botão LOOP repete o troço entre o último ponto de controlo e onde carregaste; "DRILL THIS SPOT" no ecrã "Where I crash" abre um loop do pior troço
- [x] Modificador "Shield" (começa com escudo que absorve uma pancada; não conta para estrelas). Tentei "Slow" mas torna níveis impossíveis (saltos mais curtos), por isso foi descartado
- [x] Mundo 4 "Afterglow" (pós-créditos): 3 níveis + chefe "Signal Core" com perseguidor, feitos de troços verificados (`tools/gen_world4.js`); `post:true` não mexe nos créditos, na coroa nem nos totais (6 níveis principais)
- [x] Records: tabela por nível; link de desafio `#ch=` com o teu melhor fantasma (nada é enviado; corrida não grava nada)
- [x] 5 cosméticos novos desenhados em código (molduras neon e listras; caras zangada, estrelas, piscadela; mortes faíscas e bolhas) e 2 músicas novas (Afterglow, Signal Core)
- [x] Definição "play upright" para telemóvel na vertical (imagem pequena)
- [x] Revisão independente: 4 achados baixos corrigidos (drill do último troço, LOOP após drill, paleta com músicas 6/7, hash do desafio); ids de níveis infinitos passam a `en<seed>`
- [x] Testes: `node tools/test.js` 53 PASS, 0 FAIL; `/?test` = TEST PASS
- [ ] Não feito: áreas de toque configuráveis (jogo de um só botão, pouco valor); nada testado em telemóvel real nem ouvido

## Fase 6 — ideias de jogabilidade (feito)

Novo no motor (`js/sim.js`, testado pelo bot em `tools/test.js`, 72+ testes):
- Blocos `y` (sólido enquanto carregas) e `e` (sólido enquanto não carregas).
- Portais `O` → `Q` (salta para o próximo Q à direita, mantém a velocidade, aplica as portas que salta).
- Cristal do tempo `T` (2 s de câmara lenta), zonas de gravidade `L` baixa / `X` pesada / `I` normal.
- Modo Slam (porta `5`: carregar no ar mergulha e parte blocos frágeis `6`) e modo Rope (porta `7`: carregar no ar agarra o teto
  ou um poste `8`, segura para balançar, larga para voar).
- Camada de jogo: modificador REWIND (volta 2 s, uma vez por nível, sem estrelas), bónus de cadeia de moedas, TRIAL de mundo
  (os níveis de um mundo seguidos, tempo total com quedas incluídas, melhor tempo em `save.wt`), nível a partir de música
  (`levelFromOnsets` + deteção de batidas em `screens.js`).
- Mundo de demonstração "Pulse Lab": `y1`..`y6` (Press & Hold, Wormholes, Slow & Heavy, High Road, Slam Dunk, Swing Time).

Não feito / simplificado (dito com honestidade ao utilizador): sombra-espelho, co-op com dependência entre jogadores,
rotas ramificadas a sério (High Road só tem a estrada alta obrigatória), "mute rhythm" (já existem blocos de batida A/b e
os novos y/e), órbita circular (os postos `8` do modo Rope cobrem o balanço).

## Fase 7 — mais ideias de jogabilidade (feito)
- Interruptor `0` + barreira `9` + ponte `:`; orbe de velocidade `,` (1,5 s a 1,35x); tapetes rolantes `+` `-`; bola patrulha `;`;
  laser rotativo `_`; modos Bounce (`<`, salta sozinho, carregar no ar faz cair) e Drift (`/`, nave com inércia).
- Níveis `y7`..`y10` no Pulse Lab (o bot acaba todos com as 3 moedas). Mapa de mortes com silhueta do nível; o editor salta para o ponto onde o bot encalha.
- Não feito: salto de parede, moeda fantasma, missões por nível, desafio semanal com regra, GIF do replay, blocos ao ritmo do ficheiro de música.

## Fase 8 — o que tinha ficado por fazer (feito)
- Parede de escalar `?` (carregar sobe, largar escorrega), moeda fantasma `\` (só conta numa tentativa sem quedas), blocos de batida
  mudos `"` / `'` (sólidos só se carregares / largares na batida certa).
- Níveis `y11` Wall Run, `y12` Crossroads (duas estradas a sério: pad = estrada alta com 2 moedas, túnel = estrada baixa com 1),
  `y13` Mute Beat.
- Desafio semanal (um nível + uma regra, verificada pelo bot, +30 shards uma vez por semana) e gravação de vídeo opcional (webm, sem som).
- Continua por fazer: sombra-espelho, co-op com dependência, órbita circular, missões por nível, blocos ao ritmo do ficheiro de música.

## Fase 9 — terceira ronda de jogabilidade (feito)
- `&` saída alternativa do portal (carregar ao entrar no O), `|` zona de rampa de velocidade (até 1,5x), `` ` `` chave com tempo (8 s),
  `ç` moeda pulsante, modos Pogo (`þ`, segurar no ar carrega o salto) e Hook (`ð`, carregar no ar puxa para o próximo poste `8`).
- Combo de estilo: rasar picos conta (`S.gz`, recorde por nível em `stats.sty`). Nível por semente (PLAY → SEED LEVEL).
  Editor: a rota do bot aparece a tracejado depois de CHECK. Níveis `y14` Forks & Ramps, `y15` Pogo & Hook.
- Não feito: boss com fases, elástico entre dois cubos, caixas empurráveis, espelhos de laser, modo mergulho, blocos ao ritmo da música,
  torneio de fantasmas, desbloqueios por feitos, moeda de dois estados (substituída pela moeda pulsante).

## Fase 10 — tudo o que faltava + modo tutorial (feito)
- Motor: bloco de salto de parede `ø` (escorregas pelo lado, cada toque dá um impulso), espelho de laser `µ` (o raio vira para a direita
  até ao próximo bloco), água `æ` (segurar nada para cima, largar afunda devagar), sombra `ŝ` (cópia invertida que também tem de sobreviver),
  elástico `ł` (dois corpos em dual puxam-se; longe demais parte), fase de boss `ß` (o olho do boss muda de cor; o último `ß` = boss vencido),
  órbita `œ` (cubo: carregar no ar perto do ponto e segurar para dar a volta; largar atira-te; cada ponto só serve uma vez),
  caixa `¤` (empurras ao bater nela; enche o primeiro pico que encontra; contra uma parede esmaga-te).
- Níveis de música seguem o tempo do ficheiro (`tempoOf`, `L.bpm`) e ganham blocos de batida A/b a esse tempo.
- Níveis Pulse Lab `y16` Wall Kick, `y17` Deep Blue, `y18` Shadow Pair, `y19` Core Warden (boss em 3 fases). Todos com 3 moedas verificadas pelo bot.
- Objetivos por nível (`levelGoal`, `stats.gl`, +10 shards): STYLE n (só alvos que o bot atinge, testado) ou todas as moedas numa corrida.
- Desbloqueios por feitos: 2 cores de brilho e o rasto Comet ligados a conquistas novas (Showboat, Goal Getter, Warden Down);
  conquistas Lab Graduate, Ghost Champion, Fully Trained.
- Corrida de fantasmas (PLAY → GHOST RACE): até 4 links de desafio + o teu melhor, todos ao mesmo tempo, com classificação.
- Modo tutorial (menu → TUTORIAL MODE): 66 lições, uma por mecânica, em 6 grupos; PLAY / WATCH (o bot mostra) / NEXT LESSON; progresso em `save.tut`.
- Correção: a parede de escalar `?` nunca tinha sido sólida (fase 8). Agora é; chegar a pé a uma parede sem carregar faz cair (não fica preso).
- Simplificado: "co-op com dependência" = elástico entre os dois corpos do modo dual (não liga dois jogadores do modo DUO);
  a órbita dá uma volta no máximo; a batida dos níveis de música segue o tempo mas não está alinhada à fase exata da canção.
