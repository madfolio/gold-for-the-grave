const test=require("node:test");
const assert=require("node:assert/strict");
const C=require("../raid-core.js");
const M=60000,START=1700000000000;
test("ready timer does not run",()=>{const s=C.newState();assert.equal(C.remaining(s,START+10*M),120*M);assert.equal(C.phase(s,START+10*M),0);assert.equal(s.boxes.length,6);assert.equal(C.recovered(s),0);});
test("real-time phases start at exact sixths",()=>{const s=C.start(C.newState(),START);for(let i=0;i<=6;i++){assert.equal(C.phase(s,START+i*20*M),i);if(i>0)assert.equal(C.phase(s,START+i*20*M-1),i-1);}assert.equal(C.remaining(s,START+120*M),0);});
test("a normal pause freezes clock; resume retains remaining duration",()=>{let s=C.start(C.newState(),START);s=C.pause(s,START+40*M);assert.equal(s.status,"paused");assert.equal(C.remaining(s,START+80*M),80*M);s=C.start(s,START+80*M);assert.equal(C.remaining(s,START+90*M),70*M);});
test("deadline survives a JSON reload and expires exactly once",()=>{let s=C.start(C.newState(),START);const restored=JSON.parse(JSON.stringify(s));assert.ok(C.validState(restored));s=C.expire(restored,START+120*M);assert.equal(s.status,"expired");assert.equal(s.remainingMs,0);assert.equal(C.expire(s,START+130*M),s);assert.equal(s.log.filter(x=>x.message.includes("deadline reached")).length,1);});
test("custom duration and hard mode alarms scale proportionally",()=>{for(const minutes of [90,150,73]){const s=C.start(C.newState(minutes),START);assert.equal(C.phase(s,START+minutes*M/6),1);assert.equal(C.threshold(s,3),minutes*M/2);}});
test("invalid custom duration rejected; active duration unchanged",()=>{assert.throws(()=>C.setDuration(C.newState(),5),/30–240/);const s=C.start(C.newState(),START);assert.equal(C.setDuration(s,90),s);});
test("real-midnight deadline is anchored even across a paused game",()=>{const now=new Date(2026,11,31,22,0,0).getTime();let s=C.setDuration(C.newState(),120,true);s=C.start(s,now);assert.equal(s.deadline,new Date(2027,0,1,0,0,0).getTime());s=C.pause(s,now+30*M);assert.equal(C.remaining(s,now+60*M),60*M);s=C.start(s,now+60*M);assert.equal(s.deadline,new Date(2027,0,1).getTime());s=C.expire(s,now+120*M);assert.equal(s.status,"expired");});
test("real-midnight mode rejects unsuitable time windows",()=>{const now=new Date(2026,11,31,12).getTime();assert.equal(C.midnightWindow(now).available,false);assert.throws(()=>C.start(C.setDuration(C.newState(),120,true),now),/45–180/);});
test("paused real-midnight deadline expires at year-turn",()=>{const now=new Date(2026,11,31,22,0,0).getTime();let s=C.start(C.setDuration(C.newState(),120,true),now);s=C.pause(s,now+15*M);s=C.expire(s,now+120*M);assert.equal(s.status,"expired");});
test("early departure preserves remaining time, reward and disables pending alarms",()=>{let s=C.start(C.newState(),START);s=C.bulkBoxes(s,"carriage","red-kite",START);s=C.complete(s,START+25*M);assert.equal(s.status,"complete");assert.equal(C.remaining(s,START+120*M),95*M);assert.equal(C.recovered(s),6);assert.equal(C.pay(s),280);assert.deepEqual(C.pending(s,START+120*M),[]);});
test("unimpeded convoy and ship move only on acknowledged alarms",()=>{let s=C.start(C.newState(),START);assert.equal(s.convoy,"vault");assert.deepEqual(C.pending(s,START+40*M),[1,2]);s=C.acknowledge(s,1,true,START+20*M);assert.equal(s.convoy,"road");s=C.acknowledge(s,2,true,START+40*M);assert.equal(s.convoy,"bridge");s=C.acknowledge(s,3,true,START+60*M);assert.equal(s.convoy,"quay");s=C.acknowledge(s,4,true,START+80*M);assert.equal(s.convoy,"unloaded");assert.ok(s.boxes.every(b=>b.location==="defender-ship"));s=C.acknowledge(s,5,true,START+100*M);assert.equal(s.ship,"underway");});
test("captured carriage is never forcibly moved or unloaded",()=>{let s=C.start(C.newState(),START);s.convoy="captured";s=C.setBox(s,1,"party");for(let i=1;i<=4;i++)s=C.acknowledge(s,i,true,START+i*20*M);assert.equal(s.convoy,"captured");assert.equal(s.boxes[0].location,"party");assert.equal(s.boxes[1].location,"carriage");});
test("loading preserves secured, missing and carried boxes",()=>{let s=C.start(C.newState(),START);s=C.setBox(s,1,"party");s=C.setBox(s,2,"red-kite");s=C.setBox(s,3,"lost");s=C.setBox(s,4,"defender-quay");for(let i=1;i<=4;i++)s=C.acknowledge(s,i,true,START+i*20*M);assert.deepEqual(s.boxes.map(b=>b.location),["party","red-kite","lost","defender-ship","defender-ship","defender-ship"]);assert.equal(C.recovered(s),1);assert.equal(C.pay(s),30);});
test("blocked, boarded ship does not receive or evacuate cargo by default",()=>{let s=C.start(C.newState(),START);s.ship="boarded";for(let i=1;i<=5;i++)s=C.acknowledge(s,i,true,START+i*20*M);assert.equal(s.ship,"boarded");assert.ok(s.boxes.every(b=>b.location==="carriage"));});
test("manual alarm acknowledgment has no movement side effect, no duplicates",()=>{let s=C.start(C.newState(),START);assert.equal(C.acknowledge(s,1,true,START+1),s);assert.throws(()=>C.acknowledge(s,2,true,START+40*M),/earlier/);s=C.acknowledge(s,1,false,START+20*M);assert.equal(s.convoy,"vault");assert.equal(C.acknowledge(s,1,true,START+30*M),s);});
test("pressure reserves are capped, tied to two alarms, one per scene",()=>{let s=C.start(C.newState(),START);assert.equal(C.reserve(s,"gate",START+10*M),s);s=C.reserve(s,"gate",START+40*M);assert.equal(s.reservesUsed,1);assert.equal(s.enemies.length,2);assert.equal(C.reserve(s,"vault",START+45*M),s);assert.equal(C.reserve(s,"gate",START+80*M),s);s=C.reserve(s,"quay",START+80*M);assert.equal(s.reservesUsed,2);assert.equal(C.reserve(s,"king",START+90*M),s);});
test("party size scales bosses and roster; quay and ship same composition",()=>{const small=C.roster("quay",3),large=C.roster("quay",6);assert.equal(small.find(x=>x.type==="king").hp,55);assert.equal(large.find(x=>x.type==="king").hp,85);assert.equal(small.length,3);assert.equal(large.length,6);assert.deepEqual(C.roster("quay",4).map(x=>x.type),C.roster("king",4).map(x=>x.type));assert.ok(C.roster("gate",6,true).length<C.roster("gate",6,false).length);});
test("timer display rounds remaining fractions safely and stays nonnegative",()=>{assert.equal(C.format(1),"00:00:01");assert.equal(C.format(120*M),"02:00:00");assert.equal(C.format(-360),"00:00:00");});
test("state persistence rejects malformed state, preserves valid state",()=>{let data=null;const storage={getItem:()=>data,setItem:(_,v)=>data=v};assert.equal(C.load(storage).status,"ready");let s=C.start(C.newState(),START);s=C.setBox(s,3,"red-kite");assert.equal(C.save(storage,s),true);assert.deepEqual(C.load(storage),s);data='{"version":1}';assert.equal(C.load(storage).status,"ready");});

test("live cues respect the state of an intercepted convoy",()=>{
 let s=C.start(C.newState(),START);s.convoy="captured";s.ship="boarded";
 assert.match(C.alarmCue(s,1),/interference/);assert.match(C.alarmCue(s,3),/stays where/);assert.match(C.alarmCue(s,4),/disrupted/);assert.match(C.alarmCue(s,5),/contested/);
 assert.match(C.alarmCue(C.newState(),1),/wheels/);
});
test("cargo summary counts every chest and shows captured carriage",()=>{
 let s=C.newState();s.convoy="captured";s=C.setBox(s,1,"red-kite");s=C.setBox(s,2,"party");
 const list=C.cargoSummary(s);
 assert.equal(list.reduce((sum,x)=>sum+x.count,0),6);
 assert.equal(list.find(x=>x.key==="carriage").count,4);
 assert.match(list.find(x=>x.key==="carriage").label,/Captured/);
});
test("no pressure reserve after end or before raid",()=>{
 let s=C.newState();assert.equal(C.reserve(s,"gate",START),s);
 s=C.start(s,START);assert.equal(C.reserve(s,"gate",START+120*M),s);
 s=C.expire(s,START+120*M);assert.equal(C.reserve(s,"gate",START+120*M),s);
});

test("six-hero roster scales total enemy HP approximately with party size",()=>{const total=n=>["gate","vault","bridge","quay"].flatMap(scene=>C.roster(scene,n)).reduce((sum,e)=>sum+e.hp,0);assert.ok(total(6)/total(5)<1.25);assert.ok(total(6)>total(5));});

test("capturing the flagship does not secure cargo until successful departure",()=>{
 let s=C.start(C.newState(),START);s=C.setBox(s,1,"defender-ship");s=C.setBox(s,2,"red-kite");s=C.setBox(s,3,"party");
 assert.equal(C.secureFlagship(s,START+40*M),s);
 assert.throws(()=>C.setBox(s,1,"sailed-flagship"),/Confirm/);
 s.ship="captured";assert.equal(C.recovered(s),1);
 s=C.secureFlagship(s,START+100*M);
 assert.equal(s.ship,"escaped");assert.equal(C.recovered(s),2);assert.equal(s.boxes[2].location,"party");assert.equal(s.boxes[3].location,"carriage");
 s=C.acknowledge(s,1,true,START+100*M);assert.equal(s.ship,"escaped");
});
test("midnight deadline applies equally to the flagship; only last declared action can finish",()=>{
 let s=C.start(C.newState(),START);s.ship="captured";s=C.setBox(s,1,"defender-ship");
 s=C.expire(s,START+120*M);assert.equal(C.secureFlagship(s,START+120*M),s);
 s=C.secureFlagship(s,START+120*M,true);assert.equal(C.recovered(s),1);
});
