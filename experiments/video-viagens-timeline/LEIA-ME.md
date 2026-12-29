# Vídeo das viagens a partir da Timeline da Google

Faz um vídeo vertical (1080×1920, 28 s, 60 imagens por segundo, sem som) com todas as deslocações de um ano: uma cor por deslocação, contador de km, mês e total no fim.

## Como usar

1. No telemóvel: Definições → Localização → Serviços de localização → Linha cronológica → **Exportar dados da Linha cronológica**. Guarda o ficheiro no Google Drive com o nome `Timeline.json` (os nomes dos menus podem mudar com a versão do Android).
2. No PC, abre o PowerShell nesta pasta e corre, mudando o ano:

```powershell
node fazer.js 2027
```

Demora cerca de 2 minutos. O vídeo fica em `Transferências` com o nome `As-minhas-viagens-2027.mp4`. Se já existir um com esse nome, o programa para em vez de o substituir.

Para usar outros caminhos: `node fazer.js <ano> <Timeline.json> <saida.mp4>`

## O que precisa de estar instalado

Windows com Node, ffmpeg e Google Chrome. Não usa internet, npm nem contas.

## Ficheiros

- `fazer.js`: o comando único. Prepara, desenha, junta, confirma que não há quadros em falta nem pretos e apaga os temporários.
- `dados.js`: lê a Timeline e calcula percursos, ritmo e câmara.
- `render.html` e `render.js`: desenham os quadros no Chrome sem janela. Cores, letras e textos estão em `render.html`.
- `mapa/`: dados do mapa, comprimidos.

A Timeline e os percursos não ficam guardados nesta pasta.

## Limites conhecidos

- Só lê a Timeline exportada do Android; a do iPhone tem outro formato.
- Viagens que atravessem o Pacífico (longitude 180°) não ficam bem desenhadas.
- Os voos aparecem como a linha mais curta entre os aeroportos, não a rota real.

## Origem e licença dos dados do mapa

O vídeo mostra estes créditos em baixo; mantém-nos se o publicares.

- Costa e lagos: GSHHG 2.3.7, LGPL, https://www.soest.hawaii.edu/pwessel/gshhg/ (ver `mapa/LICENCA-GSHHG.txt`)
- Estradas e fronteiras: Natural Earth, domínio público, https://www.naturalearthdata.com (fronteiras através do pacote world-atlas, ver `mapa/LICENCA-world-atlas.txt`)
- Cidades: GeoNames, CC BY 4.0, https://www.geonames.org (lista adaptada, com nomes em português)
