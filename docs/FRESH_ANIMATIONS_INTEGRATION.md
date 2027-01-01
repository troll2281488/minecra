# Fresh Animations integration status

## Active CEM runtime

Fresh Animations v1.11 (`freshanimations_v1.11_26.1.zip`) animation programs are
bundled in `assets/fresh-animations/bundle.json` (161 mob and baby/variant rigs,
72 `.jpm` programs) and executed directly on the game's existing vanilla and
fallback mob models without replacing their 3D geometry or textures.

- `src/render/cem_expression.js` — safe compiler/evaluator (no `eval`/`Function`)
  supporting the full Fresh Animations expression set (`if` variadic lazy
  conditionals, `in`, `exp`, `between`, `equals`, `clamp`, `torad`, `todeg`,
  `random`, trigonometric/math functions, and persistent `var.*`/`varb.*`).
- `src/render/cem_runtime.js` — per-entity CEM animation runtime with lazy
  compilation, neutral rest-pose delta calibration, baby variant switching, and
  automatic bone mapping onto both loaded vanilla models and fallback cuboid rigs.
- `src/entity/mobs.js` — supplies per-mob `limbSpeed`, `headYaw`, `headPitch`,
  `inWater`, `inLava`, `onGround`, `sprinting`, `aggressive`, and `animAge`.
- `src/render/renderer.js` & `src/main.js` — loads the Fresh Animations bundle
  non-blockingly at boot, blends CEM poses smoothly into every mob (including
  synchronized sheep wool), and uses enhanced procedural animations in
  `src/render/own_animation.js` for the 4 species absent from Fresh Animations
  (`ender_dragon`, `rabbit`, `warden`, `wither`).
