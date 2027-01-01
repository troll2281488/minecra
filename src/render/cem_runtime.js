/**
 * Fresh Animations CEM runtime adapter.
 *
 * Executes OptiFine CEM .jem/.jpm animation programs from assets/fresh-animations/bundle.json
 * on top of the game's existing vanilla and fallback mob models without replacing
 * their geometry or textures.
 */
import { compileCemExpression } from './cem_expression.js';

const BUNDLE_URL = new URL('../../assets/fresh-animations/bundle.json', import.meta.url);
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

const MOB_ALIASES = Object.freeze({
  pufferfish: 'puffer_fish_big',
  tropical_fish: 'tropical_fish_a',
});

// Maps Fresh Animations submodel/part names to canonical vanilla bone names.
const CANONICAL_PART_MAP = Object.freeze({
  head2: 'head', headwear: 'head', headwear2: 'head', face: 'head',
  body2: 'body', body_scale: 'body', body_y: 'body', body_rotation: 'body',
  rotation: 'body', torso: 'body', coat: 'body', waist: 'body',
  neck2: 'neck', neck3: 'neck',
  tail2: 'tail', tail3: 'tail', tail4: 'tail', tail_fin2: 'tail', tail_rotation: 'tail',
  tail1_1: 'tail0', tail1_2: 'tail1', tail1_3: 'tail2',
  left_arm2: 'left_arm', right_arm2: 'right_arm',
  left_hand: 'left_arm', right_hand: 'right_arm',
  arms_rotation: 'arms',
  left_leg2: 'left_leg', right_leg2: 'right_leg',
  left_foot: 'left_leg', right_foot: 'right_leg',
  left_wing2: 'left_wing', right_wing2: 'right_wing',
  left_wing3: 'left_wing', right_wing3: 'right_wing',
  outer_left_wing2: 'outer_left_wing', outer_right_wing2: 'outer_right_wing',
  left_pivot: 'left_wing', right_pivot: 'right_wing',
  left_fin2: 'left_fin', right_fin2: 'right_fin', fin_back2: 'fin_back',
  left_ear2: 'left_ear', right_ear2: 'right_ear',
  left_horn2: 'left_horn', right_horn2: 'right_horn',
  left_antenna2: 'left_antenna', right_antenna2: 'right_antenna',
  stinger2: 'stinger', snout2: 'snout', nose2: 'nose', feet2: 'feet',
  leg1_foot: 'leg1', leg2_foot: 'leg2', leg3_foot: 'leg3', leg4_foot: 'leg4',
  leg1_2: 'leg1', leg2_2: 'leg2', leg3_2: 'leg3', leg4_2: 'leg4',
  leg5_2: 'leg5', leg6_2: 'leg6', leg7_2: 'leg7', leg8_2: 'leg8',
  top_fern: 'top_gills', left_fern: 'left_gills', left_fern2: 'left_gills',
  right_fern: 'right_gills', right_fern2: 'right_gills',
});

// Cross-mapping between OptiFine leg/limb naming and Minecraft 1.17.1+ JSON rig names.
const MODEL_BONE_CANDIDATES = Object.freeze({
  head: ['head', 'neck'],
  body: ['body', 'torso', 'upper_body', 'shell'],
  neck: ['neck', 'head'],
  arms: ['arms', 'left_arm', 'right_arm'],
  left_arm: ['left_arm', 'arm_left', 'arms'],
  right_arm: ['right_arm', 'arm_right', 'arms'],
  left_leg: ['left_leg', 'leg_left', 'left_hind_leg', 'back_left_leg'],
  right_leg: ['right_leg', 'leg_right', 'right_hind_leg', 'back_right_leg'],
  leg1: ['right_hind_leg', 'back_right_leg', 'right_back_leg', 'leg1', 'leg0', 'right_leg'],
  leg2: ['left_hind_leg', 'back_left_leg', 'left_back_leg', 'leg2', 'leg1', 'left_leg'],
  leg3: ['right_front_leg', 'front_right_leg', 'leg3', 'leg2'],
  leg4: ['left_front_leg', 'front_left_leg', 'leg4', 'leg3'],
  leg5: ['right_middle_front_leg', 'leg5', 'leg4'],
  leg6: ['left_middle_front_leg', 'leg6', 'leg5'],
  leg7: ['right_front_leg', 'leg7', 'leg6'],
  leg8: ['left_front_leg', 'leg8', 'leg7'],
  front_right_leg: ['right_front_leg', 'front_right_leg', 'right_arm', 'leg3'],
  front_left_leg: ['left_front_leg', 'front_left_leg', 'left_arm', 'leg4'],
  back_right_leg: ['right_hind_leg', 'back_right_leg', 'right_leg', 'leg1'],
  back_left_leg: ['left_hind_leg', 'back_left_leg', 'left_leg', 'leg2'],
  middle_right_leg: ['middle_legs', 'middle_right_leg'],
  middle_left_leg: ['middle_legs', 'middle_left_leg'],
  left_wing: ['left_wing', 'wing_left', 'left_wing_base'],
  right_wing: ['right_wing', 'wing_right', 'right_wing_base'],
  outer_left_wing: ['left_wing_tip', 'outer_left_wing'],
  outer_right_wing: ['right_wing_tip', 'outer_right_wing'],
  tail: ['tail', 'tail_fin', 'tail0'],
  left_fin: ['left_fin', 'left_pectoral_fin'],
  right_fin: ['right_fin', 'right_pectoral_fin'],
  fin_back: ['top_fin', 'back_fin', 'dorsal_fin'],
  left_ear: ['left_ear', 'ear_left'],
  right_ear: ['right_ear', 'ear_right'],
  left_antenna: ['left_antenna', 'antenna_left'],
  right_antenna: ['right_antenna', 'antenna_right'],
  nose: ['nose'],
  snout: ['snout', 'mouth', 'head'],
  stinger: ['stinger'],
  top_gills: ['top_gills'],
  left_gills: ['left_gills'],
  right_gills: ['right_gills'],
  feet: ['feet'],
});

// Purely decorative Fresh Animations eye/equipment submodels that do not exist
// as separate bones on vanilla/fallback geometry.
const IGNORED_SUBMODEL_RE = /(?:^|_)(?:eye|eyes|pupil|pupil2|eyelid|eye_white|eye_glow|brow|socket|jaw|mouth|teeth|tongue|saddle|rein|rein2|rein3|headpiece|chest2|mushroom\d*|croak|item|created_by)(?:$|_)/i;

function normalizeBoneKey(name) {
  return String(name ?? '')
    .replace(/([a-z0-9])([A-Z])/g, '$1_$2')
    .replace(/[^a-zA-Z0-9]+/g, '_')
    .replace(/^_|_$/g, '')
    .toLowerCase();
}

function getModelBoneMap(model) {
  if (!model?.layers?.main?.root) return null;
  if (model._cemBoneLookup) return model._cemBoneLookup;
  const map = new Map();
  const visit = (bone, name = 'root') => {
    if (!bone || typeof bone !== 'object') return;
    map.set(normalizeBoneKey(name), name);
    for (const [childName, child] of Object.entries(bone.children ?? {})) {
      visit(child, childName);
    }
  };
  visit(model.layers.main.root, 'root');
  model._cemBoneLookup = map;
  return map;
}

function makeBaseContext(compiled, env, vars) {
  const ctx = Object.assign(Object.create(null), vars, env);
  for (const part of compiled.parts) {
    const bp = compiled.basePose[part];
    ctx[`${part}.tx`] = bp?.tx ?? 0;
    ctx[`${part}.ty`] = bp?.ty ?? 0;
    ctx[`${part}.tz`] = bp?.tz ?? 0;
    ctx[`${part}.rx`] = bp?.rx ?? 0;
    ctx[`${part}.ry`] = bp?.ry ?? 0;
    ctx[`${part}.rz`] = bp?.rz ?? 0;
    ctx[`${part}.sx`] = 1;
    ctx[`${part}.sy`] = 1;
    ctx[`${part}.sz`] = 1;
    ctx[`${part}.visible`] = 1;
  }
  return ctx;
}

function runProgramSteps(compiled, ctx, vars) {
  for (let i = 0; i < compiled.steps.length; i++) {
    const step = compiled.steps[i];
    const value = step.fn(ctx);
    ctx[step.target] = value;
    if (step.isVar) vars[step.target] = value;
  }
}

function calibrateRestPose(compiled, isBaby) {
  const vars = Object.create(null);
  const neutral = {
    id: 0, age: 0, time: 0, frame_time: 1 / 60, frame_counter: 1,
    limb_swing: 0, limb_speed: 0, head_yaw: 0, head_pitch: 0,
    rot_y: 0, pos_x: 0, pos_y: 64, pos_z: 0,
    player_pos_x: 0, player_pos_y: 64, player_pos_z: 10,
    hurt_time: 0, death_time: 0, swing_progress: 0,
    health: 20, max_health: 20, rule_index: 0,
    is_alive: 1, is_on_ground: 1, is_hurt: 0, is_child: isBaby ? 1 : 0,
    is_in_water: 0, is_in_lava: 0, is_riding: 0, is_ridden: 0,
    is_sitting: 0, is_tamed: 0, is_aggressive: 0, is_sprinting: 0,
    is_sneaking: 0, is_burning: 0, is_on_shoulder: 0,
  };
  let ctx = null;
  for (let frame = 1; frame <= 3; frame++) {
    neutral.frame_counter = frame;
    ctx = makeBaseContext(compiled, neutral, vars);
    runProgramSteps(compiled, ctx, vars);
  }
  const rest = Object.create(null);
  for (const part of compiled.parts) {
    rest[part] = {
      rx: ctx[`${part}.rx`] ?? 0,
      ry: ctx[`${part}.ry`] ?? 0,
      rz: ctx[`${part}.rz`] ?? 0,
      tx: ctx[`${part}.tx`] ?? 0,
      ty: ctx[`${part}.ty`] ?? 0,
      tz: ctx[`${part}.tz`] ?? 0,
      sx: ctx[`${part}.sx`] || 1,
      sy: ctx[`${part}.sy`] || 1,
      sz: ctx[`${part}.sz`] || 1,
    };
  }
  return rest;
}

function compileMobProgram(key, def, sharedJpms) {
  const blocks = [...(def.inline ?? [])];
  for (const jpmName of def.jpms ?? []) {
    const jpmBlocks = sharedJpms?.[jpmName];
    if (Array.isArray(jpmBlocks)) blocks.push(...jpmBlocks);
  }
  const steps = [];
  const partSet = new Set(def.parts ?? []);
  const animatedParts = new Set();

  for (const block of blocks) {
    if (!block || typeof block !== 'object') continue;
    for (const [target, expr] of Object.entries(block)) {
      try {
        const fn = compileCemExpression(expr);
        const isVar = target.startsWith('var.') || target.startsWith('varb.');
        const isRender = target.startsWith('render.');
        const dot = target.lastIndexOf('.');
        const part = !isVar && !isRender && dot > 0 ? target.slice(0, dot) : null;
        if (part) {
          partSet.add(part);
          animatedParts.add(part);
        }
        steps.push({ target, fn, isVar });
      } catch {
        // Ignore an individual invalid expression rather than breaking the mob.
      }
    }
  }

  const compiled = {
    key,
    parts: [...partSet],
    animatedParts: [...animatedParts],
    basePose: def.basePose ?? {},
    steps,
    restPose: null,
  };
  compiled.restPose = calibrateRestPose(compiled, key.endsWith('_baby'));
  return compiled;
}

function resolveModelBone(cemPart, modelBones) {
  const norm = normalizeBoneKey(cemPart);
  const canonical = CANONICAL_PART_MAP[norm] ?? norm;
  if (!modelBones) return canonical;
  if (modelBones.has(norm)) return modelBones.get(norm);
  if (modelBones.has(canonical)) return modelBones.get(canonical);

  // Dynamic numbered rods / tentacles / spines (blaze, ghast, squid, guardian).
  const numMatch = norm.match(/^(rod|stick|tentacle|spine)_?(\d+)$/);
  if (numMatch) {
    const [, kind, numStr] = numMatch;
    const n = Number(numStr);
    const alts = [
      `${kind}${n}`, `${kind}_${n}`,
      `${kind}${n - 1}`, `${kind}_${n - 1}`,
      kind === 'rod' ? `upper_body_parts${n - 1}` : null,
      kind === 'spine' ? `spike${n - 1}` : null,
    ].filter(Boolean);
    for (const alt of alts) {
      if (modelBones.has(alt)) return modelBones.get(alt);
    }
  }

  for (const candidate of MODEL_BONE_CANDIDATES[canonical] ?? []) {
    if (modelBones.has(candidate)) return modelBones.get(candidate);
  }
  return null;
}

export class FreshAnimationsRuntime {
  constructor(bundle = null) {
    this.bundle = bundle;
    this.compiled = new Map();
    this.loaded = !!(bundle?.mobs && Object.keys(bundle.mobs).length);
  }

  static fromBundle(bundle) {
    return new FreshAnimationsRuntime(bundle);
  }

  get mobCount() {
    return this.bundle?.mobs ? Object.keys(this.bundle.mobs).length : 0;
  }

  _resolveKey(mobType, baby = false) {
    const base = MOB_ALIASES[mobType] ?? mobType;
    if (!this.bundle?.mobs) return null;
    if (baby && this.bundle.mobs[`${base}_baby`]) return `${base}_baby`;
    if (this.bundle.mobs[base]) return base;
    return null;
  }

  has(mobType, baby = false) {
    return this._resolveKey(mobType, baby) !== null;
  }

  _getCompiled(key) {
    if (this.compiled.has(key)) return this.compiled.get(key);
    const def = this.bundle?.mobs?.[key];
    if (!def) return null;
    const program = compileMobProgram(key, def, this.bundle.jpms);
    this.compiled.set(key, program);
    return program;
  }

  /**
   * Step a mob's Fresh Animations program and return bone deltas keyed by
   * the target model's actual bone names (or canonical names for fallback rigs).
   */
  evaluate(entity, mobType, state = {}, model = null) {
    const key = this._resolveKey(mobType, !!state.baby);
    if (!key) return null;
    const compiled = this._getCompiled(key);
    if (!compiled || !compiled.steps.length) return null;

    if (!entity._cemRuntime || entity._cemRuntime.key !== key) {
      entity._cemRuntime = {
        key,
        vars: Object.create(null),
        frameCounter: 0,
        lastNow: null,
        ageTicks: (Number(entity.id) || 0) * 13.7,
      };
    }
    const store = entity._cemRuntime;
    const now = Number.isFinite(state.now) ? state.now : (globalThis.performance?.now?.() ?? Date.now());
    const dt = Number.isFinite(state.dt)
      ? clamp(state.dt, 1 / 240, 0.05)
      : store.lastNow === null
        ? 1 / 60
        : clamp((now - store.lastNow) / 1000, 1 / 240, 0.05);
    store.lastNow = now;
    store.frameCounter += 1;
    store.ageTicks += dt * 20;

    const env = {
      id: Number(entity.id) || 1,
      age: Number.isFinite(state.age) ? state.age : store.ageTicks,
      time: Number.isFinite(state.worldTime) ? state.worldTime : store.ageTicks,
      frame_time: dt,
      frame_counter: store.frameCounter,
      limb_swing: Number.isFinite(state.limbSwing) ? state.limbSwing : 0,
      limb_speed: clamp(Number(state.limbSpeed) || 0, 0, 1.25),
      head_yaw: clamp(Number(state.headYaw) || 0, -90, 90),
      head_pitch: clamp(Number(state.headPitch) || 0, -90, 90),
      rot_y: Number.isFinite(state.rotY) ? state.rotY : (Number(entity.yaw) || 0),
      pos_x: Number(entity.x) || 0,
      pos_y: Number(entity.y) || 0,
      pos_z: Number(entity.z) || 0,
      player_pos_x: Number(state.playerX) || 0,
      player_pos_y: Number(state.playerY) || 0,
      player_pos_z: Number(state.playerZ) || 0,
      hurt_time: clamp(Number(state.hurtTime) || 0, 0, 10),
      death_time: clamp(Number(state.deathTime) || 0, 0, 20),
      swing_progress: clamp(Number(state.swingProgress) || 0, 0, 1),
      health: Number.isFinite(entity.health) ? entity.health : 20,
      max_health: Number.isFinite(entity.maxHealth) ? entity.maxHealth : 20,
      rule_index: Number(state.ruleIndex) || 0,
      is_alive: entity.dying || (entity.health ?? 1) <= 0 ? 0 : 1,
      is_hurt: (state.hurtTime ?? 0) > 0 ? 1 : 0,
      is_child: state.baby ? 1 : 0,
      is_on_ground: state.onGround === false ? 0 : 1,
      is_in_water: state.inWater ? 1 : 0,
      is_in_lava: state.inLava ? 1 : 0,
      is_riding: state.riding ? 1 : 0,
      is_ridden: state.ridden ? 1 : 0,
      is_sitting: state.sitting ? 1 : 0,
      is_tamed: state.tamed ? 1 : 0,
      is_aggressive: state.angry || state.aggressive ? 1 : 0,
      is_sprinting: state.sprinting ? 1 : 0,
      is_sneaking: state.sneaking ? 1 : 0,
      is_burning: (entity.fireTicks ?? 0) > 0 ? 1 : 0,
      is_on_shoulder: 0,
    };

    const ctx = makeBaseContext(compiled, env, store.vars);
    runProgramSteps(compiled, ctx, store.vars);

    const modelBones = getModelBoneMap(model);
    const out = {};

    for (const part of compiled.animatedParts) {
      if (part === 'root' || IGNORED_SUBMODEL_RE.test(part)) continue;
      const targetName = resolveModelBone(part, modelBones);
      if (!targetName) continue;

      const rest = compiled.restPose[part];
      if (!rest) continue;

      const rx = clamp((ctx[`${part}.rx`] ?? 0) - rest.rx, -Math.PI, Math.PI);
      const ry = clamp((ctx[`${part}.ry`] ?? 0) - rest.ry, -Math.PI, Math.PI);
      const rz = clamp((ctx[`${part}.rz`] ?? 0) - rest.rz, -Math.PI, Math.PI);
      const tx = clamp((ctx[`${part}.tx`] ?? 0) - rest.tx, -10, 10);
      const ty = clamp((ctx[`${part}.ty`] ?? 0) - rest.ty, -10, 10);
      const tz = clamp((ctx[`${part}.tz`] ?? 0) - rest.tz, -10, 10);
      const sx = clamp((ctx[`${part}.sx`] || 1) / (rest.sx || 1), 0.5, 1.8);
      const sy = clamp((ctx[`${part}.sy`] || 1) / (rest.sy || 1), 0.5, 1.8);
      const sz = clamp((ctx[`${part}.sz`] || 1) / (rest.sz || 1), 0.5, 1.8);

      // Ignore tiny numerical noise if no channel actually changed.
      const active =
        Math.abs(rx) > 1e-4 || Math.abs(ry) > 1e-4 || Math.abs(rz) > 1e-4 ||
        Math.abs(tx) > 1e-4 || Math.abs(ty) > 1e-4 || Math.abs(tz) > 1e-4 ||
        Math.abs(sx - 1) > 1e-4 || Math.abs(sy - 1) > 1e-4 || Math.abs(sz - 1) > 1e-4;
      if (!active && out[targetName]) continue;

      const prev = out[targetName];
      if (!prev) {
        out[targetName] = {
          rotation: [rx, ry, rz],
          position: [tx, ty, tz],
          scale: [sx, sy, sz],
        };
      } else {
        prev.rotation[0] = clamp(prev.rotation[0] + rx, -Math.PI, Math.PI);
        prev.rotation[1] = clamp(prev.rotation[1] + ry, -Math.PI, Math.PI);
        prev.rotation[2] = clamp(prev.rotation[2] + rz, -Math.PI, Math.PI);
        prev.position[0] = clamp(prev.position[0] + tx, -10, 10);
        prev.position[1] = clamp(prev.position[1] + ty, -10, 10);
        prev.position[2] = clamp(prev.position[2] + tz, -10, 10);
        prev.scale[0] = clamp(prev.scale[0] * sx, 0.5, 1.8);
        prev.scale[1] = clamp(prev.scale[1] * sy, 0.5, 1.8);
        prev.scale[2] = clamp(prev.scale[2] * sz, 0.5, 1.8);
      }
    }

    return Object.keys(out).length ? out : null;
  }
}

export async function loadFreshAnimationsPack() {
  try {
    const response = await fetch(BUNDLE_URL, { signal: AbortSignal.timeout(10000) });
    if (!response.ok) {
      console.warn(`[fresh-animations] Bundle unavailable (${response.status}); using fallback animations.`);
      return new FreshAnimationsRuntime(null);
    }
    const bundle = await response.json();
    const runtime = new FreshAnimationsRuntime(bundle);
    console.info(`[fresh-animations] Ready (${runtime.mobCount} mob animation rigs loaded).`);
    return runtime;
  } catch (error) {
    console.warn('[fresh-animations] Failed to load bundle; using fallback animations.', error);
    return new FreshAnimationsRuntime(null);
  }
}
