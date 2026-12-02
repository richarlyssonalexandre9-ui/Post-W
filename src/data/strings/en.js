// All player-facing text (American English). Use t('key') from src/core/i18n.js.
//
// Objects: 'object.<key>.name' and 'object.<key>.examine', where <key> is the object type
// (or the `examine` field of a map object). An object with an examine text is interactive.
// Keep the texts mundane and neutral: no names, no pronouns for the protagonist, nothing
// that hints at a story (the story is not defined yet).

export default {
  'title.name': 'POST-W',
  'title.chapter': 'PROLOGUE',
  'title.build': 'build {build}',
  'title.rotate': 'Turn your phone sideways for a bigger view',

  // Main menu
  'menu.new_game': 'New Game',
  'menu.controls': 'Controls',
  'menu.back': 'Back',
  'menu.hint.keys': 'W/S or arrows: choose   Enter: select',
  'menu.hint.touch': 'Tap an option',
  'controls.title': 'CONTROLS',
  'controls.move': 'Move',
  'controls.move.keys': 'WASD / arrows, or click the floor',
  'controls.run': 'Run',
  'controls.run.keys': 'Hold Shift',
  'controls.examine': 'Examine',
  'controls.examine.keys': 'E near an object, or click it',
  'controls.close': 'Close text',
  'controls.close.keys': 'E / Space / Enter / click (Esc)',
  'controls.stairs': 'Stairs',
  'controls.stairs.keys': 'Walk into them, or click them',
  'controls.zoom': 'Zoom',
  'controls.zoom.keys': 'Mouse wheel',
  'controls.phone': 'On a phone',
  'controls.phone.keys': 'Tap to walk, examine and use the stairs',

  // In game
  'hint.controls.mouse': 'WASD: move   Shift: run   Click: walk   E: examine   Wheel: zoom',
  'hint.controls.touch': 'Tap: walk / examine',
  'hint.examine': '[E] {name}',

  // Bedroom
  'object.bed.name': 'Bed',
  'object.bed.examine': 'An unmade bed. The blanket is pushed to one side.',
  'object.nightstand.name': 'Nightstand',
  'object.nightstand.examine': 'A small lamp and a drawer that always sticks a little.',
  'object.wardrobe.name': 'Wardrobe',
  'object.wardrobe.examine': 'Shirts on hangers, a stack of folded sweaters and a few empty hangers.',
  'object.desk.name': 'Desk',
  'object.desk.examine': 'The computer hums quietly. A mug of coffee sits nearby, long gone cold.',
  'object.desk_chair.name': 'Desk chair',
  'object.desk_chair.examine': 'An office chair. One of the wheels squeaks.',
  'object.plant.name': 'Plant',
  'object.plant.examine': 'A potted plant. The soil is still damp.',

  // Bathrooms
  'object.shower.name': 'Shower',
  'object.shower.examine': 'Drops of water still cling to the glass.',
  'object.sink.name': 'Sink',
  'object.sink.examine': 'A sink and a mirror with a few toothpaste spots.',
  'object.toilet.name': 'Toilet',
  'object.toilet.examine': 'Clean enough.',
  'object.laundry_basket.name': 'Laundry basket',
  'object.laundry_basket.examine': 'A basket of laundry, about half full.',

  // Upstairs hallway and storage room
  'object.console_table.name': 'Console table',
  'object.console_table.examine': 'A narrow table with a book and a small vase of dried flowers.',
  'object.boxes_tall.name': 'Boxes',
  'object.boxes_tall.examine': 'Cardboard boxes, taped shut. Old things, probably.',
  'object.box.name': 'Box',
  'object.box.examine': 'A cardboard box full of tangled cables.',
  'object.shelf.name': 'Shelf',
  'object.shelf.examine': 'Old books, a metal toolbox and two cans of paint.',
  'object.armchair.name': 'Armchair',
  'object.armchair.examine': 'An old armchair. The fabric is worn thin on the arms.',

  // Living room
  'object.sofa.name': 'Sofa',
  'object.sofa.examine': 'A comfortable sofa. One cushion sags more than the others.',
  'object.tv_stand.name': 'TV',
  'object.tv_stand.examine': 'The TV is off.',
  'object.coffee_table.name': 'Coffee table',
  'object.coffee_table.examine': 'A paperback and an empty mug.',
  'object.floor_lamp.name': 'Floor lamp',
  'object.floor_lamp.examine': 'A tall floor lamp. It is switched off.',
  'object.bookshelf.name': 'Bookshelf',
  'object.bookshelf.examine': 'Mostly paperbacks, and a few board games on the bottom shelf.',

  // Kitchen
  'object.fridge.name': 'Fridge',
  'object.fridge.examine': 'Milk, eggs, some leftovers. The usual.',
  'object.counter.name': 'Counter',
  'object.counter.examine': 'A cutting board and an electric kettle.',
  'object.stove.name': 'Stove',
  'object.stove.examine': 'A pot sits on the stove. The burners are off.',
  'object.kitchen_sink.name': 'Kitchen sink',
  'object.kitchen_sink.examine': 'A few dishes are waiting to be washed.',
  'object.kitchen_table.name': 'Kitchen table',
  'object.kitchen_table.examine': 'A bowl of fruit in the middle of the table.',
  'object.chair.name': 'Chair',
  'object.chair.examine': 'A plain wooden chair.',

  // Entrance hall
  'object.coat_rack.name': 'Coat rack',
  'object.coat_rack.examine': 'A green coat hangs on the rack.',
  'object.bench.name': 'Bench',
  'object.bench.examine': 'A low bench by the door, with a pair of shoes underneath.',
};
