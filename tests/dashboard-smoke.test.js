// Lightweight DOM smoke test. Exercises the real DM script without a browser dependency.
// This does not replace visual or cross-browser testing.
const test=require("node:test");
const assert=require("node:assert/strict");
const fs=require("node:fs");
const path=require("node:path");
const vm=require("node:vm");
const root=path.join(__dirname,"..");
const read=f=>fs.readFileSync(path.join(root,f),"utf8");

class Element{
 constructor(tag="div",id=""){this.tagName=tag;this.id=id;this.children=[];this.style={};this.value="";this.textContent="";this.listeners={};this.hidden=false;this.disabled=false;this.checked=false;this.className="";this.dataset={};this.classList={toggle:(cls,on)=>{const a=new Set(this.className.split(" ").filter(Boolean));on?a.add(cls):a.delete(cls);this.className=[...a].join(" ");}};}
 setAttribute(k,v){this[k]=String(v);}
 append(...children){this.children.push(...children);}
 replaceChildren(...children){this.children=children;if(this.tagName==="select"&&children.length&&!children.some(x=>x.value===this.value))this.value=children[0].value;}
 addEventListener(event,fn){(this.listeners[event]??=[]).push(fn);}
 dispatch(event,extra={}){const e={target:this,...extra};for(const fn of this.listeners[event]||[])fn(e);if(typeof this["on"+event]==="function")this["on"+event](e);}
 click(){if(!this.disabled)this.dispatch("click");}
 focus(){}
}
function harness(){
 const html=read("dm/index.html"),elements=new Map(),storage=new Map(),timers=[];
 for(const m of html.matchAll(/<([a-z][a-z0-9-]*)\b[^>]*\bid="([^"]+)"[^>]*>/gi)){
  if(!elements.has(m[2]))elements.set(m[2],new Element(m[1],m[2]));
 }
 const search=(el,id)=>{if(!el||typeof el!=="object")return null;if(el.id===id)return el;for(const child of el.children||[]){const hit=search(child,id);if(hit)return hit;}return null;};
 const get=id=>elements.get(id)||[...elements.values()].map(el=>search(el,id)).find(Boolean)||null;
 const document={getElementById:get,createElement:tag=>new Element(tag),createTextNode:text=>({textContent:text}),activeElement:null};
 const localStorage={getItem:k=>storage.get(k)||null,setItem:(k,v)=>storage.set(k,v)};
 let now=1700000000000;
 class FakeDate extends Date{static now(){return now;}}
 const context=vm.createContext({document,localStorage,Date:FakeDate,console,confirm:()=>true,window:{addEventListener(){}},setInterval(fn){timers.push(fn);},setTimeout(){},Blob:class{},URL:{},Math});
 for(const f of ["raid-core.js","players/heroes.js","dm/dm.js"])vm.runInContext(read(f),context,{filename:f});
 const state=()=>JSON.parse(storage.get("gold-for-the-grave.raid.v1"));
 const change=(id,val)=>{const el=get(id);el.value=val;el.dispatch("change");};
 return {$:get,state,change,tick(minutes){now+=minutes*60000;for(const fn of timers)fn();}};
}
test("DM panel boots and performs complete key play-day sequence",()=>{
 const h=harness(),$=h.$;
 assert.equal($("timer").textContent,"02:00:00");
 assert.equal($("storage-warning").hidden,true);
 assert.equal($("live-alarm").hidden,true);
 assert.match($("live-gold").textContent,/6 chests.*Carriage/);
 assert.equal($("reserve").disabled,true);
 $("start").click();assert.equal(h.state().status,"running");
 h.tick(20);assert.equal($("timer").textContent,"01:40:00");
 assert.equal($("live-alarm").hidden,false);
 assert.match($("live-alarm-title").textContent,/carriage departs/);
 $("live-apply").click();assert.equal(h.state().convoy,"road");
 h.change("convoy","captured");h.change("chest-1","party");
 h.tick(20);assert.match($("live-alarm-cue").textContent,/planned bridge crossing/);
 $("live-apply").click();assert.equal(h.state().convoy,"captured");
 h.change("chest-1","red-kite");assert.match($("live-gold").textContent,/1 chest.*Red Kite/);
 h.change("scene","king");$("reveal").click();assert.equal(h.state().publicScene,"king");
 h.change("roster-select","quay");$("load-roster").click();
 assert.equal(h.state().enemies.length,4);
 assert.equal(h.state().enemies[0].hp,7);
 $("enemy-amount").value="5";
 $("enemies").children[0].children[1].children[0].click();
 assert.equal(h.state().enemies[0].hp,2);
 $("notes").value="Carriage captured";$("notes").dispatch("input");
 assert.equal(h.state().notes,"Carriage captured");
 $("pause").click();assert.equal(h.state().status,"paused");h.tick(20);
 assert.equal($("timer").textContent,"01:20:00");
 $("start").click();$("finish").click();assert.equal(h.state().status,"complete");
 assert.equal($("reserve").disabled,true);assert.equal($("live-alarm").hidden,true);
});
test("DM panel shows pending final alarm on zero without new pressure wave",()=>{
 const h=harness(),$=h.$; $("start").click();h.tick(120);
 assert.equal(h.state().status,"expired");assert.equal($("timer").textContent,"00:00:00");
 assert.equal($("reserve").disabled,true);
 for(let i=0;i<6;i++)$("live-manual").click();
 assert.equal(h.state().ack.length,6);assert.equal($("live-alarm").hidden,true);
});

test("captured flagship cargo is only secured when the DM confirms sailing",()=>{
 const h=harness(),$=h.$; $("start").click();
 h.change("chest-1","defender-ship");h.change("ship","captured");
 assert.equal($("recovered").textContent,0);assert.equal($("sail-flagship").disabled,false);
 $("sail-flagship").click();assert.equal(h.state().ship,"escaped");assert.equal($("recovered").textContent,1);
 assert.equal(h.state().boxes[0].location,"sailed-flagship");assert.equal($("sail-flagship").disabled,true);
});
