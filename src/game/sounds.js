import { BedrockSoundPack } from '../audio/bedrock_sound_pack.js';
import { BackgroundMusic } from '../audio/background_music.js';
import { BundledSoundBank } from '../audio/bundled_sound_bank.js';
import { EnhancedAudioBank } from '../audio/enhanced_audio_bank.js';
import { UserSoundBank } from '../audio/user_sound_bank.js';
/**
 * Game sound router. Priority:
 * 1. User-imported Bedrock sound pack (if imported manually)
 * 2. Built-in Enhanced Audio Release 7 bank (strict, exact category/material routing)
 * 3. Species-specific local WAV bank (for mobs absent from Enhanced Audio, e.g. zombie/villager)
 * 4. Built-in CC0 sound bank fallback (only for remaining events like note blocks)
 */
export const SOUND_EVENTS = Object.freeze({
  'block.break':'break','block.place':'place','block.hit':'hit','block.step':'step',
  'block.door.open':'doorOpen','block.door.close':'doorClose',
  'block.chest.open':'chestOpen','block.chest.close':'chestClose',
  'block.barrel.open':'barrelOpen','block.barrel.close':'barrelClose',
  'block.ender_chest.open':'enderChestOpen','block.ender_chest.close':'enderChestClose',
  'block.furnace.start':'furnace','block.campfire.crackle':'campfire',
  'block.composter.empty':'composterEmpty','block.composter.fill':'composterFill',
  'block.composter.fill_success':'composterFillSuccess','block.composter.ready':'composterReady',
  'block.piston.in':'pistonIn','block.piston.out':'pistonOut',
  'block.portal.travel':'portal','block.note':'note',
  'entity.player.hurt':'hurt','entity.player.hurt.drown':'drown',
  'entity.player.hurt.fire':'fireHurt','entity.player.hurt.berry_bush':'berryBushHurt',
  'entity.player.big_fall':'fallBig','entity.player.small_fall':'fallSmall',
  'entity.player.attack.crit':'crit','entity.player.levelup':'levelup',
  'entity.item.pickup':'pickup','entity.item.drop':'drop','entity.experience_orb.pickup':'xp',
  'entity.arrow.shoot':'shoot','entity.arrow.hit':'arrowHit',
  'entity.skeleton.shoot':'skeletonShoot','entity.creeper.primed':'creeperFuse',
  'entity.chicken.egg':'chickenEgg','entity.ender_pearl.throw':'enderPearl',
  'entity.egg.throw':'eggThrow','entity.snowball.throw':'snowballThrow',
  'entity.generic.explode':'explode','entity.mob.ambient':'ambient',
  'entity.mob.hurt':'mobHurt','entity.mob.death':'mobDeath',
  'entity.villager.trade':'trade','item.equip':'equip','item.cast':'cast',
  'item.reel':'reel','item.fishing.bite':'bite','item.fishing.catch':'catch',
  'item.eat':'eat','item.drink':'drink','item.break':'itemBreak',
  'item.hoe.till':'hoeTill','item.axe.strip':'axeStrip','item.shovel.flatten':'shovelFlatten',
  'item.sweet_berries.pick':'sweetBerries','item.flintandsteel.use':'fire',
  'item.bucket.fill':'bucketFill','item.bucket.empty':'bucketEmpty',
  'item.bucket.fill_lava':'bucketFillLava','item.bucket.empty_lava':'bucketEmptyLava',
  'item.goat_horn':'goatHorn',
  'weather.rain':'rain','weather.thunder':'thunder',
  'fluid.water':'water','fluid.water.swim':'swim','fluid.water.splash':'splash',
  'fluid.lava':'lava',
  'ambient.underwater.enter':'underwaterEnter','ambient.underwater.exit':'underwaterExit',
  'ui.click':'click','ui.toast':'toast',
});
export const SOUND_PRESETS = Object.freeze({
  break:{f:190,d:.13,type:'square',volume:.075}, place:{f:320,d:.075,type:'triangle',volume:.07},
  hit:{f:105,d:.09,type:'sawtooth',volume:.075}, hurt:{f:78,d:.16,type:'triangle',volume:.085},
  drown:{f:92,d:.16,type:'sine',volume:.07}, fireHurt:{f:120,d:.18,type:'sawtooth',volume:.075},
  berryBushHurt:{f:140,d:.10,type:'triangle',volume:.06},
  fallBig:{f:68,d:.16,type:'triangle',volume:.085}, fallSmall:{f:105,d:.09,type:'triangle',volume:.05},
  crit:{f:520,d:.10,type:'sawtooth',volume:.07},
  pickup:{f:620,d:.12,type:'sine',volume:.065}, xp:{f:940,d:.10,type:'sine',volume:.045}, drop:{f:250,d:.08,type:'triangle',volume:.06},
  step:{f:95,d:.035,type:'sine',volume:.009}, equip:{f:440,d:.10,type:'sine',volume:.06},
  cast:{f:520,d:.12,type:'triangle',volume:.065}, reel:{f:360,d:.10,type:'triangle',volume:.06},
  eat:{f:540,d:.08,type:'triangle',volume:.045}, drink:{f:420,d:.12,type:'sine',volume:.045},
  itemBreak:{f:180,d:.16,type:'square',volume:.07},
  hoeTill:{f:240,d:.08,type:'triangle',volume:.055}, axeStrip:{f:210,d:.09,type:'triangle',volume:.055},
  shovelFlatten:{f:190,d:.08,type:'triangle',volume:.055}, sweetBerries:{f:480,d:.07,type:'sine',volume:.05},
  fire:{f:160,d:.16,type:'sawtooth',volume:.065},
  bucketFill:{f:280,d:.14,type:'sine',volume:.06}, bucketEmpty:{f:240,d:.14,type:'sine',volume:.06},
  bucketFillLava:{f:110,d:.18,type:'sawtooth',volume:.06}, bucketEmptyLava:{f:95,d:.18,type:'sawtooth',volume:.06},
  goatHorn:{f:185,d:.72,type:'sawtooth',volume:.075},
  bite:{f:880,d:.08,type:'sine',volume:.07}, catch:{f:740,d:.16,type:'sine',volume:.07},
  doorOpen:{f:165,d:.22,type:'square',volume:.055}, doorClose:{f:125,d:.19,type:'square',volume:.055},
  chestOpen:{f:235,d:.16,type:'triangle',volume:.055}, chestClose:{f:175,d:.14,type:'triangle',volume:.055},
  barrelOpen:{f:225,d:.16,type:'triangle',volume:.055}, barrelClose:{f:170,d:.14,type:'triangle',volume:.055},
  enderChestOpen:{f:285,d:.18,type:'sine',volume:.06}, enderChestClose:{f:205,d:.16,type:'sine',volume:.06},
  composterEmpty:{f:220,d:.10,type:'triangle',volume:.055}, composterFill:{f:260,d:.10,type:'triangle',volume:.055},
  composterFillSuccess:{f:360,d:.12,type:'sine',volume:.06}, composterReady:{f:520,d:.14,type:'sine',volume:.065},
  pistonIn:{f:140,d:.15,type:'square',volume:.06}, pistonOut:{f:165,d:.15,type:'square',volume:.06},
  portal:{f:135,d:.45,type:'sine',volume:.055},
  furnace:{f:95,d:.28,type:'sawtooth',volume:.035}, campfire:{f:110,d:.22,type:'sawtooth',volume:.04},
  note:{f:660,d:.24,type:'sine',volume:.065},
  levelup:{f:880,d:.34,type:'sine',volume:.075}, shoot:{f:420,d:.075,type:'sawtooth',volume:.055}, bow:{f:420,d:.11,type:'sawtooth',volume:.065},
  skeletonShoot:{f:390,d:.11,type:'sawtooth',volume:.06}, creeperFuse:{f:280,d:.45,type:'sine',volume:.065},
  chickenEgg:{f:760,d:.08,type:'sine',volume:.055},
  enderPearl:{f:520,d:.15,type:'sine',volume:.065}, eggThrow:{f:460,d:.09,type:'sine',volume:.05},
  snowballThrow:{f:440,d:.09,type:'sine',volume:.05},
  arrowHit:{f:145,d:.065,type:'triangle',volume:.06}, explode:{f:52,d:.42,type:'sawtooth',volume:.12},
  ambient:{f:185,d:.32,type:'sine',volume:.025}, mobHurt:{f:115,d:.19,type:'triangle',volume:.065},
  mobDeath:{f:82,d:.28,type:'sawtooth',volume:.07}, trade:{f:590,d:.11,type:'sine',volume:.06},
  rain:{f:310,d:.09,type:'triangle',volume:.018}, thunder:{f:48,d:.65,type:'sawtooth',volume:.09},
  water:{f:230,d:.18,type:'sine',volume:.025}, swim:{f:210,d:.14,type:'sine',volume:.025}, splash:{f:260,d:.16,type:'sine',volume:.045},
  lava:{f:72,d:.24,type:'sawtooth',volume:.03},
  underwaterEnter:{f:180,d:.20,type:'sine',volume:.045}, underwaterExit:{f:260,d:.18,type:'sine',volume:.045},
  click:{f:520,d:.035,type:'square',volume:.035}, toast:{f:720,d:.10,type:'sine',volume:.045},
});

const KIND_TO_EVENT = Object.freeze({
  break:'block.break', place:'block.place', hit:'block.hit', step:'block.step',
  doorOpen:'block.door.open', doorClose:'block.door.close',
  chestOpen:'block.chest.open', chestClose:'block.chest.close',
  barrelOpen:'block.barrel.open', barrelClose:'block.barrel.close',
  enderChestOpen:'block.ender_chest.open', enderChestClose:'block.ender_chest.close',
  composterEmpty:'block.composter.empty', composterFill:'block.composter.fill',
  composterFillSuccess:'block.composter.fill_success', composterReady:'block.composter.ready',
  pistonIn:'block.piston.in', pistonOut:'block.piston.out',
  portal:'block.portal.travel',
  hurt:'entity.player.hurt', drown:'entity.player.hurt.drown',
  fireHurt:'entity.player.hurt.fire', berryBushHurt:'entity.player.hurt.berry_bush',
  fallBig:'entity.player.big_fall', fallSmall:'entity.player.small_fall',
  crit:'entity.player.attack.crit',
  mobHurt:'entity.mob.hurt', mobDeath:'entity.mob.death',
  pickup:'entity.item.pickup', drop:'entity.item.drop', xp:'entity.experience_orb.pickup',
  levelup:'entity.player.levelup', eat:'item.eat', drink:'item.drink', itemBreak:'item.break',
  hoeTill:'item.hoe.till', axeStrip:'item.axe.strip', shovelFlatten:'item.shovel.flatten',
  sweetBerries:'item.sweet_berries.pick', fire:'item.flintandsteel.use',
  bucketFill:'item.bucket.fill', bucketEmpty:'item.bucket.empty',
  bucketFillLava:'item.bucket.fill_lava', bucketEmptyLava:'item.bucket.empty_lava',
  shoot:'entity.arrow.shoot', bow:'entity.arrow.shoot', skeletonShoot:'entity.skeleton.shoot',
  arrowHit:'entity.arrow.hit', creeperFuse:'entity.creeper.primed', chickenEgg:'entity.chicken.egg',
  enderPearl:'entity.ender_pearl.throw', eggThrow:'entity.egg.throw', snowballThrow:'entity.snowball.throw',
  cast:'item.cast', reel:'item.reel', bite:'item.fishing.bite',
  catch:'item.fishing.catch', equip:'item.equip', furnace:'block.furnace.start',
  campfire:'block.campfire.crackle',
  note:'block.note', trade:'entity.villager.trade', goatHorn:'item.goat_horn',
  rain:'weather.rain', thunder:'weather.thunder',
  water:'fluid.water', swim:'fluid.water.swim', splash:'fluid.water.splash', lava:'fluid.lava',
  underwaterEnter:'ambient.underwater.enter', underwaterExit:'ambient.underwater.exit',
  click:'ui.click', toast:'ui.toast',
  explode:'entity.generic.explode', ambient:'entity.mob.ambient',
});

export function noteBlockFrequency(note) {
  const pitch = Math.max(0, Math.min(24, Math.floor(Number(note) || 0)));
  return 440 * Math.pow(2, (pitch - 12) / 12);
}

const BEDROCK_PACK_DB='donorcraft-resource-packs';
const BEDROCK_PACK_STORE='archives';
function openBedrockPackDb(){
  return new Promise((resolve,reject)=>{
    if(!globalThis.indexedDB){reject(new Error('IndexedDB недоступен'));return;}
    const request=indexedDB.open(BEDROCK_PACK_DB,1);
    request.onupgradeneeded=()=>{if(!request.result.objectStoreNames.contains(BEDROCK_PACK_STORE))request.result.createObjectStore(BEDROCK_PACK_STORE);};
    request.onsuccess=()=>resolve(request.result);
    request.onerror=()=>reject(request.error||new Error('Не удалось открыть IndexedDB'));
  });
}
async function saveBedrockArchive(file){
  const bytes=await file.arrayBuffer();
  const db=await openBedrockPackDb();
  try{await new Promise((resolve,reject)=>{const tx=db.transaction(BEDROCK_PACK_STORE,'readwrite');tx.objectStore(BEDROCK_PACK_STORE).put(bytes,'bedrock-sounds');tx.oncomplete=resolve;tx.onerror=()=>reject(tx.error);});}
  finally{db.close();}
}
async function loadBedrockArchive(){
  const db=await openBedrockPackDb();
  try{return await new Promise((resolve,reject)=>{const request=db.transaction(BEDROCK_PACK_STORE,'readonly').objectStore(BEDROCK_PACK_STORE).get('bedrock-sounds');request.onsuccess=()=>resolve(request.result||null);request.onerror=()=>reject(request.error);});}
  finally{db.close();}
}
async function deleteBedrockArchive(){
  const db=await openBedrockPackDb();
  try{await new Promise((resolve,reject)=>{const tx=db.transaction(BEDROCK_PACK_STORE,'readwrite');tx.objectStore(BEDROCK_PACK_STORE).delete('bedrock-sounds');tx.oncomplete=resolve;tx.onerror=()=>reject(tx.error);});}
  finally{db.close();}
}

export class GameSounds {
  constructor(){
    this.context=null;
    this.lastStep=0;
    this.lastSwim=0;
    this.lastBlockHit=0;
    this.lastMobSoundAt=0;
    this.enabled=true;
    this.masterVolume=1;
    this.bedrockPack=null;
    this._restorePromise=null;
    this._restoreScheduled=false;
    this.music=new BackgroundMusic();
    this.enhancedBank=null;
    this.userBank=null;
    this.bundledBank=null;
  }
  async importBedrockPack(file){
    const context=this._ctx();
    if(!context)throw new Error('Web Audio недоступен в этом браузере');
    const pack=new BedrockSoundPack(context);
    const result=await pack.import(file);
    this.bedrockPack=pack;
    if (pack.musicFiles?.length) {
      const imported = await this.music.importFiles(pack.musicFiles);
      console.info('[music] Imported ' + imported.count + ' tracks from the resource pack.');
      await this.music.start();
    }
    try { await saveBedrockArchive(file); }
    catch (error) { console.warn('Не удалось сохранить звуковой пак локально:', error); }
    return result;
  }
  async restoreSavedPack(){
    if(this.bedrockPack)return true;
    if(this._restorePromise)return this._restorePromise;
    this._restorePromise=(async()=>{
      const archive=await loadBedrockArchive();
      if(!archive)return false;
      const pack=new BedrockSoundPack(this._ctx());
      await pack.import(new File([archive],'Donorcraft-Bedrock-Sounds.mcpack',{type:'application/zip'}));
      this.bedrockPack=pack;
      if (pack.musicFiles?.length) {
        await this.music.importFiles(pack.musicFiles);
        await this.music.start();
      }
      return true;
    })();
    try{return await this._restorePromise;}
    finally{this._restorePromise=null;}
  }
  async clearBedrockPack(){this.bedrockPack=null;try{await deleteBedrockArchive();}catch(error){console.warn('Не удалось удалить сохранённый пак:',error);}}
  preload(){ return Promise.resolve(false); }
  _ctx(){
    if(!this.enabled)return null;
    const Audio=globalThis.AudioContext||globalThis.webkitAudioContext;
    if(!Audio)return null;
    if(!this.context)this.context=new Audio();
    if(!this.enhancedBank){this.enhancedBank=new EnhancedAudioBank();this.enhancedBank.context=this.context;}
    if(!this.userBank){this.userBank=new UserSoundBank(this.context,()=>this.masterVolume);}
    if(!this.bundledBank){this.bundledBank=new BundledSoundBank();this.bundledBank.context=this.context;}
    if(!this._restoreScheduled){
      this._restoreScheduled=true;
      Promise.resolve().then(()=>this.restoreSavedPack().catch(error=>console.warn('Не удалось восстановить звуковой пак:',error)));
    }
    if(this.context.state==='suspended')this.context.resume().catch(()=>{});
    return this.context;
  }
  setEnabled(enabled){this.enabled=!!enabled;}
  setVolume(volume){this.masterVolume=Math.max(0,Math.min(1,Number(volume)||0));}
  playEvent(eventId,material='stone'){
    if(!this.enabled)return false;
    if(this.bedrockPack?.play(eventId,this.masterVolume,material))return true;
    const kind=SOUND_EVENTS[eventId];
    if(!kind)return false;
    this.play(kind,material);
    return true;
  }
  play(kind,material='stone'){
    const c=this._ctx();if(!c)return false;
    const packEvent = KIND_TO_EVENT[kind];
    if(!packEvent)return false;
    if(this.bedrockPack?.play(packEvent,this.masterVolume,material))return true;
    if(this.enhancedBank?.play(packEvent,material,this.masterVolume))return true;
    if(this.userBank?.has(kind)){
      this.userBank.play(kind,material,0.45);
      return true;
    }
    return this.bundledBank?.play(packEvent,material,this.masterVolume) ?? false;
  }
  playMob(type, action = 'ambient', volume = 0.35){
    const mob = String(type || '').toLowerCase().replace(/^(?:mc|minecraft):/, '');
    const event = `entity.${mob}.${action}`;
    const now = globalThis.performance?.now?.() ?? Date.now();
    if (action === 'ambient' && now - this.lastMobSoundAt < 1200) return false;
    const context = this._ctx();
    if (!context) return false;
    const scaled = Math.max(0, Math.min(1, Number(volume) || 0.35)) * this.masterVolume;
    if (this.bedrockPack?.play(event, scaled)) {
      if (action === 'ambient') this.lastMobSoundAt = now;
      return true;
    }
    if (this.enhancedBank?.play(event, mob, scaled)) {
      if (action === 'ambient') this.lastMobSoundAt = now;
      return true;
    }
    if (this.userBank) {
      this.userBank.playMob(mob, action, volume);
      if (action === 'ambient') this.lastMobSoundAt = now;
      return true;
    }
    return false;
  }
  playNote(note, material = 'wood'){
    return this.play('note', material);
  }
  step(material){
    const now=globalThis.performance?.now?.()??0;
    if(now-this.lastStep<340)return;
    this.lastStep=now;
    this.play('step',material);
  }
  swim(){
    const now=globalThis.performance?.now?.()??0;
    if(now-this.lastSwim<420)return;
    this.lastSwim=now;
    this.play('swim','water');
  }
  blockHit(material){
    const now=globalThis.performance?.now?.()??0;
    if(now-this.lastBlockHit<200)return;
    this.lastBlockHit=now;
    this.play('hit',material);
  }
}
