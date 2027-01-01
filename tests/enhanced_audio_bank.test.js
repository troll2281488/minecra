import { describe, it, assert, assertEqual } from './framework.js';
import { normalizeBlockMaterial, resolveEnhancedBuckets } from '../src/audio/enhanced_audio_bank.js';

describe('Enhanced Audio strict routing', () => {
  it('maps block footsteps strictly to matching step buckets and never to mobs or water', () => {
    const cases = [
      ['mc:stone', 'block.step:stone'],
      ['mc:grass_block', 'block.step:grass'],
      ['mc:oak_planks', 'block.step:wood'],
      ['mc:sand', 'block.step:sand'],
      ['mc:snow', 'block.step:snow'],
      ['mc:gravel', 'block.step:gravel'],
      ['mc:white_wool', 'block.step:cloth'],
      ['mc:glass', 'block.step:glass'],
      ['mc:iron_block', 'block.step:metal'],
      ['mc:deepslate', 'block.step:deepslate'],
      ['mc:cobweb', 'block.step:cobweb'],
      ['mc:ladder', 'block.step:ladder'],
      ['mc:vine', 'block.step:vine'],
    ];
    for (const [block, expected] of cases) {
      const buckets = resolveEnhancedBuckets('block.step', block);
      assertEqual(buckets[0], expected);
      for (const b of buckets) {
        assert(b.startsWith('block.step:'), `step event leaked into non-step bucket ${b}`);
      }
    }
  });

  it('keeps mob ambient sounds isolated per species without cross-contamination', () => {
    assertEqual(resolveEnhancedBuckets('entity.cow.ambient', 'cow')[0], 'entity.cow.ambient');
    assertEqual(resolveEnhancedBuckets('entity.mooshroom.ambient', 'mooshroom')[0], 'entity.cow.ambient');
    assertEqual(resolveEnhancedBuckets('entity.pig.ambient', 'pig')[0], 'entity.pig.ambient');
    assertEqual(resolveEnhancedBuckets('entity.sheep.ambient', 'sheep')[0], 'entity.sheep.ambient');
    assertEqual(resolveEnhancedBuckets('entity.chicken.ambient', 'chicken')[0], 'entity.chicken.ambient');
    assertEqual(resolveEnhancedBuckets('entity.wolf.ambient', 'wolf')[0], 'entity.wolf.ambient');
    assertEqual(resolveEnhancedBuckets('entity.zombie.ambient', 'zombie').length, 0);
    assertEqual(resolveEnhancedBuckets('entity.villager.ambient', 'villager').length, 0);
    assertEqual(resolveEnhancedBuckets('entity.spider.ambient', 'spider').length, 0);
  });

  it('normalizes block materials accurately', () => {
    assertEqual(normalizeBlockMaterial('mc:sandstone'), 'stone');
    assertEqual(normalizeBlockMaterial('mc:sand'), 'sand');
    assertEqual(normalizeBlockMaterial('mc:iron_ore'), 'metal');
    assertEqual(normalizeBlockMaterial('mc:deepslate_diamond_ore'), 'deepslate');
  });

  it('routes combat, doors, chests, composters, buckets and fluids accurately', () => {
    assertEqual(resolveEnhancedBuckets('block.door.open')[0], 'block.door.open');
    assertEqual(resolveEnhancedBuckets('block.chest.open')[0], 'block.chest.open');
    assertEqual(resolveEnhancedBuckets('block.composter.ready')[0], 'block.composter.ready');
    assertEqual(resolveEnhancedBuckets('item.bucket.fill_lava')[0], 'item.bucket.fill_lava');
    assertEqual(resolveEnhancedBuckets('entity.player.attack.crit')[0], 'entity.player.attack.crit');
    assertEqual(resolveEnhancedBuckets('fluid.water.swim')[0], 'fluid.water.swim');
  });
});
