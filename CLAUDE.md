# CLAUDE.md — Post-W

> Guia do projeto para o Claude. Leia antes de qualquer tarefa e mantenha este arquivo
> atualizado sempre que uma decisão mudar.

## 1. Visão geral

**Post-W** (nome provisório, igual ao do repositório) é um **RPG pós-apocalíptico** em
**2D isométrico** com **pixel art estilizado**. Ele roda no **navegador** e é acessado por um
**link** (GitHub Pages).

| Item | Definição |
|---|---|
| Gênero | RPG pós-apocalíptico |
| Visão | 2D isométrica (projeção 2:1) |
| Arte | Pixel art estilizado |
| Idioma do jogo | Inglês (só inglês por enquanto) |
| Controles | Teclado + mouse (os de toque vêm depois) |
| Plataforma | Navegador, acessado por link |
| História principal | **Ainda não definida**, de propósito |
| Primeiro cenário | Prólogo pré-apocalíptico: casa de dois andares, protagonista sozinho |

Fase atual: **pré-produção / protótipo**. As mecânicas entram **uma de cada vez**. A
história principal só será definida quando o usuário decidir que chegou a hora.

## 2. Regras de ouro

1. **Não inventar a história.** Nada de lore, causa do apocalipse, facções, nomes de lugares,
   personagens além do protagonista, datas ou eventos. Os textos do jogo devem ser neutros e
   cotidianos. Ideias de história só em conversa, quando o usuário pedir, e nunca no código
   sem aprovação.
2. **Uma mecânica por vez.** Implementar a versão mínima jogável, testar, registrar na seção 9
   e só então seguir para a próxima. Para uma mecânica nova, propor em 2–3 linhas e esperar o
   "ok" do usuário.
3. **Texto do jogo em inglês, conversa em português.** Tudo o que o jogador vê fica em inglês
   (americano). Código, comentários e mensagens de commit também em inglês. As respostas ao
   usuário são em português do Brasil.
4. **Teclado e mouse agora, toque depois.** Toda entrada passa pela camada de ações
   (seção 6), para que o toque seja só mais uma fonte de entrada no futuro. Não criar UI de
   toque (joystick virtual etc.) até o usuário pedir.
5. **Sempre jogável pelo link.** Site estático, sem servidor e sem etapa de build
   obrigatória. Se não roda servido pelo GitHub Pages, está errado.
6. **O usuário trabalha pelo celular.** Mudanças pequenas e incrementais, resumos curtos, e
   sempre dizer **como testar** (quais teclas ou ações) depois de cada entrega.

## 3. Stack técnica

- **HTML5 + JavaScript puro (ES modules, ES2022) + Canvas 2D.** Sem framework, sem bundler,
  sem dependências npm em tempo de execução.
- Motivos: o GitHub Pages serve os arquivos diretamente (o link funciona sem build), não é
  preciso instalar nada no celular, e temos controle total da projeção isométrica e da escala
  pixel-perfect.
- ES modules exigem HTTP (não funcionam via `file://`). Para testar localmente, rode
  `python3 -m http.server 8000` na raiz e abra `http://localhost:8000`.
- Adicionar qualquer biblioteca externa **só com aprovação do usuário**.

## 4. Estrutura de pastas (alvo)

Criar as pastas conforme forem sendo necessárias; não criar pastas vazias.

```
index.html              # página única; carrega src/main.js
src/
  main.js               # boot: canvas, loop, cena inicial
  version.js            # export const BUILD = 'dev'  (o deploy troca pelo hash do commit)
  config.js             # constantes: resolução, tile, velocidades, keybindings
  core/                 # game loop, cenas, eventos, utilidades
  engine/               # renderer, matemática iso, câmera, sprites, ordem de profundidade
  input/                # camada de ações, teclado, mouse/pointer (toque no futuro)
  world/                # carregamento de mapas, andares, colisão, pathfinding
  entities/             # jogador, objetos interativos
  systems/              # interação, portas, escadas (e as próximas mecânicas)
  ui/                   # caixa de texto, prompts, menu de pausa, fonte bitmap
  art/                  # paleta e geradores de pixel art procedural (placeholders)
  data/
    maps/               # house_f0.js (térreo), house_f1.js (andar de cima)
    objects.js          # definição dos objetos (tamanho, colisão, interação)
    strings/en.js       # todos os textos do jogo
assets/                 # sprites/tilesets PNG, fontes, áudio (quando existirem)
tools/                  # scripts de verificação (ex.: smoke test com Playwright)
.github/workflows/deploy-pages.yml
```

## 5. Direção de arte e renderização

**Resolução e escala**
- Resolução lógica de **480×270** (16:9), ampliada por um fator **inteiro** para caber na
  tela, com letterbox escuro nas sobras.
- Pixel-perfect: `ctx.imageSmoothingEnabled = false`, CSS `image-rendering: pixelated` e
  posições finais de desenho (inclusive a da câmera) arredondadas para inteiros.

**Grade isométrica**
- Projeção 2:1. Tile de piso de **32×16 px** (losango); 1 tile ≈ 1 metro.
- Mundo → tela: `sx = (x - y) * 16`, `sy = (x + y) * 8` (x e y em tiles, podem ser
  fracionários).
- Paredes com **48 px** de altura (~3 m). Sprite do personagem em quadro de **16×32 px**
  (~28 px de altura).
- Ordem de profundidade: pela base (o "pé") de cada coisa, com chave `x + y`. Objetos grandes
  usam o canto frontal da sua área ocupada (footprint). Se surgirem erros de sobreposição,
  fatiar o objeto por tile.

**Estilo (pixel art estilizado)**
- Paleta limitada (~32 cores) definida num único arquivo, `src/art/palette.js`. Nenhuma cor
  fora dela.
- Contorno de 1 px na cor mais escura do próprio material (não preto puro), luz vindo de
  cima à esquerda, 2–3 tons por material e dithering com moderação.
- *Proposta a confirmar:* o prólogo usa tons mais quentes e saturados; o mundo
  pós-apocalíptico, quando existir, usa uma variação dessaturada da mesma paleta.
- **Placeholders procedurais:** enquanto não houver sprites desenhados, a arte é gerada por
  código em canvases fora da tela (`src/art/`). Todo sprite é pedido por **chave** a um
  registro (`sprites.get('sofa')`), para que trocar por PNG depois não mexa na lógica.
- Texto desenhado com **fonte bitmap** própria no canvas. Não usar `fillText` com
  antialiasing na tela do jogo.

**Câmera e andares**
- A câmera segue o jogador com suavização e fica limitada às bordas do mapa.
- Renderizar **só o andar atual**. Trocar de andar = fade para preto (~300 ms) + troca de
  mapa.
- **Paredes recortadas (cutaway):** as paredes do fundo (norte/oeste) ficam em altura total;
  as da frente (sul/leste) são desenhadas baixas para não esconder o interior. Paredes
  internas que cobrirem o jogador ficam semitransparentes.

## 6. Controles (teclado + mouse)

| Ação | Teclado | Mouse |
|---|---|---|
| Andar | `WASD` / setas | Clique esquerdo no chão: anda até lá (pathfinding) |
| Correr | `Shift` (segurar) | — |
| Interagir / examinar | `E` (objeto mais próximo, à frente) | Clique esquerdo no objeto: anda até ele e interage |
| Avançar texto | `E` / `Espaço` / `Enter` | Clique esquerdo |
| Pausar / voltar | `Esc` | — |
| Inventário | `I` *(reservado; ainda não existe)* | — |
| Debug | `F3` *(só com `?debug=1` na URL)* | — |

- Mouse sobre um objeto interativo: contorno destacado, nome do objeto e cursor diferente.
- `WASD` é **relativo à tela** (W = subir na tela). Converter o vetor da tela para o mundo
  isométrico e normalizar (andar na diagonal não é mais rápido).
- Velocidades em **tiles por segundo** (andar ≈ 3, correr ≈ 5), nunca em pixels por frame.
- O teclado tem prioridade: apertar `WASD` cancela um caminho de clique em andamento.
- **Camada de ações:** `src/input/` converte eventos brutos em ações (`move`, `run`,
  `interact`, `confirm`, `pause`, `pointer`). O resto do jogo só lê ações. Os keybindings
  ficam num único objeto em `src/config.js`.
- Usar **Pointer Events** (`pointerdown`/`pointermove`/`pointerup`) para o mouse. Efeito
  útil: no celular, um toque já funciona como clique (andar e interagir), o que permite
  testar pelo link antes de existirem controles de toque de verdade.
- `preventDefault` nas setas e no espaço (evita rolar a página) e no menu de contexto do
  canvas.
- Tela inicial "Click to start" (dá foco ao jogo e, no futuro, libera o áudio), mostrando a
  versão (`BUILD`).

## 7. Primeiro cenário: o prólogo na casa

**Premissa:** um dia comum, **antes** do apocalipse. O protagonista está **sozinho** numa
**casa de dois andares**. Ela é o prólogo e também o campo de testes das mecânicas, no lugar
de um mundo aberto grande logo de início.

**Ainda não definido (não inventar):** nome, aparência, gênero e passado do protagonista; por
que está sozinho; como o prólogo termina; qualquer pista do apocalipse. No código o
personagem é só `player`. Nos textos, evitar nome e pronomes do protagonista e usar
descrições neutras (`"A half-empty mug of coffee."`).

**Planta inicial (proposta, ajustável):**

Térreo (`house_f0`)
- Hall de entrada com a porta da frente (por enquanto não abre; sair da casa ainda não faz
  parte do prólogo)
- Sala de estar: sofá, TV, mesa de centro, estante
- Cozinha: geladeira, fogão, pia, mesa com cadeiras
- Lavabo: vaso, pia
- Escada para o andar de cima

Andar de cima (`house_f1`)
- Quarto do protagonista: cama, guarda-roupa, escrivaninha com computador, janela.
  **Ponto de início do jogo.**
- Segundo cômodo (quarto de hóspedes, escritório ou depósito; uso a definir)
- Banheiro: chuveiro, pia, espelho
- Corredor e escada para baixo

**Formato dos mapas:** grade ASCII dentro de um módulo JS (fácil de editar pelo celular),
mais uma lista de objetos. Paredes ocupam tiles inteiros.

```js
// src/data/maps/house_f0.js  (ilustrativo; a planta real sai na implementação)
export default {
  id: 'house_f0',
  floor: 0,
  legend: { '#': 'wall', '.': 'floor_wood', ',': 'floor_tile', 'D': 'door', '<': 'stairs_up' },
  grid: [
    '##########',
    '#....#,,,#',
    '#....D,,,#',
    '#....#####',
    '#<.......#',
    '##########',
  ],
  objects: [
    { type: 'sofa', x: 2, y: 1, facing: 'S' },
    { type: 'fridge', x: 7, y: 1, facing: 'S' },
  ],
};
```

**Objetos e textos**
- Todo móvel interativo tem pelo menos um texto de *examine* em `strings/en.js`.
- Casa "vivida", mas genérica: sem marcas reais, nomes de pessoas, cidades ou datas.
- Objetos com estado simples entram quando a mecânica existir (porta aberta/fechada, luz
  acesa/apagada, TV ligada/desligada).
- Objetos que parecem "ganchos de história" (TV ou rádio com notícias, cartas, fotos com
  pessoas) ficam com texto neutro até a história ser definida.

## 8. Textos e localização

- Todo texto visível fica em `src/data/strings/en.js`, acessado por chave:
  `t('object.fridge.examine')`. Nada de string solta na lógica.
- Inglês americano, frases curtas e claras.
- A estrutura já permite outros idiomas no futuro (ex.: `pt-BR.js`), mas **não** adicionar
  outros idiomas agora.

## 9. Registro de mecânicas

Legenda: ✅ feito · 🚧 em andamento · 📋 planejado (aprovado) · 💡 ideia (precisa de aprovação)

| Mecânica | Status | Notas |
|---|---|---|
| Renderização isométrica + câmera | 📋 | Seção 5 |
| Movimento pelo teclado (WASD/setas, correr) | 📋 | |
| Clicar para andar (A* na grade) | 📋 | |
| Colisão com paredes e móveis | 📋 | |
| Examinar/interagir + caixa de texto | 📋 | Mouse sobre o objeto, `E`, clique |
| Portas (abrir/fechar) | 📋 | |
| Escadas / troca de andar | 📋 | Com fade |
| Paredes recortadas (cutaway) | 📋 | |
| Menu de pausa | 📋 | Resume / Controls |
| Interruptores de luz | 💡 | |
| Inventário | 💡 | Tecla `I` reservada |
| Necessidades (fome, sede, sono…) | 💡 | |
| Salvar/carregar (localStorage) | 💡 | |
| Ciclo dia/noite | 💡 | |
| Áudio (ambiente, passos) | 💡 | |
| Controles de toque | 💡 | Depois que teclado e mouse estiverem estáveis |
| Combate, saque, crafting, NPCs | 💡 | Pós-prólogo |

Ao concluir ou mudar uma mecânica, atualizar esta tabela **no mesmo commit**.

## 10. Convenções de código

- ES modules com exports nomeados; arquivos pequenos e focados (até ~300 linhas).
- Loop com update de passo fixo (60 Hz) e render a cada `requestAnimationFrame`.
- Conteúdo orientado a dados: mapas, objetos e textos ficam em `src/data/`; a lógica não
  conhece objetos específicos pelo nome.
- Constantes (tile, resolução, velocidades, keybindings) em `src/config.js`.
- Nenhuma variável global, exceto `window.__game` para depuração.
- `?debug=1` na URL: overlay com FPS, tile sob o mouse, grade de colisão e caminho do
  pathfinding.
- Caminhos sempre **relativos** (`./src/main.js`, nunca `/src/main.js`), porque o site fica
  em `/Post-W/`.

## 11. Testes e verificação

- Servir localmente com `python3 -m http.server 8000`.
- Smoke test com Playwright (já instalado no ambiente cloud; não reinstalar): abrir a página,
  conferir que não há erros no console, tirar um screenshot e **olhar** o resultado antes de
  afirmar que algo visual funciona.
- Testar numa janela 16:9 e numa proporção mais estreita (celular deitado) para conferir a
  escala e o letterbox.

## 12. Deploy e link

- **Link do jogo:** https://richarlyssonalexandre9-ui.github.io/Post-W/
- O deploy é automático pelo workflow `.github/workflows/deploy-pages.yml`, a cada push na
  branch `main` (também dá para rodar manualmente na aba Actions).
- Configuração necessária, uma única vez: no GitHub, **Settings → Pages → Build and
  deployment → Source: GitHub Actions**.
- O desenvolvimento acontece em branches `claude/...`; o link só muda depois do merge na
  `main`.
- O workflow grava o hash do commit em `src/version.js`. O jogo mostra esse `BUILD` na tela
  inicial, para confirmar que o celular carregou a versão nova (o GitHub Pages pode manter
  cache por alguns minutos).

## 13. Decisões em aberto

- Nome final do jogo (Post-W é provisório)
- História principal, causa do apocalipse, identidade do protagonista
- Como o prólogo termina e faz a transição para o pós-apocalipse
- Arte final: manter a procedural ou trocar por sprites desenhados
- Música e efeitos sonoros
- Quando e como entram os controles de toque

## 14. Histórico de decisões

- **2026-12-01** — Definições do usuário: RPG pós-apocalíptico, 2D isométrico, pixel art
  estilizado, só inglês, teclado + mouse, história em aberto, primeiro cenário = casa de dois
  andares (prólogo pré-apocalíptico, protagonista sozinho), acesso por link.
- **2026-12-01** — Escolha técnica: JS puro + Canvas 2D, sem build, deploy no GitHub Pages via
  Actions. Resolução lógica 480×270, tile 32×16.
