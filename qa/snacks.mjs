import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import {createRuntime,loadGame,loadScript,root} from './runtime.mjs';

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
  assert.equal(level.generation.campaignCoefficient,[.2,.35,.5][chapter-1]);
  const clean=JSON.parse(JSON.stringify(core.validateLevel(level)));
  assert.deepEqual(boot[index],clean,'campaign boot data must match verified level '+(index+1));
  const roster=level.lanes.flat();
  assert.ok(roster.every(w=>w.charges>=1&&w.charges<=5));
  assert.ok(roster.filter(w=>w.charges>=4).length>roster.length/2,'majority 4–5 shots in level '+(index+1));
  const verification=level.verification;
  assert.equal(verification.status,'passed');
  assert.equal(verification.usedRevives,0);
  assert.ok(verification.actions.length>0);
  assert.equal(verification.measured.length,6);
  assert.ok(verification.stageSamples.every(n=>n>0),'all six stages need actual samples');
  assert.equal(core.matchesRhythm(verification.measured,level.generation.rhythm),true,'declared rhythm must pass');
  chapters[chapter-1].push(verification.measured.reduce((sum,n)=>sum+n,0)/6);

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
