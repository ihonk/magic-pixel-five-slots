// Local, non-visual acceptance using the production game. No extra dependencies.
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {createRuntime, loadGame, root} from './runtime.mjs';

const args=process.argv.slice(2);
let input=path.join(root,'snacks/levels.json'), output='/tmp/magic-fever-acceptance.json', search=false;
for(let i=0;i<args.length;i++){
  if(args[i]==='--search')search=true;
  else if(args[i]==='--out'){
    if(!args[i+1]||args[i+1].startsWith('--'))throw Error('--out requires a filename');
    output=path.resolve(args[++i]);
  }else if(args[i].startsWith('--'))throw Error('Unknown option: '+args[i]);
  else input=path.resolve(args[i]);
}
assert.notEqual(path.resolve(input),path.resolve(output),'Report must not overwrite input');
const raw=JSON.parse(fs.readFileSync(input,'utf8'));
const levels=Array.isArray(raw)?raw:[raw];
assert.ok(levels.length,'No levels to test');
const core=createRuntime({scripts:['level-core.js']}).context.MFLevel;

function findPath(level){
  const context={console,Math,Date,Uint8Array,Float32Array,Int32Array,ArrayBuffer,setTimeout,clearTimeout,postMessage:()=>{}};
  context.self=context;vm.createContext(context);
  context.importScripts=(...scripts)=>{
    for(const script of scripts){
      const filename=script.replace(/\?.*$/,'').replace(/^\.\//,'');
      vm.runInContext(fs.readFileSync(path.join(root,filename),'utf8'),context,{filename,timeout:120000});
    }
  };
  vm.runInContext(fs.readFileSync(path.join(root,'generator-worker.js'),'utf8'),context);
  context.candidate={...level,generation:{seed:'local-acceptance'}};
  for(let variant=0;variant<3;variant++){
    context.variant=variant;
    const result=vm.runInContext('verify(candidate,variant)',context,{timeout:120000});
    if(result)return JSON.parse(JSON.stringify(result.actions));
  }
  return null;
}

function snapshot(game){
  const map=Array.from({length:36},(_,y)=>game.grid.slice(y*36,y*36+36).map(c=>c.alive?c.color:'.').join(''));
  return {
    map, remainingPixels:game.grid.filter(c=>c.alive).length,
    locks:game.locks.map(l=>({id:l.id,remaining:l.remaining,pending:l.pending})),
    slots:game.state.slots.map(w=>w?w.id:null),
    wizards:game.wizards.map(w=>({id:w.id,color:w.mesh.userData.colorKey,charges:w.mesh.userData.charges,state:w.state,slot:w.slot})),
    targets:Array.from({length:36},(_,column)=>{
      const t=game.attackTarget(column);
      return t?{column,cell:t.k,color:t.color,lock:t.lock?t.lock.id:null,available:t.available}:null;
    }),
  };
}

function accept(raw,index){
  const result={index:index+1,name:raw?.name,status:'error',events:[]};
  let game;
  try{
    const level=JSON.parse(JSON.stringify(core.validateLevel(raw)));
    result.levelHash=createHash('sha256').update(JSON.stringify(level)).digest('hex');
    let actions=search?null:raw.verification?.actions;
    result.pathSource=actions?'recorded':'searched';
    if(!actions)actions=findPath(level);
    if(!actions){result.status='not-found';result.reason='Three heuristic policies found no path within 360 simulated seconds each; this does not prove unsolvability.';return result;}
    assert.ok(Array.isArray(actions),'Path must be an array');
    let last=-1;
    for(const a of actions){
      assert.ok(Number.isFinite(a.time)&&a.time>=0&&a.time>=last,'Action times must be finite, nonnegative and ordered');
      last=a.time;
    }
    result.actions=actions;
    ({game}=loadGame({search:'?sim=0.001',scripts:['level-core.js','game.js'],customLevel:level}));
    result.initial=snapshot(game);
    let previous=result.initial,cursor=0;
    for(let frame=1;frame<=21600;frame++){
      const time=frame/60;
      game.step(1/60,time);
      while(!game.state.over&&cursor<actions.length&&actions[cursor].time<=time+1e-6){
        const a=actions[cursor],w=game.wizards.find(w=>w.id===a.id);
        assert.ok(w,'Unknown wizard at action '+cursor);
        assert.equal(game.boardingStatus(w).ok,true,'Illegal boarding at action '+cursor);
        assert.equal(game.send(w),true,'Rejected boarding at action '+cursor);
        cursor++;
      }
      const removed=[];
      for(let k=0;k<game.grid.length;k++){
        const old=previous.map[Math.floor(k/36)][k%36];
        if(old!=='.'&&!game.grid[k].alive)removed.push({cell:k,x:k%36,y:Math.floor(k/36),color:old});
        assert.ok(old!=='.'||!game.grid[k].alive,'A removed pixel reappeared');
      }
      const lockChanged=game.locks.some((l,i)=>l.remaining!==previous.locks[i].remaining);
      const ammoChanged=game.wizards.some((w,i)=>w.mesh.userData.charges!==previous.wizards[i].charges);
      assert.equal(game.state.slots.length,5,'Unexpected capacity change');
      const occupied=game.state.slots.filter(Boolean);
      assert.equal(new Set(occupied).size,occupied.length,'Duplicate wizard in slots');
      assert.ok(game.wizards.every(w=>Number.isInteger(w.mesh.userData.charges)&&w.mesh.userData.charges>=0),'Invalid ammunition');
      assert.ok(game.locks.every(l=>l.remaining>=0&&l.pending>=0&&l.pending<=l.remaining),'Invalid lock counters');
      if(removed.length||lockChanged||ammoChanged){
        const after=snapshot(game);
        assert.equal(after.remainingPixels,previous.remainingPixels-removed.length);
        result.events.push({frame,time,removed,after});
        previous=after;
      }
      result.seconds=time;result.actionsReplayed=cursor;
      if(game.state.over)break;
    }
    result.final=snapshot(game);
    assert.equal(cursor,actions.length,'Unused actions remain');
    assert.equal(game.state.over,true,'Simulation exceeded 360 seconds');
    assert.equal(game.isBoardCleared(),true,'Game ended without clearing pixels and locks');
    assert.equal(game.state.propLog.length,0,'Unexpected prop use');
    assert.deepEqual(JSON.parse(JSON.stringify(game.state.props)),{expand:1,summon:1,laser:1});
    result.status='passed';
  }catch(error){
    result.status='failed';result.reason=error.message;
    if(game)result.final=snapshot(game);
  }
  return result;
}

const report={schemaVersion:1,createdAt:new Date().toISOString(),input:path.resolve(input),
  engine:'production game.js, Node VM renderer substitute, 60 Hz',
  engineHashes:Object.fromEntries(['game.js','level-core.js','generator-worker.js'].map(file=>[file,createHash('sha256').update(fs.readFileSync(path.join(root,file))).digest('hex')])),
  scope:'One legal no-prop, no-revive path. Events group all logical changes in the same 1/60 s frame; they are not animation frames or individual-shot attribution. No visual, touch, performance or human difficulty acceptance.',
  levels:[]};
for(const [i,level] of levels.entries()){
  const result=accept(level,i);report.levels.push(result);
  console.log(`${result.status==='passed'?'✓':'✗'} ${i+1} ${result.name||''}: ${result.status}, ${result.events.length} state changes${result.reason?' — '+result.reason:''}`);
}
report.summary={total:levels.length,passed:report.levels.filter(l=>l.status==='passed').length};
fs.mkdirSync(path.dirname(output),{recursive:true});
fs.writeFileSync(output,JSON.stringify(report,null,2)+'\n');
console.log(`${report.summary.passed}/${levels.length} passed. Report: ${output}`);
if(report.summary.passed!==levels.length)process.exitCode=1;
