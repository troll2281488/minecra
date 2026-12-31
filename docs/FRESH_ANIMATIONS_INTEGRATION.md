# Fresh Animations integration

## Imported assets

The CEM geometry for zombie, skeleton, creeper, spider and enderman is converted to the native hierarchical model JSON format in `assets/vanilla-models/fresh-animations/`. Original `.jem` and `.jpm` sources are retained under `assets/fresh-animations-source/cem/` for traceability. The game loads the converted geometry and native animation clips through its existing entity-model pack loader; OptiFine is not required.

## Animation runtime

Native runtime clips are provided for idle and locomotion on all five mobs, plus attack and hurt reactions. Creeper additionally has a fuse pose; Enderman has an angry pose. Locomotion is phase-locked to the mob's actual movement phase. One-shot actions use the game's action progress, and the existing sampler blends channels back toward neutral when a clip does not animate a bone.

## Compatibility boundary

Fresh Animations `.jpm` files contain OptiFine expression-language programs with persistent variables, entity predicates and expression functions. Those programs are preserved as source references but are **not directly executed** by this browser renderer. The native clips are hand-authored equivalents for the supported gameplay states, not a byte-for-byte or frame-for-frame reproduction of every Fresh Animations behavior. More detailed per-entity expressions, equipment variants, secondary motion and exact state predicates remain future work.

This keeps the project independent of OptiFine and avoids executing an unsupported expression language. Existing model loading and procedural fallback remain available if optional assets fail to load.
