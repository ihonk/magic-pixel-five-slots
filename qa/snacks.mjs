import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import {createRuntime,loadGame,loadScript,root} from './runtime.mjs';
import {foods,drawFood} from '../tools/snack-art-natural.mjs';

const directory=path.join(root,'snacks');
const levels=JSON.parse(fs.readFileSync(path.join(directory,'levels.json'),'utf8'));
assert.equal(levels.length,20);
const bootContext={window:{}};vm.createContext(bootContext);
vm.runInContext(fs.readFileSync(path.join(directory,'levels.js'),'utf8'),bootContext);
const boot=JSON.parse(JSON.stringify(bootContext.window.__MF_CAMPAIGN));
assert.equal(boot.length,20);
const core=createRuntime({scripts:['level-core.js']}).context.MFLevel;
assert.equal(new Set(levels.map(level=>level.map.join(''))).size,20,'food pictures must be distinct');
assert.equal(new Set(levels.map(level=>level.name)).size,20,'food names must be distinct');
const chapters=[[],[],[]];

for(const [index,level] of levels.entries()){
  const chapter=index<5?1:index<10?2:3;
  assert.equal(level.generation.chapter,chapter);
  assert.equal(level.generation.artVersion,'natural-2');
  assert.deepEqual(level.map,drawFood(foods[index][1]),'approved natural art must survive generation');
  assert.deepEqual(JSON.parse(fs.readFileSync(path.join(directory,'levels',String(index+1).padStart(2,'0')+'.json'),'utf8')),level,'single-level export must match');
  assert.equal(level.links.length,index<7?0:1);
  assert.equal(level.locks.length,index<9?0:index<15?1:2);
  assert.ok(level.locks.every(lock=>lock.hits===(index<15?1:2)));
  assert.equal(level.generation.campaignCoefficient,[.2,.35,.5][chapter-1]);
  const clean=JSON.parse(JSON.stringify(core.validateLevel(level)));
  assert.deepEqual(boot[index],clean,'campaign boot data must match verified level '+(index+1));
  const roster=level.lanes.flat();
  assert.ok(roster.every(w=>w.charges>=1&&w.charges<=5));
  assert.equal(level.generation.ammunitionPolicy,'actual-colour-demand');
  assert.equal(level.generation.selectionVersion,'natural-demand-v2');
  assert.equal(level.generation.selection.attempts,60);
  assert.ok(level.generation.selection.eligible>0);
  assert.ok(roster.filter(w=>w.charges>=4).length>roster.length/2||level.generation.selection.maxHeavyShare<=.5,'prefer majority 4–5 shots whenever a verified in-band candidate permits it');
  // Small natural patterns may need fewer than four shots of a colour.
  // Do not inflate ammunition or redraw the food to satisfy a roster ratio.
  const rebuilt=core.generateCandidate({map:level.map,...level.generation,pairs:level.links.length,lockHits:index<15?1:2},level.generation.attempt);
  assert.deepEqual(JSON.parse(JSON.stringify(rebuilt.lanes)),level.lanes,'ammunition and queue must reproduce from real pattern demand');
  assert.deepEqual(JSON.parse(JSON.stringify(rebuilt.locks)),level.locks,'lock placement must reproduce');
  assert.deepEqual(JSON.parse(JSON.stringify(rebuilt.links)),level.links,'bindings must reproduce');
  const verification=level.verification;
  assert.equal(verification.status,'passed');
  assert.equal(verification.usedRevives,0);
  assert.ok(verification.actions.length>0);
  assert.equal(verification.measured.length,6);
  assert.equal(level.generation.pressureMetricVersion,'observed-bin-p75-v1');
  assert.deepEqual(JSON.parse(JSON.stringify(core.profileFromSamples(verification.samples))),verification.measured);
  const counts=Array(6).fill(0);
  for(const sample of verification.samples)counts[Math.min(5,Math.floor(sample.progress*6))]++;
  assert.deepEqual(verification.stageSamples,counts);
  const observed=verification.measured.map((value,i)=>counts[i]?value:null);
  assert.deepEqual(verification.observedPressure,observed,'missing progress bins must stay unknown');
  const rhythmStatus=counts.every(n=>n>0)?(core.matchesRhythm(verification.measured,level.generation.rhythm)?'matched':'not-matched'):'insufficient-coverage';
  assert.equal(verification.rhythmStatus,rhythmStatus);
  const measured=observed.filter(value=>value!==null);
  const mean=measured.reduce((sum,n)=>sum+n,0)/measured.length;
  assert.ok(Math.abs(mean-level.stats.meanPressure)<.006);
  const band=chapter===1?[8,30]:chapter===2?[26,43]:[38,64];
  assert.ok(mean>=band[0]&&mean<=band[1],'observed pressure remains in chapter band');
  chapters[chapter-1].push(mean);

  const {game}=loadGame({search:'?sim=0.001',scripts:['level-core.js','game.js'],customLevel:boot[index]});
  assert.equal(game.state.slots.length,5);
  let cursor=0;
  for(let frame=1;frame<=21600;frame++){
    const time=frame/60;game.step(1/60,time);
    while(cursor<verification.actions.length&&verification.actions[cursor].time<=time+1e-6){
      const action=verification.actions[cursor++],wizard=game.wizards.find(w=>w.id===action.id);
      assert.ok(wizard,'known wizard in level '+(index+1));
      assert.equal(game.boardingStatus(wizard).ok,true,'legal recorded action in level '+(index+1));
      assert.equal(game.send(wizard),true,'accepted recorded action in level '+(index+1));
    }
    if(game.state.over)break;
  }
  assert.equal(cursor,verification.actions.length);
  assert.equal(game.state.over,true,'level '+(index+1)+' ends in victory');
  assert.equal(game.isBoardCleared(),true,'all pixels and locks cleared in level '+(index+1));
  assert.equal(game.state.propLog.length,0,'verification uses no props');
  assert.deepEqual(JSON.parse(JSON.stringify(game.state.props)),{expand:1,summon:1,laser:1});
  assert.equal(game.state.slots.length,5);
  console.log('✓ snack',index+1,level.name,'chapter',chapter,'replays without props or revive');
}
const averages=chapters.map(values=>values.reduce((sum,n)=>sum+n,0)/values.length);
assert.ok(averages[1]>averages[0],'chapter 2 mean pressure exceeds beginner chapter');
assert.ok(averages[2]>averages[1],'chapter 3 mean pressure increases again');
console.log('✓ measured chapter mean pressures rise:',averages.map(n=>n.toFixed(2)).join(' → '));

const route=createRuntime({search:'?sim=0.001',scripts:[]});
route.window.__MF_CAMPAIGN=boot;
loadScript(route.context,'level-core.js');loadScript(route.context,'game.js');
const game=route.window.__mf;
assert.ok(route.elements.get('levelTag').textContent.startsWith('1/20'));
for(const index of [5,10,19]){
  game.state.props.expand=game.state.props.summon=game.state.props.laser=0;
  game.state.slots.push(null);
  game.startLevel(index);
  assert.equal(game.state.level,index);
  assert.ok(route.elements.get('levelTag').textContent.startsWith((index+1)+'/20'));
  assert.equal(game.state.slots.length,5);
  assert.deepEqual(JSON.parse(JSON.stringify(game.state.props)),{expand:1,summon:1,laser:1});
}
game.FX.intro=false;game.win();
assert.match(route.elements.get('overlay').innerHTML,/20 关小吃之旅完成/);
assert.match(route.elements.get('overlay').innerHTML,/返回第一关/);
route.elements.get('nextBtn').onclick();
assert.equal(game.state.level,0);
assert.deepEqual(JSON.parse(JSON.stringify(game.state.props)),{expand:1,summon:1,laser:1});
assert.equal(game.state.slots.length,5);

const play=fs.readFileSync(path.join(directory,'play.html'),'utf8');
const scripts=Array.from(play.matchAll(/<script src="([^"]+)"/g),match=>match[1].split('?')[0]);
assert.ok(scripts.includes('../game.js'),'campaign entry shares the production game script');
assert.ok(scripts.includes('./levels.js'),'campaign entry loads the campaign boot data');
console.log('✓ campaign entry, chapter boundaries, fresh per-level props and final return to level one');
