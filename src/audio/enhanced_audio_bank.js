/**
 * Strict, manifest-driven sound bank for Enhanced Audio Release 7.
 *
 * Every sound event and block material resolves ONLY to its exact, verified
 * category in assets/enhanced-audio/manifest.json. Footsteps never fall back to
 * mob/combat/water clips, and mobs without clips in this pack return false so
 * GameSounds can fall back cleanly to the species-specific bank.
 */
const ROOT = new URL('../../assets/enhanced-audio/', import.meta.url);
const clamp = (value, min, max) => Math.max(min, Math.min(max, value));

const MOB_SPECIES_ALIASES = Object.freeze({
  mooshroom: 'cow',
  stray: 'skeleton',
  cod: 'fish',
  salmon: 'fish',
  pufferfish: 'fish',
  tropical_fish: 'fish',
});

// Exact set of per-species buckets present in Enhanced Audio r7.
const ENHANCED_MOB_BUCKETS = Object.freeze({
  'chicken.ambient': 'entity.chicken.ambient',
  'chicken.hurt': 'entity.chicken.hurt',
  'chicken.step': 'entity.chicken.step',
  'chicken.egg': 'entity.chicken.egg',
  'cow.ambient': 'entity.cow.ambient',
  'cow.hurt': 'entity.cow.hurt',
  'cow.step': 'entity.cow.step',
  'pig.ambient': 'entity.pig.ambient',
  'pig.death': 'entity.pig.death',
  'pig.step': 'entity.pig.step',
  'sheep.ambient': 'entity.sheep.ambient',
  'sheep.step': 'entity.sheep.step',
  'wolf.ambient': 'entity.wolf.ambient',
  'wolf.growl': 'entity.wolf.growl',
  'wolf.hurt': 'entity.wolf.hurt',
  'wolf.death': 'entity.wolf.death',
  'wolf.pant': 'entity.wolf.pant',
  'wolf.whine': 'entity.wolf.whine',
  'wolf.step': 'entity.wolf.step',
  'wolf.shake': 'entity.wolf.shake',
  'skeleton.shoot': 'entity.skeleton.shoot',
  'iron_golem.step': 'entity.iron_golem.step',
  'creeper.hurt': 'entity.creeper.hurt',
  'creeper.primed': 'entity.creeper.primed',
  'fish.hurt': 'entity.fish.hurt',
  'fish.swim': 'entity.fish.swim',
});

/**
 * Normalize a block ID (e.g. "mc:deepslate_iron_ore") or soundGroup ("wood")
 * into an exact Enhanced Audio material key.
 */
export function normalizeBlockMaterial(material = 'stone') {
  const raw = String(material || 'stone').toLowerCase().replace(/^(?:mc|minecraft):/, '');
  if (!raw || raw === 'none') return 'stone';
  if (/cobweb/.test(raw)) return 'cobweb';
  if (/deepslate|blackstone|basalt|obsidian|tuff/.test(raw)) return 'deepslate';
  if (/ladder/.test(raw)) return 'ladder';
  if (/vine/.test(raw)) return 'vine';
  if (/sweet_berry/.test(raw)) return 'sweet_berry_bush';
  if (/wheat|carrot|potato|beetroot|crop|stem|sapling|sugar_cane|flower|poppy|dandelion|rose|tulip|orchid|daisy/.test(raw)) return 'crop';
  if (/rooted_dirt|mud/.test(raw)) return 'rooted_dirt';
  if (/cherry/.test(raw)) return 'cherry_wood';
  if (/anvil|iron|metal|gold_block|diamond_block|emerald_block|netherite|copper|chain|rail|hopper|cauldron|bell/.test(raw)) return 'metal';
  if (/glass|ice|beacon|lantern|sea_lantern|glowstone/.test(raw)) return 'glass';
  if (/snow|powder_snow/.test(raw)) return 'snow';
  if (/gravel|clay/.test(raw)) return 'gravel';
  if (/sand(?!stone)/.test(raw)) return 'sand';
  if (/wool|cloth|carpet|bed|hay|sponge/.test(raw)) return 'cloth';
  if (/grass|dirt|podzol|mycelium|farmland|leaves|moss|azalea|fern|slime|honey/.test(raw)) return 'grass';
  if (/wood|plank|log|fence|door|trapdoor|chest|barrel|crafting|bookshelf|sign|note_block|jukebox|composter|beehive|bee_nest|campfire|lectern|loom|scaffolding|bamboo/.test(raw)) return 'wood';
  return 'stone';
}

/**
 * Resolve an event ID + optional block/entity material to a strict, ordered list
 * of bucket keys in assets/enhanced-audio/manifest.json.
 * Never mixes categories (e.g. footsteps can never resolve to mob or water clips).
 */
export function resolveEnhancedBuckets(eventId, material = 'stone') {
  const id = String(eventId || '').toLowerCase();
  if (!id) return [];

  // 1. Block footsteps — strictly block.step:* only.
  if (id === 'block.step') {
    const mat = normalizeBlockMaterial(material);
    if (mat === 'crop') return ['block.step:grass'];
    if (mat === 'sweet_berry_bush') return ['block.step:grass'];
    if (mat === 'cherry_wood') return ['block.step:cherry_wood', 'block.step:wood'];
    return [`block.step:${mat}`, 'block.step:stone'];
  }

  // 2. Block break — strictly block.break:* -> block.dig:*.
  if (id === 'block.break') {
    const mat = normalizeBlockMaterial(material);
    if (mat === 'cloth') return ['block.dig:cloth'];
    if (mat === 'ladder') return ['block.break:wood', 'block.dig:wood'];
    if (mat === 'cherry_wood') return ['block.break:cherry_wood', 'block.break:wood'];
    return [`block.break:${mat}`, `block.dig:${mat}`, 'block.break:stone'];
  }

  // 3. Block place — strictly block.place:* -> block.dig:*.
  if (id === 'block.place') {
    const raw = String(material || '').toLowerCase();
    if (raw === 'water') return ['fluid.water.splash', 'fluid.water'];
    if (raw === 'lava') return ['fluid.lava'];
    if (raw === 'food') return ['block.dig:grass'];
    if (/anvil/.test(raw)) return ['block.anvil.place'];
    const mat = normalizeBlockMaterial(material);
    if (mat === 'deepslate') return ['block.place:deepslate', 'block.dig:stone'];
    if (mat === 'metal') return ['block.place:metal', 'block.dig:stone'];
    if (mat === 'crop') return ['block.place:crop', 'block.dig:grass'];
    if (mat === 'cherry_wood' || mat === 'ladder') return ['block.dig:wood'];
    if (mat === 'cobweb') return ['block.dig:cloth'];
    if (mat === 'rooted_dirt' || mat === 'sweet_berry_bush' || mat === 'vine') return ['block.dig:grass'];
    return [`block.dig:${mat}`, 'block.dig:stone'];
  }

  // 4. Block mining hit — strictly block.hit:* -> block.dig:*.
  if (id === 'block.hit') {
    const mat = normalizeBlockMaterial(material);
    if (mat === 'metal') return ['block.hit:stone'];
    if (mat === 'cloth' || mat === 'cobweb') return ['block.dig:cloth'];
    if (mat === 'gravel') return ['block.dig:gravel'];
    if (mat === 'crop' || mat === 'sweet_berry_bush' || mat === 'vine') return ['block.hit:grass'];
    if (mat === 'cherry_wood' || mat === 'ladder') return ['block.hit:wood'];
    return [`block.hit:${mat}`, `block.dig:${mat}`, 'block.hit:stone'];
  }

  // 5. Fall landing on specific block material.
  if (id === 'block.fall' || id === 'entity.player.big_fall') {
    const mat = normalizeBlockMaterial(material);
    const fallMat = ['glass', 'grass', 'gravel', 'sand', 'snow', 'stone', 'wood'].includes(mat) ? mat : 'stone';
    return [`block.fall:${fallMat}`, 'entity.player.big_fall'];
  }

  // 6. Direct event mappings (functional blocks, combat, items, fluids, weather, UI).
  const DIRECT = {
    'block.door.open': ['block.door.open'],
    'block.door.close': ['block.door.close'],
    'block.door.toggle': ['block.door.toggle', 'block.door.open'],
    'block.chest.open': ['block.chest.open'],
    'block.chest.close': ['block.chest.close'],
    'block.barrel.open': ['block.barrel.open', 'block.chest.open'],
    'block.barrel.close': ['block.barrel.close', 'block.chest.close'],
    'block.ender_chest.open': ['block.ender_chest.open', 'block.chest.open'],
    'block.ender_chest.close': ['block.ender_chest.close', 'block.chest.close'],
    'block.furnace.start': ['block.furnace.start'],
    'block.blastfurnace.crackle': ['block.blastfurnace.crackle', 'block.furnace.start'],
    'block.smoker.crackle': ['block.smoker.crackle', 'block.furnace.start'],
    'block.campfire.crackle': ['block.campfire.crackle'],
    'block.brewing_stand.brew': ['block.brewing_stand.brew'],
    'block.composter.empty': ['block.composter.empty'],
    'block.composter.fill': ['block.composter.fill'],
    'block.composter.fill_success': ['block.composter.fill_success'],
    'block.composter.ready': ['block.composter.ready'],
    'block.pumpkin.carve': ['block.pumpkin.carve'],
    'block.piston.in': ['block.piston.in'],
    'block.piston.out': ['block.piston.out'],
    'block.anvil.break': ['block.anvil.break'],
    'block.anvil.hit': ['block.anvil.hit'],
    'block.anvil.land': ['block.anvil.land'],
    'block.anvil.place': ['block.anvil.place'],
    'block.anvil.use': ['block.anvil.use'],
    'block.fire.ambient': ['block.fire.ambient'],
    'block.fire.extinguish': ['block.fire.extinguish'],
    'block.portal.ambient': ['block.portal.ambient'],
    'block.portal.travel': ['block.portal.travel', 'block.portal.trigger'],
    'block.portal.trigger': ['block.portal.trigger'],

    'entity.player.hurt': ['entity.player.hurt'],
    'entity.player.hurt.drown': ['entity.player.hurt.drown', 'entity.player.hurt'],
    'entity.player.hurt.fire': ['entity.player.hurt.fire', 'entity.player.hurt'],
    'entity.player.hurt.berry_bush': ['entity.player.hurt.berry_bush', 'entity.player.hurt'],
    'entity.player.small_fall': ['entity.player.small_fall'],
    'entity.player.attack.crit': ['entity.player.attack.crit'],
    'entity.player.levelup': ['entity.player.levelup'],
    'entity.item.pickup': ['entity.item.pickup'],
    'entity.item.drop': ['entity.item.pickup'],
    'entity.experience_orb.pickup': ['entity.experience_orb.pickup'],
    'entity.arrow.shoot': ['entity.arrow.shoot'],
    'entity.arrow.hit': ['entity.arrow.hit'],
    'entity.generic.explode': ['entity.generic.explode'],
    'entity.creeper.primed': ['entity.creeper.primed'],
    'entity.ender_pearl.throw': ['entity.ender_pearl.throw'],
    'entity.egg.throw': ['entity.egg.throw'],
    'entity.snowball.throw': ['entity.snowball.throw'],
    'entity.snow_golem.shoot': ['entity.snow_golem.shoot'],
    'entity.experience_bottle.throw': ['entity.experience_bottle.throw'],
    'entity.splash_potion.throw': ['entity.splash_potion.throw'],
    'entity.splash_potion.break': ['entity.splash_potion.break'],
    'entity.lingering_potion.throw': ['entity.lingering_potion.throw'],
    'entity.witch.throw': ['entity.witch.throw'],
    'entity.firework.launch': ['entity.firework.launch'],
    'entity.firework.blast': ['entity.firework.blast'],
    'entity.firework.large_blast': ['entity.firework.large_blast'],
    'entity.firework.twinkle': ['entity.firework.twinkle'],
    'entity.firework.shoot': ['entity.firework.shoot'],
    'entity.minecart.riding': ['entity.minecart.riding'],
    'entity.mob.hurt': ['entity.mob.hurt'],
    'entity.mob.death': ['entity.mob.death'],

    'item.eat': ['item.eat'],
    'item.burp': ['item.burp'],
    'item.drink': ['item.drink'],
    'item.break': ['item.break'],
    'item.cast': ['item.cast'],
    'item.reel': ['fluid.water.splash'],
    'item.fishing.bite': ['fluid.water.splash'],
    'item.fishing.catch': ['entity.item.pickup'],
    'item.axe.strip': ['item.axe.strip'],
    'item.hoe.till': ['item.hoe.till'],
    'item.shovel.flatten': ['item.shovel.flatten'],
    'item.sweet_berries.pick': ['item.sweet_berries.pick'],
    'item.flintandsteel.use': ['item.flintandsteel.use'],
    'item.bucket.empty': ['item.bucket.empty'],
    'item.bucket.empty_lava': ['item.bucket.empty_lava'],
    'item.bucket.empty_snow': ['item.bucket.empty_snow'],
    'item.bucket.fill': ['item.bucket.fill'],
    'item.bucket.fill_lava': ['item.bucket.fill_lava'],
    'item.bucket.fill_snow': ['item.bucket.fill_snow'],
    'item.bundle.drop': ['item.bundle.drop'],
    'item.bundle.insert': ['item.bundle.insert'],
    'item.bundle.insert_fail': ['item.bundle.insert_fail'],
    'item.bundle.remove': ['item.bundle.remove'],
    'item.elytra.flying': ['item.elytra.flying'],

    'fluid.water': ['fluid.water.splash', 'fluid.water'],
    'fluid.water.splash': ['fluid.water.splash'],
    'fluid.water.swim': ['fluid.water.swim'],
    'fluid.lava': ['fluid.lava', 'fluid.lava.pop'],
    'fluid.lava.pop': ['fluid.lava.pop'],
    'ambient.underwater.enter': ['ambient.underwater.enter'],
    'ambient.underwater.exit': ['ambient.underwater.exit'],
    'ambient.underwater.loop': ['ambient.underwater.loop'],
    'ambient.underwater.addition': ['ambient.underwater.addition'],
    'ambient.cave': ['ambient.cave'],
    'weather.rain': ['weather.rain'],
    'weather.thunder': ['weather.thunder', 'weather.lightning_impact'],
    'weather.lightning_impact': ['weather.lightning_impact'],
    'ui.click': ['ui.click'],
    'ui.toast': ['ui.toast'],
    'ui.bubble': ['ui.bubble'],
  };
  if (Object.hasOwn(DIRECT, id)) return DIRECT[id];

  // 7. Per-species mob sounds: entity.<species>.<action>
  const mobMatch = id.match(/^entity\.([a-z0-9_]+)\.([a-z0-9_]+)$/);
  if (mobMatch) {
    const rawSpecies = mobMatch[1];
    const action = mobMatch[2];
    const species = MOB_SPECIES_ALIASES[rawSpecies] || rawSpecies;
    const exact = ENHANCED_MOB_BUCKETS[`${species}.${action}`];
    if (exact) return [exact];
    if (action === 'hurt') return ['entity.mob.hurt'];
    if (action === 'death') return ['entity.mob.death'];
    return [];
  }

  return [];
}

function eventGainFor(eventId) {
  if (eventId === 'block.step') return 0.24;
  if (eventId === 'block.hit') return 0.28;
  if (eventId === 'block.place') return 0.42;
  if (eventId === 'block.break') return 0.48;
  if (eventId === 'entity.generic.explode' || eventId === 'weather.thunder') return 0.68;
  if (eventId.startsWith('ui.')) return 0.34;
  if (eventId.startsWith('fluid.water.swim')) return 0.26;
  if (eventId.startsWith('ambient.')) return 0.30;
  return 0.48;
}

export class EnhancedAudioBank {
  constructor() {
    this.context = null;
    this.manifestPromise = null;
    this.manifest = null;
    this.buffers = new Map();
    this.loading = new Map();
    this.lastChoice = new Map();
  }

  async _loadManifest() {
    if (this.manifest) return this.manifest;
    if (!this.manifestPromise) {
      this.manifestPromise = fetch(new URL('manifest.json', ROOT))
        .then((response) => {
          if (!response.ok) throw new Error(`Enhanced audio manifest unavailable: ${response.status}`);
          return response.json();
        })
        .then((data) => {
          this.manifest = data;
          return data;
        })
        .catch((error) => {
          this.manifestPromise = null;
          throw error;
        });
    }
    return this.manifestPromise;
  }

  async _decodeFile(relPath) {
    if (this.buffers.has(relPath)) return this.buffers.get(relPath);
    if (this.loading.has(relPath)) return this.loading.get(relPath);
    const promise = (async () => {
      const encoded = relPath.split('/').map(encodeURIComponent).join('/');
      const response = await fetch(new URL(encoded, ROOT));
      if (!response.ok) return null;
      const arrayBuf = await response.arrayBuffer();
      const decoded = await this.context.decodeAudioData(arrayBuf);
      this.buffers.set(relPath, decoded);
      return decoded;
    })().catch((error) => {
      console.warn('[enhanced-audio] Decode failed for ' + relPath, error);
      return null;
    }).finally(() => {
      this.loading.delete(relPath);
    });
    this.loading.set(relPath, promise);
    return promise;
  }

  canHandle(eventId, material = 'stone') {
    return resolveEnhancedBuckets(eventId, material).length > 0;
  }

  play(eventId, material = 'stone', volume = 1) {
    if (!this.context) return false;
    const candidates = resolveEnhancedBuckets(eventId, material);
    if (!candidates.length) return false;

    const run = async () => {
      const manifest = await this._loadManifest();
      let chosenBucket = null;
      let entries = null;
      for (const key of candidates) {
        const list = manifest?.buckets?.[key];
        if (Array.isArray(list) && list.length) {
          chosenBucket = key;
          entries = list;
          break;
        }
      }
      if (!entries?.length || !this.context) return false;

      const prev = this.lastChoice.get(chosenBucket);
      let idx = Math.floor(Math.random() * entries.length);
      if (entries.length > 1 && idx === prev) idx = (idx + 1) % entries.length;
      this.lastChoice.set(chosenBucket, idx);

      const entry = entries[idx];
      const buffer = await this._decodeFile(entry.file);
      if (!buffer || !this.context) return false;
      if (this.context.state === 'suspended') await this.context.resume().catch(() => {});

      const source = this.context.createBufferSource();
      const gain = this.context.createGain();
      source.buffer = buffer;

      const basePitch = Number.isFinite(entry.pitch) ? entry.pitch : 1;
      const jitter = (eventId === 'block.step' || eventId === 'block.break' || eventId === 'block.hit')
        ? (0.96 + Math.random() * 0.08)
        : 1;
      source.playbackRate.value = clamp(basePitch * jitter, 0.5, 2.0);

      const clipVol = Number.isFinite(entry.volume) ? entry.volume : 1;
      gain.gain.value = clamp(Number(volume) || 0, 0, 1) * eventGainFor(eventId) * clamp(clipVol, 0.1, 1.5);
      source.connect(gain).connect(this.context.destination);
      source.start();
      return true;
    };

    run().catch((error) => console.warn('[enhanced-audio] Playback failed:', error));
    return true;
  }
}
