import { firebaseConfig, USE_FIREBASE } from "./firebase-config.js";

let firebase = null;
let auth = null;
let db = null;
let user = null;

const $ = (id) => document.getElementById(id);
const state = {
  name: "Farmer",
  gold: 100,
  eggs: 0,
  wheat: 3,
  gems: 0,
  chickens: 2,
  day: 1,
  x: 480,
  y: 300,
  onlinePlayers: {},
  pets: [
    { id:"ember_chick", name:"Ember Chick", level:5, hp:44, shiny:false, affection:20 },
    { id:"brown_chick", name:"Brown Chick", level:2, hp:35, shiny:false, affection:8 }
  ],
  farm: { coopLevel:1, crops:3, cleanliness:80, feed:5 },
  partner: null,
  log: []
};

const monsters = await fetch("./monsters.json").then(r=>r.json());

async function initFirebase(){
  if(!USE_FIREBASE) return false;
  const appMod = await import("https://www.gstatic.com/firebasejs/10.12.5/firebase-app.js");
  const authMod = await import("https://www.gstatic.com/firebasejs/10.12.5/firebase-auth.js");
  const fsMod = await import("https://www.gstatic.com/firebasejs/10.12.5/firebase-firestore.js");
  firebase = { appMod, authMod, fsMod };
  const app = appMod.initializeApp(firebaseConfig);
  auth = authMod.getAuth(app);
  db = fsMod.getFirestore(app);
  return true;
}

function saveLocal(){ localStorage.setItem("farmmon_zero_save", JSON.stringify(state)); }
function loadLocal(){
  const raw = localStorage.getItem("farmmon_zero_save");
  if(raw){ try{ Object.assign(state, JSON.parse(raw)); }catch{} }
}

async function cloudSave(){
  saveLocal();
  if(!db || !user) return log("Saved locally. Add Firebase config for cloud save.");
  const { doc, setDoc, serverTimestamp } = firebase.fsMod;
  await setDoc(doc(db,"players",user.uid), {...state, updatedAt: serverTimestamp()});
  log("Cloud save complete.");
}

async function cloudLoad(){
  if(!db || !user) return;
  const { doc, getDoc } = firebase.fsMod;
  const snap = await getDoc(doc(db,"players",user.uid));
  if(snap.exists()) Object.assign(state, snap.data());
}

async function updatePresence(){
  if(!db || !user) return;
  const { doc, setDoc, serverTimestamp } = firebase.fsMod;
  await setDoc(doc(db,"presence",user.uid), {name:state.name,x:state.x,y:state.y,t:serverTimestamp()}, {merge:true});
}

async function listenPresence(){
  if(!db) return;
  const { collection, onSnapshot } = firebase.fsMod;
  onSnapshot(collection(db,"presence"), snap=>{
    state.onlinePlayers = {};
    snap.forEach(d=>{
      const p = d.data();
      if(d.id !== user?.uid) state.onlinePlayers[d.id] = p;
    });
    renderPlayers();
  });
}

function log(text){
  state.log.unshift(text);
  state.log = state.log.slice(0,10);
  renderTab(currentTab);
}

function updateHUD(){
  $("playerName").textContent = state.name;
  $("gold").textContent = state.gold;
  $("eggs").textContent = state.eggs;
  $("wheat").textContent = state.wheat;
  $("gems").textContent = state.gems;
}

function drawMap(){
  const canvas = $("map");
  const ctx = canvas.getContext("2d");
  ctx.clearRect(0,0,canvas.width,canvas.height);
  ctx.fillStyle = "#82cf73"; ctx.fillRect(0,0,960,600);
  for(let i=0;i<80;i++){ ctx.fillStyle = i%2?"#62ad58":"#8bd77e"; ctx.fillRect((i*73)%960,(i*41)%600,3,3); }
  ctx.fillStyle = "#b57a43"; ctx.fillRect(80,95,180,120);
  ctx.strokeStyle = "#6b3b1d"; ctx.lineWidth=5; ctx.strokeRect(80,95,180,120);
  ctx.fillStyle="#271407"; ctx.font="18px Arial"; ctx.fillText("Chicken Coop",105,85);

  ctx.fillStyle="#5aad5f"; ctx.fillRect(360,100,260,160);
  ctx.strokeStyle="#315a34"; ctx.strokeRect(360,100,260,160);
  ctx.fillStyle="#1d351f"; ctx.fillText("Farm Plots",430,90);
  for(let x=385;x<600;x+=45){ for(let y=125;y<245;y+=38){ ctx.fillStyle="#8b5a2b"; ctx.fillRect(x,y,34,26); ctx.fillStyle="#4caf50"; ctx.fillRect(x+7,y+5,20,12); }}

  ctx.fillStyle="#4aa3d9"; ctx.beginPath(); ctx.ellipse(760,360,125,80,0,0,Math.PI*2); ctx.fill();
  ctx.fillStyle="#0b3857"; ctx.fillText("Crystal Lake",700,265);

  ctx.fillStyle="#244c2d"; ctx.fillRect(0,450,960,150);
  ctx.fillStyle="#fff"; ctx.font="14px Arial"; ctx.fillText("Forest zone: press Battle to encounter monsters",20,480);

  ctx.fillStyle="#ffd166"; ctx.beginPath(); ctx.arc(state.x,state.y,16,0,Math.PI*2); ctx.fill();
  ctx.strokeStyle="#19331f"; ctx.lineWidth=4; ctx.stroke();
  ctx.fillStyle="#000"; ctx.font="20px Arial"; ctx.fillText("🙂",state.x-10,state.y+7);
}

function renderPlayers(){
  const layer = $("playersLayer");
  layer.innerHTML = "";
  const rect = $("map").getBoundingClientRect();
  const sx = rect.width/960, sy = rect.height/600;
  Object.values(state.onlinePlayers).forEach(p=>{
    const div = document.createElement("div");
    div.className = "playerDot";
    div.style.left = `${p.x*sx}px`;
    div.style.top = `${p.y*sy}px`;
    div.innerHTML = `<div class="avatar">🧑</div><div>${p.name||"Farmer"}</div>`;
    layer.appendChild(div);
  });
}

let currentTab = "farm";
function renderTab(tab="farm"){
  currentTab = tab;
  const el = $("tabContent");
  if(tab==="farm"){
    el.innerHTML = `
      <div class="card"><h3>Chicken Ranch</h3>
        <div class="row"><span>Chickens</span><b>${state.chickens}</b></div>
        <div class="row"><span>Feed</span><b>${state.farm.feed}</b></div>
        <div class="row"><span>Cleanliness</span><b>${state.farm.cleanliness}%</b></div>
        <button onclick="gameAction('feed')">Feed Chickens</button>
        <button onclick="gameAction('clean')">Clean Coop</button>
        <button onclick="gameAction('collectEggs')">Collect Eggs</button>
      </div>
      <div class="card"><h3>Crops</h3>
        <p>Grow wheat to craft chicken feed.</p>
        <button onclick="gameAction('harvest')">Harvest Wheat</button>
        <button onclick="gameAction('craftFeed')">Craft Feed</button>
      </div>
      ${logHtml()}
    `;
  }
  if(tab==="pets"){
    el.innerHTML = `<div class="card"><h3>Pet Team</h3><div class="grid">${
      state.pets.map(p=>`<div class="pet"><b>${p.shiny?"✨ ":""}${p.name}</b><br>Lv.${p.level} ❤️${p.hp}<br>Bond ${p.affection}</div>`).join("")
    }</div><button onclick="gameAction('hatch')">Hatch Mystery Egg</button></div>
    <div class="card"><h3>Dex Progress</h3><p>${state.pets.length} / 30 discovered in this free alpha.</p></div>`;
  }
  if(tab==="battle"){
    const wild = monsters[Math.floor(Math.random()*monsters.length)];
    el.innerHTML = `<div class="card"><h3>Wild Encounter</h3>
      <p>A wild <b>${wild.name}</b> may appear in the forest.</p>
      <p>Type: ${wild.type} • ${wild.rarity}</p>
      <button onclick="gameAction('battle')">Start Turn Battle</button>
      <button onclick="gameAction('capture')">Try Capture</button>
    </div>
    <div class="card"><h3>Skill FX</h3><p>Fire, lightning, ice, light and dark skills use screen shake, particles and sound placeholders.</p></div>
    ${logHtml()}`;
  }
  if(tab==="social"){
    el.innerHTML = `<div class="card"><h3>Online Social</h3>
      <p>Players online nearby: ${Object.keys(state.onlinePlayers).length}</p>
      <input id="chatInput" placeholder="Say something..." />
      <button onclick="gameAction('chat')">Send Chat</button>
      <button onclick="gameAction('leaderboard')">Update Leaderboard</button>
    </div>${logHtml()}`;
  }
  if(tab==="love"){
    el.innerHTML = `<div class="card"><h3>Love & Marriage</h3>
      <p>Partner: <b>${state.partner || "None"}</b></p>
      <input id="partnerInput" placeholder="Partner name" />
      <button onclick="gameAction('propose')">Propose</button>
      <button onclick="gameAction('wedding')">Hold Wedding</button>
      <p>Marriage gives a cozy farm bonus and shared-home roleplay.</p>
    </div>${logHtml()}`;
  }
  updateHUD();
}

function logHtml(){
  return `<div class="card"><h3>Log</h3><div class="log">${state.log.map(x=>`<div>• ${x}</div>`).join("")}</div></div>`;
}

function playTone(type="click"){
  if(soundMuted) return;
  const ac = new (window.AudioContext||window.webkitAudioContext)();
  const o = ac.createOscillator(), g = ac.createGain();
  o.type = type==="battle" ? "sawtooth" : "sine";
  o.frequency.value = type==="battle" ? 160 : type==="magic" ? 620 : 360;
  g.gain.value = .04;
  o.connect(g); g.connect(ac.destination); o.start();
  setTimeout(()=>{o.stop(); ac.close();}, type==="battle"?220:90);
}

window.gameAction = async (action)=>{
  playTone(action==="battle"?"battle":"click");
  if(action==="feed"){
    if(state.farm.feed<=0) return log("No feed left. Craft feed from wheat.");
    state.farm.feed--; state.farm.cleanliness = Math.max(0,state.farm.cleanliness-4);
    state.pets.forEach(p=>p.affection+=2);
    log("Chickens happily ate their feed. Bond +2.");
  }
  if(action==="clean"){ state.farm.cleanliness=100; log("The coop is sparkling clean."); }
  if(action==="collectEggs"){
    const gain = Math.max(1, Math.floor(state.chickens*(state.farm.cleanliness/50)));
    state.eggs += gain; state.gold += gain*3;
    log(`Collected ${gain} eggs and earned ${gain*3} gold.`);
  }
  if(action==="harvest"){ state.wheat += 2 + Math.floor(Math.random()*3); log("Harvested fresh wheat."); }
  if(action==="craftFeed"){
    if(state.wheat<2) return log("Need 2 wheat.");
    state.wheat-=2; state.farm.feed+=3; log("Crafted 3 chicken feed.");
  }
  if(action==="hatch"){
    if(state.eggs<3) return log("Need 3 eggs to hatch.");
    state.eggs-=3;
    const m = monsters[Math.floor(Math.random()*monsters.length)];
    const shiny = Math.random()<0.03;
    state.pets.push({id:m.id,name:m.name,level:1,hp:35+Math.floor(Math.random()*40),shiny,affection:1});
    log(`${shiny?"✨ Shiny ":""}${m.name} hatched!`);
  }
  if(action==="battle"){
    const m = monsters[Math.floor(Math.random()*monsters.length)];
    const reward = 10 + Math.floor(Math.random()*25);
    state.gold += reward;
    playTone("battle");
    flash(`⚔ ${state.pets[0].name} used a flashy skill! Wild ${m.name} retreated. +${reward} gold`);
    log(`Won a turn battle against ${m.name}.`);
  }
  if(action==="capture"){
    const m = monsters[Math.floor(Math.random()*monsters.length)];
    const chance = m.rarity==="Common"?.7:m.rarity==="Rare"?.42:m.rarity==="Epic"?.18:m.rarity==="Legendary"?.05:.02;
    if(Math.random()<chance){
      state.pets.push({id:m.id,name:m.name,level:1,hp:40,shiny:Math.random()<0.02,affection:0});
      log(`Captured ${m.name}!`);
    } else log(`${m.name} broke free.`);
  }
  if(action==="chat"){
    const input = $("chatInput"); const text = input?.value?.trim();
    if(!text) return;
    log(`${state.name}: ${text}`);
    if(db && user){
      const { collection, addDoc, serverTimestamp } = firebase.fsMod;
      await addDoc(collection(db,"chat"), {name:state.name,text,createdAt:serverTimestamp()});
    }
    input.value="";
  }
  if(action==="leaderboard"){
    if(db && user){
      const { doc, setDoc } = firebase.fsMod;
      await setDoc(doc(db,"leaderboard",user.uid), {name:state.name,score:state.gold+state.eggs*5+petsPower(), pets:state.pets.length});
      log("Leaderboard updated.");
    } else log("Leaderboard works after Firebase config is enabled.");
  }
  if(action==="propose"){
    const v = $("partnerInput")?.value?.trim();
    if(!v) return log("Enter a partner name.");
    state.partner = v; log(`You proposed to ${v}. Engagement started!`);
  }
  if(action==="wedding"){
    if(!state.partner) return log("You need a partner first.");
    state.gems += 1; flash(`💍 Wedding ceremony with ${state.partner}! Shared farm bonus unlocked.`);
    log("Wedding complete. You received 1 gem.");
  }
  await cloudSave();
  renderTab(currentTab);
};

function petsPower(){ return state.pets.reduce((a,p)=>a+p.level*10+p.hp,0); }

function flash(text){
  const div = document.createElement("div");
  div.textContent = text;
  div.style.cssText = "position:absolute;left:50%;top:35%;transform:translate(-50%,-50%);z-index:99;background:#000c;color:#fff;padding:18px;border-radius:18px;text-align:center;max-width:80%;font-weight:900";
  document.body.appendChild(div);
  setTimeout(()=>div.remove(),2200);
}

let soundMuted = false;

function move(dx,dy){
  state.x = Math.max(20,Math.min(940,state.x+dx));
  state.y = Math.max(30,Math.min(580,state.y+dy));
  drawMap(); updatePresence(); saveLocal();
}

function setupControls(){
  window.addEventListener("keydown",e=>{
    if(e.key==="ArrowUp"||e.key==="w") move(0,-18);
    if(e.key==="ArrowDown"||e.key==="s") move(0,18);
    if(e.key==="ArrowLeft"||e.key==="a") move(-18,0);
    if(e.key==="ArrowRight"||e.key==="d") move(18,0);
  });
  $("map").addEventListener("pointerdown",e=>{
    const rect = $("map").getBoundingClientRect();
    state.x = Math.round((e.clientX-rect.left)*960/rect.width);
    state.y = Math.round((e.clientY-rect.top)*600/rect.height);
    drawMap(); updatePresence(); saveLocal();
  });
  document.querySelectorAll("nav button").forEach(b=>b.onclick=()=>renderTab(b.dataset.tab));
  $("saveBtn").onclick = cloudSave;
  $("soundBtn").onclick = ()=>{ soundMuted=!soundMuted; $("soundBtn").textContent=soundMuted?"🔇 Sound":"🔊 Sound"; };
  $("shareBtn").onclick = async()=> {
    const url = location.href;
    if(navigator.share) await navigator.share({title:"Farmmon World Online",text:"Play my free online monster farm RPG!",url});
    else { await navigator.clipboard.writeText(url); log("Link copied."); }
  };
}

async function start(loginMode){
  state.name = $("nameInput").value.trim() || localStorage.getItem("farmmon_name") || "Farmer"+Math.floor(Math.random()*999);
  localStorage.setItem("farmmon_name", state.name);
  loadLocal(); state.name = localStorage.getItem("farmmon_name") || state.name;

  $("boot").classList.add("hidden");
  $("game").classList.remove("hidden");

  const firebaseReady = await initFirebase().catch(e=>{console.warn(e); return false;});
  if(firebaseReady){
    try{
      const { signInAnonymously, signInWithPopup, GoogleAuthProvider } = firebase.authMod;
      if(loginMode==="google"){
        user = (await signInWithPopup(auth,new GoogleAuthProvider())).user;
      } else user = (await signInAnonymously(auth)).user;
      $("cloudState").textContent = "Cloud online";
      await cloudLoad();
      await updatePresence();
      await listenPresence();
    }catch(e){
      console.warn(e); $("cloudState").textContent = "Local mode";
    }
  } else $("cloudState").textContent = "Local mode - paste Firebase config";

  drawMap(); renderPlayers(); setupControls(); renderTab("farm");
  setInterval(()=>{ updatePresence(); }, 5000);
  log("Welcome to the zero-cost alpha.");
}

$("guestBtn").onclick = ()=>start("guest");
$("googleBtn").onclick = ()=>start("google");
