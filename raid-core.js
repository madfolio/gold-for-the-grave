/* The mission's local, deterministic state machine. No network or dependencies. */
(function(root,factory){
  const api=factory();
  if(typeof module==="object"&&module.exports) module.exports=api;
  if(root) root.RaidCore=api;
})(typeof globalThis!=="undefined"?globalThis:this,function(){
  "use strict";
  const KEY="gold-for-the-grave.raid.v1";
  const PHASES=[
    {title:"The landing",short:"Landing",cue:"The bells are being readied. Your captain points uphill from the fishing quay. Through the gate, steal the carriage.",effect:"All six chests start in the carriage. The enemy flagship is moored."},
    {title:"The carriage departs",short:"Convoy leaves",cue:"A horn sounds from above. Iron wheels hammer the cobbles. The gold is on the move.",effect:"If still at the vault and unimpeded, the carriage moves onto Crown Road."},
    {title:"Chain Bridge",short:"At the bridge",cue:"The city bells answer each other. The carriage is reaching the bridge. You must keep moving.",effect:"If unimpeded on the road, the carriage reaches the bridge. Optional one small pressure wave."},
    {title:"King's Quay",short:"At the quay",cue:"The harbour captain raises a black lantern. Dock crews gather at the gangplank.",effect:"If moving, the carriage reaches King's Quay."},
    {title:"Load the flagship",short:"Loading",cue:"A shout from the harbour: Load the king's gold! The tide is falling.",effect:"If the carriage is at the quay and the enemy loading crew is unimpeded, remaining enemy cargo transfers aboard the Widow's Crown. Optional one small wave."},
    {title:"Cast off",short:"Enemy ship casts off",cue:"The black ship's sails rise. The last boats are leaving the quay.",effect:"If the enemy ship is still moored and unimpeded, it casts off into the inner channel. Skiff chase is now available."},
    {title:"The Year-Turn Bell",short:"Midnight",cue:"The bell strikes twelve. The water is falling over the harbour bar. Both ships must sail now.",effect:"End the raid. Count chests aboard Red Kite or the successfully sailed captured flagship. Resolve stranded heroes."}
  ];
  const LOCATIONS=[
    ["carriage","Carriage"],
    ["defender-quay","King's Quay"],
    ["defender-ship","Widow's Crown"],
    ["party","Party custody"],
    ["red-kite","Red Kite — secured"],
    ["sailed-flagship","Widow’s Crown — sailed / secured"],
    ["lost","Lost"]
  ];
  const CONVOY=[
    ["vault","Waiting at Crown Vault"],["road","On Crown Road"],["bridge","At Chain Bridge"],["quay","At King's Quay"],["halted","Halted"],["captured","Captured by party"],["returning","Returning to Fishing Quay"],["fishing-quay","At Fishing Quay"],["unloaded","Unloaded"]
  ];
  const SHIPS=[
    ["moored","Moored"],["boarded","Contested / boarded"],["underway","Underway in channel"],["captured","Captured — not yet sailed"],["disabled","Disabled"],["escaped","Sailed under raider control"]
  ];
  const SCENES={
    cover:{title:"Skallhaven",image:"assets/cover.webp",alt:"Fortified pirate city and ships at dusk"},
    geography:{title:"Skallhaven — geographic chart",image:"assets/maps/skallhaven.jpg",alt:"The disused Fishing Quay two miles west of King’s Quay, connected by the carriage road across Skallhaven",cue:"The Red Kite landed here, two miles from the king’s ship.",tactic:"Follow the road to the vault; return with the carriage or capture and sail the flagship."},
    gate:{title:"Saltbreak Gate",image:"assets/scenes/gate.webp",alt:"The harbour landing and undead gate guards",cue:"Get through the arch and run uphill. The vault is on Crown Road.",tactic:"Lever opens gate; barrels can be rolled. Bypass remaining enemies."},
    vault:{title:"Crown Vault",image:"assets/scenes/vault.webp",alt:"Iron-bound gold chests on a carriage in the treasury yard",cue:"The carriage is the prize. The brake, driver and road are visible.",tactic:"If already departed, run a rear guard at most. DC 12 brake or two cooperating heroes."},
    bridge:{title:"Chain Bridge",image:"assets/scenes/bridge.webp",alt:"A treasury carriage crossing a stone bridge beside a chain-wielding undead",cue:"Catch the carriage if here; the stairs bypass the brute if on foot.",tactic:"Carriage moves 20 feet at end of defender round unless stopped. The market steps are obvious."},
    quay:{title:"King's Quay",image:"assets/scenes/quay.webp",alt:"Undead dockworkers carrying gold to the royal pirate flagship",cue:"Reload the stolen carriage for the two-mile return or capture the flagship.",tactic:"Handcart takes 3 chests. Crane can move 1–3 chests in a cooperative action."},
    king:{title:"The Widow's Crown",image:"assets/scenes/king.webp",alt:"Vargan Salt-Crowned guarding his ship and treasury",cue:"Reload the carriage or take command and sail this ship. The king does not have to die.",tactic:"Same foes as the quay, with remaining HP. Gangplank if moored; after casting off, two successful DC 12 skiff checks. To sail: DC 12 each for moorings, sails, helm (moorings already done if underway)."},
    extraction:{title:"The last bell",image:"assets/scenes/extraction.webp",alt:"The friendly sailing ship departing the harbour at midnight",cue:"Decide now: one last cargo transfer, sailing action, or leave safely. Count secured chests on either escaping ship.",tactic:"At zero, resolve the declared action then leave. If all intended party are safe, allow early departure."}
  };
  const ENEMIES={
    deckhand:{name:"Drowned Deckhand",ac:11,hp:7,attack:"+4 · 5 slashing",note:"One hook attack; no regeneration."},
    rigger:{name:"Drowned Rigger",ac:12,hp:12,attack:"+4 · 5 piercing",note:"Climb 20; adjacent ally allows prone save DC 12 STR."},
    guard:{name:"Tide Guard",ac:14,hp:22,attack:"+5 · 7 slashing",note:"Shieldmate reaction: reduce damage to adjacent ally by 3."},
    hauler:{name:"Chain Hauler",ac:13,hp:40,attack:"+5 · 8 bludgeoning",note:"Reach 10; pull DC 13 STR. Two-target sweep once."},
    harpooner:{name:"Salt Harpooner",ac:12,hp:14,attack:"+4 · 6 piercing",note:"Range 30/60 or melee."},
    kirsa:{name:"Kirsa Ledgerbones",ac:14,hp:35,attack:"+5 · 7 slashing",note:"Action instead of attack: up to two minions move + reaction attack."},
    king:{name:"Vargan Salt-Crowned",ac:15,hp:70,attack:"+6 · 8 slashing ×2",note:"Half HP once: up to 2 deckhands, or crew falters. Sabre/lash options."}
  };
  const HERO_HP={runa:40,edric:31,fen:31,iona:36,siv:27,torren:36};
  const clone=o=>JSON.parse(JSON.stringify(o));
  const clamp=(n,min,max)=>Math.max(min,Math.min(max,n));
  const id=()=>Math.random().toString(36).slice(2,10);
  function newState(minutes=120,partySize=4){
    const durationMs=clamp(Number(minutes)||120,30,240)*60000;
    const size=clamp(Math.round(Number(partySize)||4),3,6);
    return {version:1,status:"ready",durationMs,remainingMs:durationMs,deadline:null,fixedDeadline:null,midnightMode:false,partySize:size,
      ack:[],convoy:"vault",ship:"moored",boxes:Array.from({length:6},(_,i)=>({id:i+1,location:"carriage"})),
      scene:"gate",publicScene:"cover",notes:"",enemies:[],rosterKey:null,party:Object.entries(HERO_HP).map(([key,hp],i)=>({key,hp,max:hp,active:i<size})),
      log:[],reservesUsed:0,reserveScenes:[],reserveAlarms:[],bossPulse:false};
  }
  function validState(s){
    return !!s&&s.version===1&&["ready","running","paused","expired","complete"].includes(s.status)&&
      Number.isFinite(s.durationMs)&&s.durationMs>0&&Number.isFinite(s.remainingMs)&&
      (s.status!=="running"||Number.isFinite(s.deadline))&&Array.isArray(s.boxes)&&s.boxes.length===6&&
      s.boxes.every((b,i)=>b.id===i+1&&LOCATIONS.some(l=>l[0]===b.location))&&Array.isArray(s.ack)&&
      Array.isArray(s.party)&&Array.isArray(s.enemies)&&Array.isArray(s.log)&&Array.isArray(s.reserveScenes);
  }
  function load(storage){
    try{const s=JSON.parse(storage.getItem(KEY));return validState(s)?s:newState();}catch(_){return newState();}
  }
  function save(storage,s){try{storage.setItem(KEY,JSON.stringify(s));return true;}catch(_){return false;}}
  function remaining(s,now=Date.now()){
    if(s.status==="running")return clamp(s.deadline-now,0,s.durationMs);
    if(s.status==="paused"&&s.midnightMode&&Number.isFinite(s.fixedDeadline))return clamp(s.fixedDeadline-now,0,s.durationMs);
    return clamp(s.remainingMs,0,s.durationMs);
  }
  function phase(s,now=Date.now()){
    return clamp(Math.floor(((s.durationMs-remaining(s,now))*6)/s.durationMs+1e-9),0,6);
  }
  function threshold(s,i){return s.durationMs*(6-i)/6;}
  function format(ms){
    const total=Math.max(0,Math.ceil(ms/1000));
    const h=Math.floor(total/3600),m=Math.floor(total%3600/60),sec=total%60;
    return [h,m,sec].map(n=>String(n).padStart(2,"0")).join(":");
  }
  function midnightWindow(now=Date.now()){
    const next=new Date(now);next.setHours(24,0,0,0);
    const duration=next.getTime()-now;
    return {deadline:next.getTime(),duration,available:duration>=45*60000&&duration<=180*60000};
  }
  function addLog(s,message,now=Date.now()){
    s.log=[{time:now,message},...s.log].slice(0,100);
    return s;
  }
  function setDuration(s,minutes,midnightMode=false){
    if(s.status!=="ready")return s;
    const t=clone(s),n=Number(minutes);
    if(!Number.isFinite(n)||n<30||n>240)throw new Error("Choose 30–240 minutes.");
    t.durationMs=n*60000;t.remainingMs=t.durationMs;t.midnightMode=!!midnightMode;return t;
  }
  function start(s,now=Date.now()){
    if(s.status!=="ready"&&s.status!=="paused")return s;
    const t=clone(s);
    if(s.status==="ready"&&s.midnightMode){
      const midnight=midnightWindow(now);
      if(!midnight.available)throw new Error("Choose local-midnight mode only when 45–180 minutes remain.");
      t.durationMs=midnight.duration;t.remainingMs=midnight.duration;t.fixedDeadline=midnight.deadline;
    }
    if(t.midnightMode&&Number.isFinite(t.fixedDeadline)){t.deadline=t.fixedDeadline;if(t.deadline<=now){t.status="expired";t.remainingMs=0;t.deadline=null;return addLog(t,"Midnight: deadline reached.",now);}}else t.deadline=now+t.remainingMs;t.status="running";
    return addLog(t,s.status==="paused"?"Clock resumed.":"Raid begun.",now);
  }
  function pause(s,now=Date.now()){
    if(s.status!=="running")return s;
    const t=clone(s);t.remainingMs=remaining(s,now);t.deadline=null;t.status=t.remainingMs===0?"expired":"paused";
    return addLog(t,t.status==="expired"?"Midnight: deadline reached.":"Clock paused.",now);
  }
  function expire(s,now=Date.now()){
    if(s.status==="running"&&remaining(s,now)===0)return pause(s,now);
    if(s.status==="paused"&&s.midnightMode&&remaining(s,now)===0){const t=clone(s);t.status="expired";t.remainingMs=0;t.deadline=null;return addLog(t,"Midnight: deadline reached.",now);}
    return s;
  }
  function complete(s,now=Date.now()){
    if(!["running","paused"].includes(s.status))return s;
    if(remaining(s,now)===0)return expire(s,now);
    const t=clone(s);t.remainingMs=remaining(s,now);t.status="complete";t.deadline=null;
    return addLog(t,"Raid ended early; raiders depart.",now);
  }
  function pending(s,now=Date.now()){
    if(s.status==="complete")return [];
    return Array.from({length:phase(s,now)},(_,i)=>i+1).filter(i=>!s.ack.some(a=>a.index===i));
  }
  // Applying an alarm is a DM choice. No movement happens merely because the real clock crosses a threshold.
  // If a scripted move has been prevented (captured / halted / contested / disabled), it is preserved.
  function acknowledge(s,i,apply,now=Date.now()){
    const p=pending(s,now);
    if(!p.includes(i))return s;
    if(i!==p[0])throw new Error("Resolve earlier alarms first.");
    const t=clone(s),before=t.convoy+"|"+t.ship;
    const beforeCargo=t.boxes.map(b=>b.location).join(",");
    if(apply){
      switch(i){
        case 1: if(t.convoy==="vault")t.convoy="road";break;
        case 2: if(t.convoy==="road")t.convoy="bridge";break;
        case 3: if(t.convoy==="bridge"||t.convoy==="road")t.convoy="quay";break;
        case 4:
          if(t.ship==="moored"){
            t.boxes=t.boxes.map(b=>b.location==="defender-quay"||(t.convoy==="quay"&&b.location==="carriage")?{...b,location:"defender-ship"}:b);
            if(t.convoy==="quay")t.convoy="unloaded";
          }
          break;
        case 5: if(t.ship==="moored")t.ship="underway";break;
        default:break;
      }
    }
    t.ack.push({index:i,applied:!!apply,at:now});
    const changed=before!==t.convoy+"|"+t.ship||beforeCargo!==t.boxes.map(b=>b.location).join(",");
    return addLog(t,PHASES[i].title+(apply?(changed?" — default movement applied.":" — no eligible default movement."):" — manually handled."),now);
  }
  function setBox(s,boxId,location,now=Date.now()){
    if(!LOCATIONS.some(l=>l[0]===location)||!s.boxes.some(b=>b.id===boxId))return s;
    if(location==="sailed-flagship"&&s.ship!=="escaped")throw new Error("Confirm the captured flagship has sailed first.");
    const t=clone(s),b=t.boxes.find(x=>x.id===boxId);
    if(b.location===location)return s;
    b.location=location;
    return addLog(t,"Chest "+boxId+" → "+LOCATIONS.find(l=>l[0]===location)[1],now);
  }
  function bulkBoxes(s,from,to,now=Date.now()){
    if(from===to||!LOCATIONS.some(l=>l[0]===to))return s;
    if(to==="sailed-flagship"&&s.ship!=="escaped")throw new Error("Confirm the captured flagship has sailed first.");
    const t=clone(s);let n=0;
    t.boxes=t.boxes.map(b=>b.location===from?(n++,{...b,location:to}):b);
    return n?addLog(t,n+" chest"+(n!==1?"s":"")+" moved to "+LOCATIONS.find(l=>l[0]===to)[1],now):s;
  }
  function cargoSummary(s){
    const convoy=CONVOY.find(x=>x[0]===s.convoy)?.[1]||s.convoy;
    const ship=SHIPS.find(x=>x[0]===s.ship)?.[1]||s.ship;
    return LOCATIONS.map(([key,label])=>{
      const count=s.boxes.filter(b=>b.location===key).length;
      const detail=key==="carriage"?"Carriage ("+convoy+")":key==="defender-ship"?"Widow's Crown ("+ship+")":label;
      return {key,count,label:detail};
    }).filter(x=>x.count>0);
  }
  function alarmCue(s,i){
    const original=PHASES[i]?.cue||"";
    // These are conditional read-aloud prompts, not extra world-state transitions.
    if(i===1&&s.convoy!=="vault")return "A horn sounds for the convoy. Your interference has changed its departure; the carriage does not move unless its way is clear.";
    if(i===2&&s.convoy!=="road")return "The city bells answer each other, signalling the planned bridge crossing. Keep track of the carriage where it really is.";
    if(i===3&&!["road","bridge"].includes(s.convoy))return "A black lantern signals the convoy's expected arrival. The dock crew gathers, but the gold stays where you have left it.";
    if(i===4&&(s.ship!=="moored"||!s.boxes.some(b=>b.location==="defender-quay"||(s.convoy==="quay"&&b.location==="carriage"))))return "The order goes out to load the gold. Your actions have disrupted the evacuation; the defenders can load only what they still control.";
    if(i===5&&s.ship!=="moored")return "The last tide is turning. The black ship is "+(s.ship==="underway"?"already underway":s.ship==="boarded"?"still contested":s.ship==="captured"?"in your hands":s.ship==="escaped"?"already sailed under your command":"unable to sail")+". Both ships must sail by midnight.";
    return original;
  }
  function secured(location){return location==="red-kite"||location==="sailed-flagship";}
  function recovered(s){return s.boxes.filter(b=>secured(b.location)).length;}
  // The DM confirms the actual departure only after the three seamanship tasks.
  // At expiry, the DM may explicitly confirm one action declared before zero.
  function secureFlagship(s,now=Date.now(),lastDeclared=false){
    if(s.ship!=="captured"||!["running","paused","expired"].includes(s.status))return s;
    if(remaining(s,now)===0&&!lastDeclared)return s;
    const t=clone(s);t.ship="escaped";
    t.boxes=t.boxes.map(b=>b.location==="defender-ship"?{...b,location:"sailed-flagship"}:b);
    return addLog(t,"Captured Widow’s Crown sailed: on-board chests secured.",now);
  }
  function pay(s){const n=recovered(s);return 30*n+(n===6?100:0);}
  function hpFor(type,size){
    if(type==="kirsa")return size===3?27:size===6?44:35;
    if(type==="hauler")return size===3?30:size===6?48:40;
    if(type==="king")return size===3?55:size===6?85:70;
    return ENEMIES[type].hp;
  }
  function roster(scene,size,hard=false){
    const n=clamp(Math.round(size),3,6),army=[];
    const add=(type,count)=>{for(let i=0;i<count;i++)army.push(type);};
    switch(scene){
      case "gate": add("deckhand",n);add("guard",1);break;
      case "vault":add("deckhand",n);add("kirsa",1);break;
      case "bridge":add("deckhand",n===3?2:n===4?3:4);add("hauler",1);break;
      case "quay":case "king":add("deckhand",n-1);add("king",1);break;
      case "rear":add("deckhand",n===3?1:n===6?3:2);break;
      default:break;
    }
    if(hard&&n>=4&&scene!=="rear"){const i=army.indexOf("deckhand");if(i>=0)army.splice(i,1);}
    return army.map((type,i)=>({id:id(),type,name:ENEMIES[type].name+" "+(army.filter(t=>t===type).length>1?army.slice(0,i+1).filter(t=>t===type).length:""),
      hp:hpFor(type,hard&&["king","kirsa","hauler"].includes(type)?Math.max(3,n-1):n),
      max:hpFor(type,hard&&["king","kirsa","hauler"].includes(type)?Math.max(3,n-1):n)}));
  }
  function addEnemy(s,type,count=1,maxOverride=null){
    if(!ENEMIES[type])return s;
    const t=clone(s);
    for(let i=0;i<count;i++){
      const hp=maxOverride||hpFor(type,t.partySize);
      t.enemies.push({id:id(),type,name:ENEMIES[type].name+" "+(t.enemies.filter(e=>e.type===type).length+1),hp,max:hp});
    }
    return t;
  }
  function reserve(s,scene,now=Date.now()){
    if(!["running","paused"].includes(s.status)||phase(s,now)>=6)return s;
    const alarm=phase(s,now)>=4?4:phase(s,now)>=2?2:null;
    if(alarm===null||(s.reserveAlarms||[]).includes(alarm)||s.reservesUsed>=2||s.reserveScenes.includes(scene)||!["gate","vault","bridge","quay","king"].includes(scene))return s;
    const n=s.partySize===3?1:s.partySize===6?3:2;
    const key=scene==="king"?"quay":scene;
    if(s.reserveScenes.includes(key))return s;
    const t=addEnemy(s,"deckhand",n);
    t.reservesUsed++;t.reserveScenes.push(key);t.reserveAlarms=[...(t.reserveAlarms||[]),alarm];
    return addLog(t,"Pressure reserve: "+n+" deckhand(s) in "+SCENES[scene].title+".",now);
  }
  return {KEY,PHASES,LOCATIONS,CONVOY,SHIPS,SCENES,ENEMIES,HERO_HP,newState,validState,load,save,clone,clamp,id,remaining,phase,threshold,format,midnightWindow,addLog,setDuration,start,pause,expire,complete,pending,acknowledge,setBox,bulkBoxes,cargoSummary,alarmCue,secured,recovered,secureFlagship,pay,hpFor,roster,addEnemy,reserve};
});
