# HTML Playground 🎮

Arcade pessoal de Luís: jogos HTML5, protótipos e experiências feitos por diversão.

## Jogar

[Abrir a arcade (GitHub Pages, depois de ativado)](https://d3m0ig.github.io/HTML-Playground/)

Também é possível abrir `index.html` diretamente no navegador. Não é necessário instalar dependências.

## Organização

- `index.html`: biblioteca de jogos.
- `games/catalog.js`: catálogo dos jogos publicados.
- `games/<slug>/index.html`: cada jogo numa pasta independente.
- `toolvana/`: Toolvana para o browser (não é um jogo; fica fora do catálogo). Gerada no repositório `caixa-de-ferramentas` com `scripts/versao-web.mjs`; não editar à mão.
- `experiments/`: experiências ainda não publicadas.
- `experiments/video-viagens-timeline/`: faz um vídeo anual das viagens a partir da Timeline da Google. Corre no PC com Node (não é um jogo; fica fora do catálogo).
- `assets/`: recursos partilhados.
- `archive/`: projetos arquivados.
- `templates/game/`: ponto de partida para novos jogos.
- `AGENTS.md` e `CLAUDE.md`: regras de trabalho para agentes de IA.

## Adicionar um jogo

1. Criar uma pasta em `games/`, com nome em minúsculas e hífen.
2. Criar o respetivo `index.html` e recursos locais.
3. Adicionar uma entrada a `games/catalog.js` com id, title, genre, description, emoji, status e path.
4. Verificar no computador e no telemóvel: abertura, controlos, reinício, links e erros da consola.
5. Fazer commit sem alterar outros jogos desnecessariamente.

## Publicação

Em Settings → Pages, selecionar Deploy from a branch, main e / (root), e guardar. Não é necessário configurar GitHub Actions personalizado.

Projeto pessoal, sem obrigação de roadmap, monetização ou lançamento comercial. Não há licença de reutilização concedida neste momento. Não publicar chaves API, credenciais ou dados pessoais.
