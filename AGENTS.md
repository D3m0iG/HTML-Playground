# Instruções para agentes de IA

## Objetivo
Este repositório é uma coleção pessoal de jogos HTML feitos por diversão. Privilegiar criatividade, simplicidade e jogabilidade, sem transformar cada jogo num projeto comercial.

## Regras
- Comunicar com Luís em português de Portugal. UI em PT-PT por defeito, salvo pedido em contrário.
- Cada jogo vive em games/<slug>/ e tem um index.html próprio. Usar HTML, CSS e JavaScript; preferir funcionamento autónomo, sem servidor, build ou dependências externas.
- Usar caminhos relativos compatíveis com GitHub Pages num subdiretório. Evitar caminhos absolutos iniciados por /.
- Suportar telemóvel e computador, incluindo controlos táteis e teclado quando aplicável. Garantir legibilidade, contraste, foco visível e ausência de scroll horizontal indesejado.
- Integrar todos os jogos publicados em games/catalog.js. Usar IDs únicos. Estados permitidos: playable, prototype.
- Guardar experiências em experiments/ e projetos arquivados em archive/. Não publicar automaticamente experiências inacabadas.
- Manter jogos independentes. Não alterar, apagar ou substituir jogos existentes sem necessidade ou autorização. Nunca alterar outras repos.
- Se houver gravação local, usar chaves localStorage com prefixo exclusivo do jogo e lidar com armazenamento indisponível. Não usar serviços pagos, chaves API, tracking, autenticação ou backend sem autorização.
- Não copiar recursos protegidos de terceiros sem autorização. Não incluir credenciais ou dados privados.

## Fluxo
1. Ler estas instruções e o catálogo antes de trabalhar.
2. Implementar apenas o jogo ou alteração solicitados.
3. Verificar a lógica, controlos, reinício, estados de erro, links e responsividade. Testar no navegador se disponível e declarar testes não realizados.
4. Atualizar o catálogo e, quando necessário, a documentação.
5. Fazer commits claros e pequenos. Indicar o jogo alterado, os testes e o link de acesso esperado.

Não é necessário criar roadmaps extensos para jogos simples.
