import assert from 'node:assert/strict';
import {loadGame} from './runtime.mjs';

const empty=()=>Array.from({length:36},()=>'.'.repeat(36));
function put(map,x,y,color){map[y]=map[y].slice(0,x)+color+map[y].slice(x+1);}
function fixture({map,links=[],locks=[],lanes}={}){
  if(!map){map=empty();put(map,5,35,'B');}
  lanes ||= [
    [{color:'Y',charges:5},{color:'Y',charges:5},{color:'B',charges:5}],
    [{color:'Y',charges:5},{color:'Y',charges:5},{color:'Y',charges:5}],
    [{color:'Y',charges:5},{color:'Y',charges:5},{color:'Y',charges:5}]
  ];
  const runtime=loadGame({search:'?sim=0.001',scripts:['level-core.js','game.js'],customLevel:{version:1,name:'QA 道具',map,lanes,links,locks}});
  const game=runtime.game;let time=0;
  const advance=seconds=>{const end=time+seconds;while(time<end-1e-9){time+=1/60;game.step(1/60,time);}};
  advance(1.5);
  return {...runtime,advance};
}
function fillBelt(game,carriers){
  for(const wizard of game.wizards)if(wizard.slot!==null){wizard.slot=null;wizard.state='ground';}
  game.state.slots=carriers.slice();
  for(const [slot,wizard] of carriers.entries())if(wizard){wizard.slot=slot;wizard.state='slot';wizard.moving=false;wizard.shotUntil=0;}
  game.state.queue=game.wizards.filter(w=>w.state==='ground'&&!carriers.includes(w));
}

{
  const {game}=fixture();
  assert.deepEqual(JSON.parse(JSON.stringify(game.state.props)),{expand:1,summon:1,laser:1});
  assert.equal(game.propStatus('expand').ok,false,'empty belt cannot be expanded');
  assert.equal(game.useProp('expand'),false);assert.equal(game.state.props.expand,1);
  const carriers=game.wizards.filter(w=>w.mesh.userData.colorKey==='Y').slice(0,5);
  fillBelt(game,carriers);
  carriers[0].moving=true;
  assert.equal(game.propStatus('expand').ok,false,'wait for landing');
  carriers[0].moving=false;
  game.state.pendingBoarding={phase:'boarding'};
  assert.equal(game.propStatus('expand').ok,false,'wait for pending boarding');
  game.state.pendingBoarding=null;
  carriers[0].mesh.userData.colorKey='B';
  assert.equal(game.propStatus('expand').ok,false,'any reachable same-colour target prevents expansion');
  carriers[0].mesh.userData.colorKey='Y';
  assert.equal(game.propStatus('expand').ok,true);
  const ammo=carriers.map(w=>w.mesh.userData.charges);
  assert.equal(game.useProp('expand'),true);
  assert.equal(game.state.slots.length,6);assert.equal(game.state.props.expand,0);
  assert.equal(new Set(game.state.slots.filter(Boolean)).size,5);
  assert.deepEqual(carriers.map(w=>w.mesh.userData.charges),ammo);
  assert.equal(game.useProp('expand'),false,'only one expansion per level');
  game.revive();assert.equal(game.state.slots.length,6,'revive does not shrink the extra carrier');
  assert.ok(game.state.propLog.length>0);
  console.log('✓ expand requires a settled, full, blocked belt and preserves ammo and one-use capacity');
}

{
  const {game}=fixture({links:[{id:'A',members:[[0,0],[2,1]]}]});
  const pair=game.linkedPairs[0].members;
  const others=game.wizards.filter(w=>!pair.includes(w)&&w.mesh.userData.colorKey==='Y').slice(0,3);
  fillBelt(game,[pair[0],...others,pair[1]]);
  assert.equal(game.useProp('expand'),true);
  const a=game.state.slots.indexOf(pair[0]),b=game.state.slots.indexOf(pair[1]);
  assert.ok((a+1)%6===b||(b+1)%6===a,'seam-bound pair stays adjacent after expansion');
  assert.equal(new Set(game.state.slots.filter(Boolean)).size,5);
  assert.ok(game.state.slots.every((w,i)=>!w||w.slot===i));
  console.log('✓ expand keeps an existing pair together across the old last/first seam');
}

{
  const map=empty();put(map,5,35,'B');put(map,5,29,'Y');
  const {game}=fixture({map});
  const blue=game.wizards.find(w=>w.mesh.userData.colorKey==='B');
  const carriers=[blue,...game.wizards.filter(w=>w.mesh.userData.colorKey==='Y').slice(0,4)];
  fillBelt(game,carriers);
  blue.mesh.position.x=38+(5+.5)*373/36-448/2;
  assert.equal(game.fire(blue,5),true);
  assert.equal(game.propStatus('expand').ok,false,'a pending shot cannot trigger expansion');
  assert.equal(game.useProp('expand'),false);assert.equal(game.state.props.expand,1);
  console.log('✓ expand does not consume its charge while a projectile or removal is pending');
}

{
  const {game}=fixture();
  const target=game.wizards.find(w=>w.id==='L0-1');
  const before=game.state.queue.filter(w=>w!==target).map(w=>w.id);
  assert.equal(game.boardingStatus(target).ok,false);
  assert.equal(game.send(target),false,'ordinary sends still enforce queue heads');
  assert.equal(game.useProp('summon',target),true);
  assert.equal(game.state.props.summon,0);
  assert.ok(target.slot!==null);
  assert.deepEqual(game.state.queue.map(w=>w.id),before);
  assert.equal(target.mesh.userData.charges,5);
  assert.equal(game.useProp('summon',game.state.queue[0]),false);
  console.log('✓ summon bypasses a non-head without reordering others or changing ammo');
}

{
  const {game,advance}=fixture({links:[{id:'A',members:[[0,1],[2,1]]}]});
  const pair=game.linkedPairs[0].members;
  const others=game.wizards.filter(w=>!pair.includes(w)&&w.mesh.userData.colorKey==='Y');
  fillBelt(game,[others[0],others[1],others[2],others[3],null]);
  assert.equal(game.useProp('summon',pair[0]),false,'one gap cannot summon a pair');
  assert.equal(game.state.props.summon,1);
  fillBelt(game,[others[0],null,others[1],null,others[2]]);
  assert.equal(game.useProp('summon',pair[0]),true);
  assert.equal(game.state.props.summon,0);
  advance(1);
  assert.ok(pair.every(w=>w.slot!==null&&game.state.slots[w.slot]===w));
  assert.equal((pair[0].slot+1)%5,pair[1].slot);
  assert.equal(game.state.queue.some(w=>pair.includes(w)),false);
  console.log('✓ summon takes the whole non-head bound pair and requires two reserved adjacent gaps');
}

{
  const map=empty();
  for(const [x,y] of [[5,35],[5,34],[6,34],[7,33]])put(map,x,y,'B');
  put(map,5,29,'Y');
  const {game,advance}=fixture({map,locks:[{id:'K',x:5,y:28,width:1,height:3,color:'Y',hits:1}]});
  const ammo=game.wizards.map(w=>w.mesh.userData.charges),target=35*36+5;
  assert.equal(game.useProp('laser',29*36+5),false,'cannot target pixels protected by a lock');
  assert.equal(game.state.props.laser,1);
  assert.equal(game.useProp('laser',target),true,'first tap previews');
  assert.equal(game.state.props.laser,1);assert.equal(game.grid[target].alive,true);
  assert.equal(game.state.propTarget,target);
  game.cancelProp();assert.equal(game.state.props.laser,1);assert.equal(game.grid[target].alive,true);
  game.useProp('laser',target);
  assert.equal(game.useProp('laser',target),true,'second tap commits');
  assert.equal(game.state.props.laser,0);
  advance(1);
  assert.equal(game.grid[target].alive,false);assert.equal(game.grid[34*36+5].alive,false);assert.equal(game.grid[34*36+6].alive,false);
  assert.equal(game.grid[33*36+7].alive,true,'diagonal neighbour survives');
  assert.equal(game.grid[29*36+5].alive,true,'protected pixel survives');
  assert.equal(game.locks[0].remaining,1,'laser does not damage a lock');
  assert.deepEqual(game.wizards.map(w=>w.mesh.userData.charges),ammo);
  assert.equal(game.useProp('laser',33*36+7),false,'no second cannon');
  game.startLevel(0);
  assert.equal(game.state.slots.length,5);
  assert.deepEqual(JSON.parse(JSON.stringify(game.state.props)),{expand:1,summon:1,laser:1});
  assert.equal(game.state.propMode,null);assert.equal(game.state.propTarget,null);
  assert.equal(game.state.propLog.length,0);
  assert.ok(game.grid[target].alive);
  console.log('✓ laser previews and cancels without cost, respects lock/four-way rules, preserves ammo and resets');
}

{
  const {game,advance}=fixture();const target=35*36+5;
  game.useProp('laser',target);game.useProp('laser',target);
  assert.equal(game.state.over,false,'last laser waits for visible resolution');
  advance(2);
  assert.equal(game.isBoardCleared(),true);assert.equal(game.state.over,true);
  console.log('✓ final laser resolves visibly before victory');
}

{
  const {game,advance}=fixture();const target=35*36+5;
  game.useProp('laser',target);game.useProp('laser',target);
  game.startLevel(0);advance(2);
  assert.equal(game.grid[target].alive,true,'old laser callbacks do not clear the restarted board');
  assert.equal(game.state.over,false,'old laser callbacks do not win the restarted board');
  assert.equal(game.state.slots.length,5);
  assert.deepEqual(JSON.parse(JSON.stringify(game.state.props)),{expand:1,summon:1,laser:1});
  assert.equal(game.state.propLog.length,0);
  console.log('✓ restarting during laser resolution cancels old effects and restores all three props');
}
