"use strict";
const C=RaidCore,$=id=>document.getElementById(id);
const mk=(tag,text,cls)=>{const e=document.createElement(tag);if(text!==undefined&&text!==null)e.textContent=text;if(cls)e.className=cls;return e;};
const opts=(sel,values)=>{sel.replaceChildren(...values.map(([k,v])=>{const o=mk("option",v);o.value=k;return o;}));};
const store=(()=>{try{return localStorage;}catch(_){return null;}})();
let state=store?C.load(store):C.newState();
let lastPhase=-1,lastStatus="",storageOK=!!store;
const labels=Object.fromEntries(C.LOCATIONS);
const heroes=Object.fromEntries(HEROES.map(h=>[h.id,h]));
function save(render=true){storageOK=!!store&&C.save(store,state);$("storage-warning").hidden=storageOK;if(render)draw();}
function err(e){$("clock-error").textContent=e instanceof Error?e.message:String(e||"");}
function mutate(fn){try{err("");state=fn(state);save();}catch(e){err(e);}}
function log(msg){state=C.addLog(state,msg);}
function change(f){const t=C.clone(state);f(t);state=t;save();}
function number(id,otherwise=1){return C.clamp(Math.round(Number($(id).value)||otherwise),1,100);}
function sel(id,value){$(id).value=String(value);}
opts($("convoy"),C.CONVOY);opts($("ship"),C.SHIPS);
opts($("bulk-from"),C.LOCATIONS);opts($("bulk-to"),C.LOCATIONS);sel("bulk-to","red-kite");
opts($("scene"),Object.entries(C.SCENES).map(([k,s])=>[k,s.title]));
opts($("add-enemy-select"),Object.entries(C.ENEMIES).map(([k,s])=>[k,s.name]));
function clock(){
 const ms=C.remaining(state),pct=ms/state.durationMs*100,p=C.phase(state);
 $("timer").textContent=C.format(ms);$("timer").classList.toggle("urgent",ms<=state.durationMs/6&&state.status!=="ready");$("time-bar").style.width=pct+"%";
 $("status").textContent={ready:"Ready",running:"Running",paused:"Paused",expired:"Midnight — expired",complete:"Departed early"}[state.status];
 $("start").textContent=state.status==="paused"?"Resume":"Start raid";
 $("start").disabled=!["ready","paused"].includes(state.status);$("pause").disabled=state.status!=="running";
 $("finish").disabled=!["running","paused"].includes(state.status);$("duration").disabled=state.status!=="ready";$("custom-minutes").disabled=state.status!=="ready";$("midnight").disabled=state.status!=="ready";
 $("midnight-availability").textContent=C.midnightWindow().available?"Available now":"Available 45–180 min before midnight";
 $("clock-hint").textContent=state.midnightMode?"Local midnight is a fixed wall-clock deadline; pausing the game cannot move midnight. Normal duration mode allows a true time pause.":"Start after the briefing. The clock keeps running in combat. Pause for real-world needs only.";
 const next=p<6?PHASE_LABEL(p+1):"No further alarms";
 $("live-next").textContent=state.status==="complete"?"Raid ended early.":p>=6?"Midnight reached. Resolve the declared action; count the cargo.":state.status==="ready"?"First alarm: "+C.PHASES[1].title+" at "+C.format(C.threshold(state,1)):"Next alarm in "+C.format(Math.max(0,ms-C.threshold(state,p+1)))+" — "+C.PHASES[p+1].title;
 $("next-alarm").textContent=state.status==="complete"?"Raid ended early.":p>=6?"Midnight reached. Resolve the last declared action and count recovered cargo.":"Next: "+next;
 if(p!==lastPhase||state.status!==lastStatus){lastPhase=p;lastStatus=state.status;drawPhases();drawScene();drawLiveCue();}
}
function PHASE_LABEL(i){return C.PHASES[i].title+" at "+C.format(C.threshold(state,i));}
function drawLiveCue(){
 const summary=C.cargoSummary(state).map(x=>x.count+" "+(x.count===1?"chest":"chests")+" — "+x.label).join(" · ");
 $("live-gold").textContent=summary;
 const next=C.pending(state)[0];
 $("live-alarm").hidden=next===undefined;
 if(next!==undefined){
  $("live-alarm-title").textContent="Alarm: "+C.PHASES[next].title;
  $("live-alarm-cue").textContent=C.alarmCue(state,next);
  $("live-alarm-effect").textContent=C.PHASES[next].effect;
  $("live-apply").onclick=()=>mutate(s=>C.acknowledge(s,next,true));
  $("live-manual").onclick=()=>mutate(s=>C.acknowledge(s,next,false));
 }
}
function drawPhases(){
 const pending=C.pending(state);$("pending-count").textContent=pending.length?pending.length+" pending":"";
 $("phases").replaceChildren();
 C.PHASES.forEach((ph,i)=>{
  const done=state.ack.some(a=>a.index===i),due=pending.includes(i);
  const root=mk("div",null,"phase"+(done?" done":due?" pending":"")),time=mk("time",C.format(C.threshold(state,i))),content=mk("div");
  content.append(mk("h4",ph.title+(done?" ✓":"")),mk("p",due?C.alarmCue(state,i):ph.cue),mk("p",ph.effect));
  if(due){const row=mk("div",null,"row"); const apply=mk("button","Apply if unimpeded","primary"),manual=mk("button","Handled manually");apply.disabled=manual.disabled=pending[0]!==i;apply.addEventListener("click",()=>mutate(s=>C.acknowledge(s,i,true)));manual.addEventListener("click",()=>mutate(s=>C.acknowledge(s,i,false)));row.append(apply,manual);content.append(row);}
  root.append(time,content);$("phases").append(root);
 });
}
function drawCargo(){
 const n=C.recovered(state);$("recovered").textContent=n;$("cargo-bar").style.width=n/6*100+"%";$("reward").textContent=C.pay(state)+" gp reward per surviving raider";
 sel("convoy",state.convoy);sel("ship",state.ship);$("sail-flagship").disabled=state.ship!=="captured"||!["running","paused","expired"].includes(state.status);$("cargo").replaceChildren();
 const roman=["I","II","III","IV","V","VI"];
 state.boxes.forEach(b=>{
   const root=mk("div",null,"cargo"+(C.secured(b.location)?" secured":"")),lab=mk("label","Chest "+roman[b.id-1]+" · 500 gp"),select=mk("select");select.id="chest-"+b.id;lab.htmlFor=select.id;opts(select,C.LOCATIONS);select.value=b.location;select.addEventListener("change",()=>mutate(s=>C.setBox(s,b.id,select.value)));root.append(lab,select);$("cargo").append(root);
 });
}
function drawScene(){
 const s=C.SCENES[state.scene]||C.SCENES.gate;sel("scene",state.scene);$("preview").src="../"+s.image;$("preview").alt=s.alt;$("scene-name").textContent=s.title;$("scene-cue").textContent=s.cue||"Select a current location when ready.";$("scene-tactic").textContent=s.tactic||"Show the cover before play.";$("revealed").textContent="Showing players: "+(C.SCENES[state.publicScene]||C.SCENES.cover).title;
 const key=state.scene==="king"?"quay":state.scene;const allowed=["gate","vault","bridge","quay","king"].includes(state.scene);const phase=C.phase(state),alarm=phase>=4?4:phase>=2?2:null;
 $("reserve").disabled=!["running","paused"].includes(state.status)||phase>=6||!allowed||alarm===null||(state.reserveAlarms||[]).includes(alarm)||state.reservesUsed>=2||state.reserveScenes.includes(key);
 $("reserve-note").textContent=state.reservesUsed+"/2 reserves used"+(state.bossPulse?" · King pulse used":"");
 const boss=state.enemies.find(e=>e.type==="king");
 $("boss-pulse").disabled=state.bossPulse||!boss||boss.hp<=0||boss.hp>boss.max/2;
}
function drawEnemies(){
 $("enemies").replaceChildren();
 if(!state.enemies.length){$("enemies").append(mk("p","No foes loaded. Select the current encounter.","small"));return;}
 for(const e of state.enemies){
  const row=mk("div",null,"enemy-row"+(e.hp<=0?" defeated":"")),left=mk("div"),right=mk("div",null,"hp-actions"),info=C.ENEMIES[e.type];
  left.append(mk("strong",e.name.trim()),mk("small","AC "+info.ac+" · "+info.attack),mk("small",info.note));
  const minus=mk("button","−"),plus=mk("button","+"),zero=mk("button","0"),hp=mk("span",e.hp+"/"+e.max,"hp");
  minus.setAttribute("aria-label","Damage "+e.name);plus.setAttribute("aria-label","Heal "+e.name);zero.setAttribute("aria-label","Set "+e.name+" to zero HP");
  const apply=val=>change(t=>{const a=t.enemies.find(x=>x.id===e.id);a.hp=C.clamp(val===0?0:a.hp+val,0,a.max);});
  minus.addEventListener("click",()=>apply(-number("enemy-amount",5)));plus.addEventListener("click",()=>apply(number("enemy-amount",5)));zero.addEventListener("click",()=>apply(0));
  right.append(minus,hp,plus,zero);row.append(left,right);$("enemies").append(row);
 }
}
function drawParty(){
 $("party").replaceChildren();
 state.party.forEach(p=>{
   const h=heroes[p.key];if(!h)return;
   const row=mk("div",null,"party-row"),left=mk("div"),right=mk("div",null,"hp-actions"),lab=mk("label"),check=mk("input");check.type="checkbox";check.checked=p.active;check.setAttribute("aria-label","Enable "+h.name);
   lab.append(check,document.createTextNode(" "+h.name));left.append(lab,mk("small","AC "+h.ac+" · "+h.role));
   check.addEventListener("change",()=>change(t=>{t.party.find(x=>x.key===p.key).active=check.checked;const active=t.party.filter(x=>x.active).length;if(active>=3&&active<=6)t.partySize=active;}));
   const minus=mk("button","−"),plus=mk("button","+"),hp=mk("span",p.hp+"/"+p.max,"hp");
   minus.disabled=plus.disabled=!p.active;minus.setAttribute("aria-label","Damage "+h.name);plus.setAttribute("aria-label","Heal "+h.name);
   const apply=val=>change(t=>{const a=t.party.find(x=>x.key===p.key);a.hp=C.clamp(a.hp+val,0,a.max);});
   minus.addEventListener("click",()=>apply(-number("hp-amount",5)));plus.addEventListener("click",()=>apply(number("hp-amount",5)));
   right.append(minus,hp,plus);row.append(left,right);$("party").append(row);
 });
}
function drawLog(){
 $("log").replaceChildren();
 if(!state.log.length)$("log").append(mk("div","No recorded actions yet.","small"));
 else state.log.slice(0,30).forEach(e=>{const row=mk("div"),time=mk("time",new Date(e.time).toLocaleTimeString([], {hour:"2-digit",minute:"2-digit",second:"2-digit"}));row.append(time,document.createTextNode(e.message));$("log").append(row);});
}
function draw(){
 const min=state.durationMs/60000,preset=[90,120,150].includes(min);sel("duration",preset?min:"custom");
 $("custom-field").hidden=preset;$("custom-minutes").value=Math.round(min);$("midnight").checked=state.midnightMode;sel("party-size",state.partySize);
 if(document.activeElement!==$("notes"))$("notes").value=state.notes;
 drawCargo();drawScene();drawEnemies();drawParty();drawLog();clock();drawPhases();drawLiveCue();
}
$("duration").addEventListener("change",()=>{const v=$("duration").value;if(v==="custom"){$("custom-field").hidden=false;$("custom-minutes").focus();}else mutate(s=>C.setDuration(s,Number(v),false));});
$("custom-minutes").addEventListener("change",()=>mutate(s=>C.setDuration(s,Number($("custom-minutes").value),false)));
$("midnight").addEventListener("change",()=>mutate(s=>C.setDuration(s,state.durationMs/60000,$("midnight").checked)));
$("party-size").addEventListener("change",()=>change(t=>{t.partySize=Number($("party-size").value);t.party.forEach((p,i)=>p.active=i<t.partySize);}));
$("start").addEventListener("click",()=>mutate(s=>C.start(s)));
$("pause").addEventListener("click",()=>mutate(s=>C.pause(s)));
$("finish").addEventListener("click",()=>{if(confirm("Confirm that the crew is safely aboard and chooses to depart early? Only secured chests count."))mutate(s=>C.complete(s));});
$("reset").addEventListener("click",()=>{if(confirm("Reset countdown, all cargo, HP, notes and encounter state for a new raid?")){state=C.newState();save();}});
$("convoy").addEventListener("change",()=>{state.convoy=$("convoy").value;log("Carriage: "+C.CONVOY.find(x=>x[0]===state.convoy)[1]);save();});
$("ship").addEventListener("change",()=>{if($("ship").value==="escaped"){sel("ship",state.ship);err("Use Confirm captured flagship sailed after the crew tasks.");return;}state.ship=$("ship").value;log("Widow's Crown: "+C.SHIPS.find(x=>x[0]===state.ship)[1]);save();});
$("sail-flagship").addEventListener("click",()=>{
 const last=C.remaining(state)===0;
 const msg=last?"Confirm the final sailing action was declared before midnight and succeeded? No additional action is allowed.":"Confirm moorings, sails and helm are complete and the captured flagship is sailing safely?";
 if(confirm(msg))mutate(s=>C.secureFlagship(s,Date.now(),last));
});
$("bulk").addEventListener("click",()=>mutate(s=>C.bulkBoxes(s,$("bulk-from").value,$("bulk-to").value)));
$("scene").addEventListener("change",()=>change(t=>{t.scene=$("scene").value;const map={gate:"gate",vault:"vault",bridge:"bridge",quay:"quay",king:"quay"};if(map[t.scene])sel("roster-select",map[t.scene]);}));
$("reveal").addEventListener("click",()=>{state.publicScene=state.scene;log("Player reveal: "+C.SCENES[state.scene].title);save();});
$("load-roster").addEventListener("click",()=>{const key=$("roster-select").value;if(state.enemies.length&& !confirm("Replace the existing enemy roster? Keep surviving foes when moving from the quay to the ship."))return;state.enemies=C.roster(key,state.partySize,state.durationMs<=90*60000);state.rosterKey=key;log("Loaded "+key+" roster.");save();});
$("add-enemy").addEventListener("click",()=>mutate(s=>C.addEnemy(s,$("add-enemy-select").value)));
$("reserve").addEventListener("click",()=>{if(confirm("Use one of the raid's two pressure reserves, at the end of the round?"))mutate(s=>C.reserve(s,s.scene));});
$("boss-pulse").addEventListener("click",()=>{if(!confirm("Use the king's one-time half-HP pulse? This summons "+(state.partySize===3?1:2)+" deckhand(s). Do not combine with a reserve if it slows play."))return;state=C.addEnemy(state,"deckhand",state.partySize===3?1:2);state.bossPulse=true;log("King's half-HP pulse used.");save();});
$("notes").addEventListener("input",()=>{state.notes=$("notes").value;save(false);});
$("dice-buttons").addEventListener("click",e=>{const sides=Number(e.target.dataset.die);if(!sides)return;const mod=C.clamp(Math.round(Number($("modifier").value)||0),-20,20),mode=$("roll-mode").value;const roll=()=>1+Math.floor(Math.random()*sides);const a=roll(),b=(sides===20&&mode!=="normal")?roll():null;const chosen=b===null?a:mode==="advantage"?Math.max(a,b):Math.min(a,b);$("dice-result").textContent=chosen+mod;$("dice-detail").textContent="d"+sides+": "+(b===null?a:a+" / "+b+" ("+mode+", kept "+chosen+")")+(mod?(" "+(mod>0?"+":"−")+" "+Math.abs(mod)):"");});
$("import").addEventListener("change",async()=>{const file=$("import").files[0];$("import").value="";if(!file)return;try{const candidate=JSON.parse(await file.text());if(!C.validState(candidate))throw new Error("File is not a valid Gold for the Grave session.");if(!confirm("Replace this local raid session with the imported state? A running timer retains its original deadline."))return;state=C.expire(candidate);save();}catch(e){err(e);}});
$("export").addEventListener("click",()=>{const blob=new Blob([JSON.stringify(state,null,2)],{type:"application/json"});const url=URL.createObjectURL(blob);const a=mk("a");a.href=url;a.download="gold-for-the-grave-session.json";a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);});
setInterval(()=>{const updated=C.expire(state);if(updated!==state){state=updated;save();}else clock();},250);
window.addEventListener("storage",e=>{if(e.key===C.KEY&&store){state=C.load(store);draw();}});
save();
