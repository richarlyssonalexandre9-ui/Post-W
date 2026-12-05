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
| Controles | Esquemas "Keyboard & Mouse" e "Touch" (Options → Controls) |
| Plataforma | Navegador, acessado por link |
| História principal | **Ainda não definida**, de propósito |
| Primeiro cenário | Prólogo pré-apocalíptico: casa de dois andares, protagonista sozinho |
| Protagonista | Criado pelo jogador: nome, sexo e aparência (retrato 3:4) |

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
4. **Dois esquemas de controle: Keyboard & Mouse e Touch.** Toda entrada passa pela camada
   de ações (seção 6). O esquema escolhido em Options → Controls muda dicas, rótulos e
   botões na tela; teclado, mouse e toques funcionam nos dois. O Touch hoje é: analógico
   esquerdo, tocar para andar/examinar/usar escada e botões + / − de zoom. Novos controles
   de toque (botão de ação, pinça etc.) só quando o usuário pedir.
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
index.html              # página única; carrega src/main.js e mostra erros na tela
src/
  main.js               # boot, estados do jogo (menu / create / play), update e render
  version.js            # export const BUILD = 'dev'  (o deploy troca pelo hash do commit)
  config.js             # constantes: resolução, tile, paredes, velocidades, keybindings
  core/                 # loop.js (passo fixo), i18n.js (t()), play.js (cliques, examinar,
                        # escadas, zoom, UI do jogo), settings.js (opções salvas)
  engine/               # screen.js (escala), iso.js, renderer.js (câmera + desenho), depth.js
  input/                # input.js: camada de ações (teclado + pointer); joystick.js:
                        # analógico esquerdo do esquema Touch
  world/                # world.js (mapa, cômodos, paredes, colisão), collision.js, pathfinding.js
  entities/             # player.js
  systems/              # stairs.js (troca de andar), interaction.js (examinar); próxima: portas
  ui/                   # font.js (fonte bitmap), menu.js (menu principal), creator.js
                        # (criação de personagem), hud.js (dicas, rótulos), dialog.js
                        # (caixa de texto), debug.js
  art/                  # palette.js, geom.js (formas 3D + interseção de raios), raster.js
                        # (rasterizador iluminado), floors.js, walls.js, furniture.js
                        # (orientação + montagem), character.js (sprite do protagonista:
                        # 8 direções, animações, cache), markers.js
    person/             # modelo de pessoa do jogo: body.js (esqueleto, corpo, roupa, poses),
                        # head.js (cabeça, rosto pintado, óculos, brincos), hair.js (cabelos e
                        # barba; usado também pelo retrato)
    models/             # modelos dos móveis: rooms.js, kitchen-bath.js, stairs.js, helpers.js
    portrait/           # retrato 3D: face.js (rosto), bust.js (pescoço, roupa, óculos, joias),
                        # index.js (câmera, fundo, renderPortrait)
  data/
    maps/               # house_f0.js (térreo), house_f1.js (andar de cima)
    objects.js          # definição dos objetos (tamanho, modelo) e dos tapetes
    appearance.js       # campos/opções da criação de personagem, padrões, aleatório
    strings/en.js       # todos os textos do jogo
assets/                 # sprites/tilesets PNG, fontes, áudio (quando existirem)
tools/smoke.cjs         # smoke test com Playwright (seção 11)
.github/workflows/deploy-pages.yml
```

## 5. Direção de arte e renderização

**Resolução, escala e zoom**
- A interface (textos, caixa de texto, menu) usa uma tela lógica de **480×270**
  (16:9), ampliada por um fator **inteiro** `S` para caber na tela, com letterbox escuro.
- A arte do mundo tem o **dobro da resolução** da interface: `ART = 2` pixels de arte por
  "px de modelo" (`config.js`). O canvas tem o tamanho real do aparelho (`480·S × 270·S`) e
  o mundo é desenhado com um fator inteiro `k` = pixels do aparelho por pixel da arte. O
  zoom padrão é `k = zoomMin(S) = max(1, ⌊S/2⌋)` (o andar inteiro cabe) e a rodinha muda
  `k` de 1 em 1 até `zoomMax(S)` (3x). Como `k` é sempre inteiro, a pixel art fica nítida.
- Pixel-perfect: `ctx.imageSmoothingEnabled = false`, CSS `image-rendering: pixelated`,
  sprites em posições inteiras da arte e câmera arredondada para pixels do aparelho.
- Unidades: "px do mundo" (arte/projeção iso) e "px da UI" (480×270). Conversões ficam no
  `renderer.js` (`viewToWorld`, `worldToView`, `pick`).

**Grade isométrica**
- Projeção 2:1. Tile de piso de **64×32 px de arte** (losango); 1 tile ≈ 1 metro.
- Mundo → tela (px de arte): `sx = (x - y) * 32`, `sy = (x + y) * 16 - z * 2` (x e y em
  tiles, podem ser fracionários; z em px de modelo, 16 por tile).
- Paredes com **48 px de modelo** de altura (~3 m) e **0,2 tile de espessura**, passando
  pelo meio dos tiles `#`; vãos de porta têm verga (`DOOR_TOP` = 35). O personagem tem
  ~33 px de modelo de altura, com cabeça grande (estilizado, para ler bem em 1x).
- **Sprite do protagonista** (`art/character.js` + `art/person/`): um boneco articulado
  (cápsulas e elipsoides: quadril, joelhos, cotovelos; a perna de apoio fica no chão, o que
  dá o balanço do andar), cabeça redonda com o rosto pintado e cabelo em volume (casca
  recortada na linha do cabelo, tufos, rabo, coque). Girado (`rasterize(..., { yaw })`)
  em **8 direções** (`FACINGS` no `iso.js`: E, SE, S, SW, W, NW, N, NE, relativas à
  tela), com `idle`, `walk` e `run` (6 quadros cada). Os quadros são gerados sob demanda e
  guardados em cache até a aparência mudar (`setCharacterAppearance`).
- Ordem de profundidade: pela base (o "pé") de cada coisa, com chave `x + y`. Objetos grandes
  usam o canto frontal da sua área ocupada (footprint). Se surgirem erros de sobreposição,
  fatiar o objeto por tile.

**Estilo (pixel art estilizado)**
- Paleta limitada, definida num único arquivo (`src/art/palette.js`): cada material é uma
  rampa de 5 tons (contorno, escuro, médio, claro, brilho). Nenhuma cor fora dela.
- Contorno de 1 px na cor mais escura do próprio material (não preto puro), luz vindo de
  cima à esquerda, 2–3 tons por material e dithering com moderação.
- *Proposta a confirmar:* o prólogo usa tons mais quentes e saturados; o mundo
  pós-apocalíptico, quando existir, usa uma variação dessaturada da mesma paleta.
- **Arte procedural iluminada:** enquanto não houver sprites desenhados, a arte é gerada por
  código (`src/art/`). Móveis, paredes e personagem são modelos 3D feitos de formas
  (`geom.js`: caixa com cantos arredondados, elipsoide, cilindro/tronco de cone, cápsula e
  `blob`, uma mistura suave de elipsoides usada no rosto do retrato; planos `clip`/`cut`
  recortam formas, ex.: o cabelo). `raster.js` lança um raio por pixel na mesma projeção do
  piso e pinta com luz (de cima à esquerda), rampas de 5 tons com dithering só na
  transição, sombras projetadas, brilho especular (`shine`), linhas internas e contorno.
  Piso (tábuas, azulejos, xadrez), tapetes, luz das janelas, sombras suaves dos móveis e
  escada ficam pré-renderizados numa camada só (`floors.js`). Móveis encostados numa parede
  são puxados até a face dela (`snapToWalls` no `world.js`). A lógica só conhece o
  tipo/modelo do objeto (`data/objects.js`), então trocar por PNG depois não mexe na lógica.
- Texto desenhado com **fonte bitmap** própria no canvas. Não usar `fillText` com
  antialiasing na tela do jogo.

**Câmera e andares**
- A câmera segue o jogador com suavização e fica limitada às bordas do mapa.
- Renderizar **só o andar atual**. Trocar de andar = fade para preto (0,3 s) + troca de
  mapa + fade de volta. Cada andar tem seu próprio mundo e sua arte pré-renderizada
  (`main.js` guarda os dois); os dois andares usam as mesmas coordenadas, com a escada no
  mesmo lugar.
- Paredes ocupam **tiles inteiros** (`#` no mapa).
- **Paredes recortadas (cutaway) por cômodo:** cada parede sabe quais cômodos ela esconde na
  tela. As paredes que escondem o cômodo onde o jogador está baixam (animação) para 8 px; as
  outras ficam em altura total (dá para ver a fachada da casa e os fundos de cada cômodo).
  Paredes ou móveis altos que ainda cobrirem o jogador ficam semitransparentes (teste por
  pixel, com a máscara de cada sprite).
- Coisas presas na parede (espelho, chuveiro) só em **paredes externas do fundo**, que
  nunca baixam; numa parede que baixa elas ficariam flutuando.

## 6. Controles (teclado + mouse)

| Ação | Teclado | Mouse |
|---|---|---|
| Andar | `WASD` / setas | Clique esquerdo no chão: anda até lá (pathfinding); no Touch, também o analógico esquerdo |
| Usar escada | Andar para dentro da escada | Clique na escada: anda até ela e troca de andar |
| Correr | `Shift` (segurar) | No Touch: empurrar o analógico até o fim |
| Interagir / examinar | `E` (objeto mais próximo, de preferência o que está à frente) | Clique no objeto: anda até ele e examina |
| Avançar / fechar texto | `E` / `Espaço` / `Enter` (1º mostra tudo, 2º fecha); `Esc` fecha | Clique |
| Zoom | — | Rodinha do mouse (1 degrau por "clique" da rodinha); no esquema Touch, botões + e − no canto da tela |
| Pausar / voltar | `Esc` *(pausa ainda não existe)* | — |
| Inventário | `I` *(reservado; ainda não existe)* | — |
| Debug | `F3` *(só com `?debug=1` na URL)* | — |

- Mouse sobre um objeto interativo: contorno claro, nome do objeto e cursor de mãozinha.
  Sem mouse em cima, o objeto que o `E` examinaria fica com contorno e o rótulo
  `[E] Nome`. No toque não há rótulo: tocar no móvel já anda até ele e examina.
- Clique em um móvel: o personagem anda até perto dele (o clique é resolvido pelo pixel
  desenhado, `renderer.pick`, não pelo chão atrás do móvel).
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
- **Menu principal** (básico, `src/ui/menu.js`): título, "New Game" e "Options" sobre a
  casa escurecida, com a versão (`BUILD`) no canto. Options → Controls → escolha entre
  **Keyboard & Mouse** e **Touch** (botões de rádio) e a tabela de controles do esquema
  escolhido. `W`/`S` ou setas escolhem, `Enter`/`E`/`Espaço` confirmam, `Esc` volta; o mouse
  seleciona ao passar e confirma no clique; no celular, toca-se na opção. "New Game" abre a
  criação de personagem.
- **Analógico esquerdo** (esquema Touch, `src/input/joystick.js`): fixo no canto inferior
  esquerdo (`STICK` no `config.js`). Um dedo (ou o mouse) que encosta perto dele é
  capturado: os eventos param ali (ouvinte na fase de captura da `window`) e não viram
  toque no mundo; outros dedos continuam funcionando. A direção vai para `input.stick()`
  e o personagem anda na tela exatamente na direção do analógico (vetor da tela
  `(sx, sy)` → mundo `(sx + 2·sy, 2·sy − sx)`); quanto mais empurrado, mais rápido, e no
  fim (`STICK.run`) corre. Some (e solta) durante caixas de texto, menus e fades; como o
  teclado, cancela um caminho de toque em andamento.
- **Opções salvas** (`src/core/settings.js`): `game.settings = { controls }`, guardado no
  `localStorage` (`postw.settings`). Sem escolha salva, celular (`pointer: coarse`) começa
  em Touch e computador em Keyboard & Mouse. `game.touch` é só leitura (vem da escolha);
  não mudar o esquema sozinho pelo tipo do último clique. A primeira interação com o menu dá foco ao jogo (e, no futuro, libera o
  áudio). Ainda não dá para voltar ao menu durante o jogo (isso vem com o menu de pausa).
- **Criação de personagem** (`src/ui/creator.js`): retrato 3:4 à esquerda (144×192 px, um
  busto 3D renderizado pelo mesmo `raster.js` com uma câmera frontal ortográfica; guarda
  os 12 últimos em cache), 13 abas à direita (Basics, Hair, Forehead, Eyes, Eyebrows, Nose, Mouth,
  Cheeks, Jaw, Chin, Ears, Extras, Clothes) com campos `< valor >`, e os botões Back /
  Randomize / Start. Teclado: `W`/`S` escolhem a linha (abas, campos, botões), `A`/`D`
  mudam, `Tab`/`Shift+Tab` trocam de aba, `Enter` age, `Esc` volta. Mouse/toque: tocar na
  aba; tocar na metade esquerda/direita do valor volta/avança. O nome é digitado num
  `<input>` invisível (o foco acontece dentro do toque, para abrir o teclado do celular);
  enquanto ele tem foco, as teclas não chegam ao jogo (`input.js`). Start sem nome mostra
  um aviso. Start salva `game.protagonist = { name, appearance }` e começa no quarto.
  À direita dos campos, uma prévia do sprite do jogo (1x) anda no lugar e gira pelas 8
  direções, já com a aparência atual.

## 7. Primeiro cenário: o prólogo na casa

**Premissa:** um dia comum, **antes** do apocalipse. O protagonista está **sozinho** numa
**casa de dois andares**. Ela é o prólogo e também o campo de testes das mecânicas, no lugar
de um mundo aberto grande logo de início.

**Protagonista:** nome, sexo e aparência são escolhidos pelo jogador na criação de
personagem (`game.protagonist`). **Ainda não definido (não inventar):** passado do
protagonista; por que está sozinho; como o prólogo termina; qualquer pista do apocalipse.
Nos textos, continuar evitando nome e pronomes do protagonista e usar descrições neutras
(`"A half-empty mug of coffee."`).

**Aparência (`src/data/appearance.js`):** objeto plano `{ campo: opção, name }`. Campos
`scale: true` viram números centrados na opção do meio (ex.: Small/Average/Large → -1/0/1,
`numeric(a, campo)`). As cores de pele, cabelo, olhos, lábios, metais e roupas ficam em
`PEOPLE` no `palette.js`, com as mesmas chaves das opções. O retrato (`src/art/portrait/`) é
um busto 3D levemente virado: o rosto é um `blob` moldado pelos campos (testa, maxilar,
queixo, bochechas, nariz, lábios, orelhas) e os olhos, sobrancelhas, boca e marcas são
pintados sobre ele; cabelo vem do mesmo `person/hair.js` do sprite. O sprite do
jogo usa a mesma aparência: sexo (proporções), pele, porte, estilo e cor do cabelo, barba,
cor dos olhos e das sobrancelhas, batom, blush, tamanho da orelha, brincos e metal, óculos,
tipo e cor da roupa. Detalhes finos do rosto (formato de nariz, queixo, maxilar, testa),
piercings, cicatrizes, pintas e sardas ficam só no retrato (pequenos demais para o sprite).

**Planta:** os dois andares existem e são ligados pela escada.

Térreo (`house_f0`, implementado; vai duas fileiras mais ao sul que o andar de cima)
- Hall de entrada: porta da frente (desenhada na parede, ainda não abre; sair da casa não faz
  parte do prólogo), cabideiro, capacho, banco com sapatos, planta, escada para cima
- Sala de estar: sofá (de costas para a câmera, virado para a TV), TV desligada no rack,
  mesa de centro, tapete, abajur de pé, estante, planta
- Cozinha: geladeira, bancada, fogão, pia, mesa com 3 cadeiras, piso xadrez
- Lavabo: pia com espelho (na parede externa), vaso

Andar de cima (`house_f1`, implementado)
- Quarto do protagonista: cama, criado-mudo com abajur, guarda-roupa, escrivaninha com
  computador, cadeira, tapete, planta, janelas. **Ponto de início do jogo.**
- Depósito: caixas, estante, poltrona velha (uso definitivo do cômodo ainda em aberto)
- Banheiro: box com chuveiro, pia com espelho, vaso, cesto de roupa
- Corredor: aparador, planta, passadeira e a escada para baixo com corrimão

**Formato dos mapas:** grade ASCII dentro de um módulo JS (fácil de editar pelo celular),
mais listas de objetos e tapetes. Veja `house_f1.js` como modelo:
- `legend`: o que cada caractere é (`#` parede, `W` parede com janela, `D` porta fechada na
  parede, `.` `,` `:` `;` pisos, `d` vão de porta, `>` escada, espaço = lado de fora).
- `rooms`: nome e papel de parede de cada cômodo (os cômodos são detectados sozinhos).
- `objects`: `{ type, x, y, front }` — x/y é o canto da área ocupada; `front` diz para onde
  a frente do móvel aponta: `'y'` (padrão), `'x'`, `'-y'` ou `'-x'`. Encostado na borda
  de um tile de parede, o móvel é puxado até a face da parede (as paredes são finas);
  `snap: false` no `objects.js` desliga isso (ex.: escada).
- A câmera nunca vê os lados −x/−y. Com a frente para `-x`/`-y`, vemos as costas do móvel
  (ex.: sofá virado para a TV); use isso de propósito.
- `stairs`: lista de escadas com a área (`x0..x1`, `y0..y1`), o visual (`dir: 'down'` =
  vão com degraus descendo; `'up'` = objeto `stairs_up`), a `zone` onde o jogador entra, a
  direção de entrada `enter` e o destino `to: { map, x, y, facing }`. O destino tem que
  ficar **fora** da zona da outra escada.

**Objetos e textos**
- Um objeto é interativo quando `strings/en.js` tem `object.<chave>.examine` (e
  `object.<chave>.name` para o título). A chave é o `type` do objeto, ou o campo `examine`
  do objeto no mapa, para dar um texto próprio (ex.: a estante da sala usa `'bookshelf'`).
- Textos curtos (1–2 frases, cabem em 3 linhas da caixa); a caixa quebra em páginas se
  precisar.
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
| Renderização isométrica + câmera | ✅ | Seção 5 |
| Movimento pelo teclado (WASD/setas, correr) | ✅ | |
| Clicar/tocar para andar (A* na grade) | ✅ | Toque funciona como clique; clique em móvel anda até ele |
| Colisão com paredes e móveis | ✅ | Caixa do jogador: meia-largura 0,2 tile |
| Examinar/interagir + caixa de texto | ✅ | Clique/toque no móvel ou `E`; contorno + nome ao passar o mouse |
| Zoom da câmera | ✅ | Rodinha do mouse; 1x a 3x em degraus inteiros |
| Portas (abrir/fechar) | 📋 | |
| Escadas / troca de andar | ✅ | Andar para dentro ou clicar; fade 0,3 s |
| Paredes recortadas (cutaway) | ✅ | Por cômodo + transparência |
| Menu principal (básico) | ✅ | New Game / Options; mostra o `BUILD` |
| Opções → Controles (Keyboard & Mouse / Touch) | ✅ | Escolha salva no navegador; padrão pelo aparelho |
| Criação de personagem (retrato 3:4) | ✅ | Nome, sexo e ~45 campos de aparência em 13 abas; Randomize |
| Sprite do protagonista com a aparência escolhida | ✅ | 8 direções, idle/andar/correr; prévia na criação |
| Dica de controles no jogo | ✅ | Some depois de andar um pouco |
| Visual 2x (luz, sombras, paredes finas, móveis, boneco e retrato 3D) | ✅ | Seção 5; pedido do usuário |
| Menu de pausa | 📋 | Resume / Controls |
| Interruptores de luz | 💡 | |
| Inventário | 💡 | Tecla `I` reservada |
| Necessidades (fome, sede, sono…) | 💡 | |
| Salvar/carregar (localStorage) | 💡 | |
| Ciclo dia/noite | 💡 | |
| Áudio (ambiente, passos) | 💡 | |
| Controles de toque (básico) | ✅ | Esquema Touch: tocar para andar/examinar/escada, botões + / − de zoom |
| Analógico esquerdo (Touch) | ✅ | Analógico de verdade: velocidade pela força, no fim corre; multitoque |
| Botão de ação / pinça para zoom | 💡 | Só se o usuário pedir |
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
- Smoke test: `node tools/smoke.cjs <pasta-de-saída>` (usa o Playwright já instalado no
  ambiente cloud; não reinstalar). Ele abre o jogo, testa o menu (Options → Controls pelo
  teclado, escolhe Touch pelo mouse e confere que a escolha continua após recarregar,
  volta para Keyboard & Mouse, `Esc` duas vezes, New Game pelo mouse), a criação de personagem (Start sem nome, digitar o nome,
  trocar campos por teclado e clique, Randomize, Start, e desenha o retrato e o sprite do jogo com cada opção
  de cada campo nos dois sexos), anda com o teclado e
  por cliques por todos os cômodos dos dois andares, desce e sobe a escada (clique e
  teclado), examina a cama (clique e `E`), testa o zoom pela rodinha e pelos botões + / −
  do esquema Touch, arrasta o analógico (e confere que ele não vira clique no mundo),
  salva screenshots e
  falha se a página registrar erros ou se algum passo não chegar onde devia. **Olhar** os screenshots antes de afirmar que algo visual funciona.
- Para inspecionar detalhes, usar viewport 1920×1080 (escala 4) e `?debug=1`.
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
- O workflow tem dois jobs: `build` (monta `_site/` e envia o artefato) e `deploy`
  (publica). Publicar no mesmo job, logo após o envio, passou a falhar com "No artifacts
  named github-pages" (o artefato demora a aparecer para a API do Pages).
- Se um deploy falhar, **não** usar "Re-run failed jobs" (o re-run encontra dois artefatos
  com o mesmo nome e falha de novo): rodar o workflow de novo pela aba Actions → "Run
  workflow" na `main` (ou um novo push na `main`).
- O workflow grava o hash do commit em `src/version.js`. O jogo mostra esse `BUILD` na tela
  inicial, para confirmar que o celular carregou a versão nova (o GitHub Pages pode manter
  cache por alguns minutos).

## 13. Decisões em aberto

- Nome final do jogo (Post-W é provisório)
- História principal, causa do apocalipse, passado do protagonista
- Como o prólogo termina e faz a transição para o pós-apocalipse
- Arte final: manter a procedural ou trocar por sprites desenhados
- Música e efeitos sonoros
- Controles de toque além do analógico (botão de ação? pinça para zoom?)

## 14. Histórico de decisões

- **2026-12-01** — Definições do usuário: RPG pós-apocalíptico, 2D isométrico, pixel art
  estilizado, só inglês, teclado + mouse, história em aberto, primeiro cenário = casa de dois
  andares (prólogo pré-apocalíptico, protagonista sozinho), acesso por link.
- **2026-12-01** — Escolha técnica: JS puro + Canvas 2D, sem build, deploy no GitHub Pages via
  Actions. Resolução lógica 480×270, tile 32×16.
- **2026-12-01** — Primeira versão jogável: só o andar de cima (escada visível, mas
  bloqueada); paredes como tiles inteiros com recorte por cômodo; arte procedural feita de
  caixas 3D rasterizadas; personagem provisório (cabelo escuro, camiseta verde-azulada,
  jeans) até o protagonista ser definido; toque já funciona como clique; no celular em pé,
  a tela inicial sugere girar o aparelho.
- **2026-12-01** — Térreo + escadas: o térreo é maior que o andar de cima (hall de entrada
  ao sul) e a escada fica no mesmo lugar nos dois andares; a porta da frente é parte da
  parede (fechada); itens de parede só em paredes externas do fundo; cliques usam o pixel
  desenhado para saber em qual móvel/escada o jogador clicou.
- **2026-12-01** — Examinar + zoom: textos neutros em inglês para todos os móveis (sem
  fotos/notícias/nomes); clicar num móvel anda até o lado dele no mesmo cômodo; o canvas
  passou a usar a resolução real do aparelho, com o mundo em escala inteira (zoom pela
  rodinha, 1x–3x) e a interface sempre em 480×270.
- **2026-12-01** — Menu principal básico no lugar da tela "Click to start": New Game e
  Controls (será melhorado depois; Continue/opções entram quando houver salvar/configurações).
- **2026-12-02** — Criação de personagem: o jogador escolhe nome, sexo (Male/Female) e a
  aparência num retrato 3:4 em pixel art, frontal e gerado por código, com ~45 campos
  (rosto detalhado, cabelo, barba, brincos e piercings, óculos, cicatrizes, roupa). O
  próximo passo é levar essa aparência para o sprite do jogo.
- **2026-12-02** — Deploy em dois jobs (build → deploy), depois de três falhas seguidas do
  deploy no mesmo job por o artefato ainda não estar visível.
- **2026-12-05** — Options no menu principal, com Controls: Keyboard & Mouse ou Touch
  (pedido do usuário). A escolha fica salva no navegador; o Touch ganhou botões + / − de
  zoom (celular não tem rodinha).
- **2026-12-05** — Analógico esquerdo fixo no esquema Touch (pedido do usuário), mantendo
  o tocar para andar no resto da tela.
- **2026-12-05** — Sprite novo do protagonista (pedido do usuário): modelo de caixas
  girado em 8 direções, proporções estilizadas (cabeça grande) e animações de andar e
  correr, com a aparência da criação de personagem; prévia do sprite na própria criação.
- **2026-12-05** — Reforma visual profunda (pedido do usuário: casa, boneco e retrato):
  arte do mundo em 2x (`ART = 2`), rasterizador com luz, sombras e formas arredondadas,
  paredes finas com acabamentos por cômodo, piso com textura e sombras suaves, móveis
  remodelados com objetos de decoração, boneco articulado com rosto e cabelo em volume, e
  retrato em busto 3D de 144×192.
