
// Les Vrais Noobs • Multi‑page + mini‑jeux • by ChatGPT
// Splash -> Players -> Modes -> Mini‑games -> Game
// PWA
if ('serviceWorker' in navigator) { navigator.serviceWorker.register('./sw.js'); }

const $ = sel => document.querySelector(sel);
const $$ = sel => [...document.querySelectorAll(sel)];
const pages = ["page-splash","page-players","page-modes","page-mini","page-game"];
const state = {
  players: [],
  mode: "soft",          // soft | hot | spicy
  game: "truthdare",     // current mini‑game
  score: 0,
  teams: null
};

// ---- Audio (WebAudio minimal beeps) ----
let audioCtx = null; let soundOn = true;
function beep(freq=540, dur=0.09){
  if(!soundOn) return;
  try{
    audioCtx = audioCtx || new (window.AudioContext||window.webkitAudioContext)();
    const o = audioCtx.createOscillator();
    const g = audioCtx.createGain();
    o.connect(g); g.connect(audioCtx.destination);
    o.type = "triangle"; o.frequency.value = freq;
    g.gain.value = 0.08;
    o.start(); setTimeout(()=>{o.stop()}, dur*1000);
  }catch(e){}
}

// ---- Navigation & Splash ----
function show(id){
  pages.forEach(p => $("#"+p).classList.remove('visible'));
  $("#"+id).classList.add('visible');
}
window.addEventListener('load',()=>{
  // Splash 2s then players
  setTimeout(()=> show('page-players'), 2000);
});

// Topbar nav buttons
$$('[data-goto]').forEach(b=> b.addEventListener('click', e=> show(e.currentTarget.dataset.goto)));

// Theme switching
const themes = ["default","theme-tropical","theme-gold"];
let themeIndex = 0;
function applyTheme(){
  document.body.classList.remove('theme-tropical','theme-gold');
  if(themeIndex===1) document.body.classList.add('theme-tropical');
  if(themeIndex===2) document.body.classList.add('theme-gold');
  localStorage.setItem('vn_theme', themeIndex);
}
$('#btnTheme')?.addEventListener('click',()=>{ themeIndex=(themeIndex+1)%themes.length; applyTheme(); beep(700,0.07); });
$('#btnTheme2')?.addEventListener('click',()=>{ themeIndex=(themeIndex+1)%themes.length; applyTheme(); beep(700,0.07); });
$('#btnSound')?.addEventListener('click',()=>{ soundOn=!soundOn; $('#btnSound').textContent = soundOn?'🔊':'🔇'; beep(); });

themeIndex = +localStorage.getItem('vn_theme') || 0; applyTheme();

// ---- Players ----
const playersList = $('#playersList');
function renderPlayers(){
  playersList.innerHTML = '';
  state.players.forEach((p,i)=>{
    const li = document.createElement('li');
    li.innerHTML = `<div class="av">${p.avatar}</div><div class="name">${p.name}</div><button class="rm">✕</button>`;
    li.querySelector('.rm').onclick = ()=>{ state.players.splice(i,1); savePlayers(); renderPlayers(); };
    playersList.appendChild(li);
  });
  $('#toModes').disabled = state.players.length < 2; // need at least 2
}
function savePlayers(){ localStorage.setItem('vn_players', JSON.stringify(state.players)); }
function loadPlayers(){ try{ state.players = JSON.parse(localStorage.getItem('vn_players')||"[]"); }catch(e){ state.players=[] } }
loadPlayers(); renderPlayers();

$('#btnAddPlayer').addEventListener('click',()=>{
  const name = $('#playerName').value.trim();
  const avatar = $('#playerAvatar').value;
  if(!name) return;
  state.players.push({name, avatar, score:0});
  $('#playerName').value='';
  savePlayers(); renderPlayers(); beep(660,0.08);
});
$('#btnClearPlayers').addEventListener('click',()=>{
  if(confirm('Supprimer tous les joueurs ?')){ state.players=[]; savePlayers(); renderPlayers(); }
});

$('#toModes').addEventListener('click',()=>{ show('page-modes'); });

// ---- Modes ----
$$('.mode').forEach(m => m.addEventListener('click', e=>{
  $$('.mode').forEach(x=>x.classList.remove('selected'));
  e.currentTarget.classList.add('selected');
  state.mode = e.currentTarget.dataset.mode;
  beep(500,0.06);
}));
$('#toMini').addEventListener('click',()=> show('page-mini'));

// ---- Mini‑jeux selection ----
$$('.game').forEach(b => b.addEventListener('click', e=>{
  $$('.game').forEach(x=>x.classList.remove('selected'));
  e.currentTarget.classList.add('selected');
  state.game = e.currentTarget.dataset.game;
  beep(560,0.06);
}));
$('#toGame').addEventListener('click',()=>{
  startGame(state.game);
  show('page-game');
});

// ---- Confetti ----
const confetti = $('#confetti');
const cx = confetti.getContext('2d');
let confettiBits = [];
function burst(){
  const n=80;
  const w = confetti.width = window.innerWidth;
  const h = confetti.height = window.innerHeight;
  for(let i=0;i<n;i++){
    confettiBits.push({x:w/2,y:h/2, vx:(Math.random()*4-2), vy:(Math.random()*-3-1), life: 60+Math.random()*30, c:`hsl(${Math.random()*360},90%,60%)`});
  }
}
function tick(){
  cx.clearRect(0,0,confetti.width, confetti.height);
  confettiBits = confettiBits.filter(b=> b.life>0);
  confettiBits.forEach(b=>{
    b.life--; b.x+=b.vx; b.y+=b.vy; b.vy+=0.05;
    cx.fillStyle = b.c; cx.fillRect(b.x,b.y,4,4);
  });
  requestAnimationFrame(tick);
}
tick();

// ---- GAME LOGIC ----
const gameArea = $('#gameArea');
const gameTitle = $('#gameTitle');
const scoreText = $('#scoreText');
$('#btnPrev').onclick = ()=> prevAction();
$('#btnMain').onclick = ()=> mainAction();
$('#btnNext').onclick = ()=> nextAction();

let gameHandlers = {}; // {render, prev, main, next}

function setHandlers(obj){ gameHandlers=obj; }
function prevAction(){ gameHandlers.prev && gameHandlers.prev(); }
function mainAction(){ gameHandlers.main && gameHandlers.main(); }
function nextAction(){ gameHandlers.next && gameHandlers.next(); }

function startGame(key){
  scoreText.textContent = totalScore();
  switch(key){
    case 'truthdare': initTruthDare(); break;
    case 'purple': initPurple(); break;
    case 'rps': initRPS(); break;
    case 'whowould': initWhoWould(); break;
    case 'quiz': initQuiz(); break;
    case 'spin': initSpin(); break;
    default: initTruthDare();
  }
}

// ---- Utilities ----
function rand(arr){ return arr[Math.floor(Math.random()*arr.length)]; }
function totalScore(){ return state.players.reduce((a,p)=>a+(p.score||0),0); }
function nextPlayerIndex(cur){ return (cur+1) % state.players.length; }

// Intensity multipliers (affect sips suggested)
const sipBase = { soft:[1,2], hot:[2,4], spicy:[3,6] };
function sipRange(){ const [a,b] = sipBase[state.mode] || [1,2]; const n = a + Math.floor(Math.random()*(b-a+1)); return n; }

// ---- 1) ACTION / VERITE ----
const TD = {
  truth: [
    "Quel est ton plus gros crush actuel dans la pièce ?",
    "Ton dernier message supprimé ? Explique.",
    "Quelle est ta plus grande red flag chez quelqu’un ?",
    "Raconte une honte de soirée qu’on ne connaît pas.",
    "As-tu déjà ghosté quelqu’un ? Pourquoi ?",
    "Quel est ton secret inavoué en couple ?",
    "Quel est ton ick le plus bizarre ?",
    "Qui ici t’impressionne le plus et pourquoi ?",
    "Ton DM le plus gênant ?",
    "Quand as-tu menti pour éviter une sortie ?"
  ],
  dare: [
    "Fais une déclaration d’amour dramatique à la personne de ton choix.",
    "Envoie « tu me manques » à un contact au hasard (ou bois).",
    "Danse 10 secondes au ralenti avec la personne à ta droite.",
    "Fais un compliment très audacieux au joueur en face de toi.",
    "Écris un statut gênant (sans publier) et montre-le.",
    "Regarde le joueur choisi dans les yeux 15 secondes sans rire.",
    "Parle avec un accent sexy jusqu’à ton prochain tour.",
    "Laisse quelqu’un choisir ta photo de profil (ou bois).",
    "Fais semblant de chanter une ballade d’amour pendant 15 sec.",
    "Raconte ton dernier rêve étrange en détail."
  ]
};

function initTruthDare(){
  gameTitle.textContent = "Action ou Vérité 🎭";
  let curIdx = 0;
  render();
  setHandlers({
    prev(){ curIdx = (curIdx-1+state.players.length)%state.players.length; render(); },
    main(){ // flip card to reveal question
      const face = $('.card-inner');
      face.classList.toggle('flipx');
      face.parentElement.classList.toggle('flip');
      beep(650,0.08); burst();
    },
    next(){ curIdx = (curIdx+1)%state.players.length; render(); }
  });
  function render(){
    const p = state.players[curIdx];
    const choice = Math.random()<0.5 ? "Action" : "Vérité";
    const text = choice==="Vérité" ? rand(TD.truth) : rand(TD.dare);
    const sips = sipRange();
    gameArea.innerHTML = `
      <div class="game-card">
        <div class="card-inner">
          <div class="card-face front"><div>
             <div style="opacity:.7;margin-bottom:6px;">Au tour de</div>
             <h2>${p.avatar} ${p.name}</h2>
             <p>Tape « Action » ou « Vérité »</p>
          </div></div>
          <div class="card-face back"><div>
             <h3>${choice}</h3>
             <p style="font-size:1.1rem">${text}</p>
             <p style="opacity:.8;margin-top:8px;">Si tu refuses → ${sips} gorgées 🍻</p>
          </div></div>
        </div>
      </div>
    `;
    $('#btnMain').textContent = "Retourner la carte";
  }
}

// ---- 2) PURPLE (Rouge/Noir/Purple) ----
const deckColors = ['red','black']; // simulate 52 colors roughly
function drawColor(){ return Math.random()<0.5?'red':'black'; }
function initPurple(){
  gameTitle.textContent = "Purple 🃏 (Rouge/Noir/Purple)";
  let streak = 0, cur = 0;
  render();
  setHandlers({
    prev(){ cur = (cur-1+state.players.length)%state.players.length; render(); },
    main(){ /* no-op */ },
    next(){ cur = (cur+1)%state.players.length; render(); }
  });
  function testCall(call){
    if(call==='red' || call==='black'){
      const c = drawColor();
      const ok = (c===call);
      outcome(ok, 1, [c.toUpperCase()]);
    }else if(call==='purple'){
      const c1 = drawColor(); const c2 = drawColor();
      const ok = (c1!==c2);
      outcome(ok, 2, [c1.toUpperCase(), c2.toUpperCase()]);
    }
  }
  function outcome(ok, value, reveal){
    const p = state.players[cur];
    const sips = sipRange();
    if(ok){ p.score = (p.score||0)+value; burst(); beep(800,0.06); }
    else { p.score = (p.score||0)-value; }
    scoreText.textContent = totalScore();
    $('#purpleReveal').textContent = reveal.join(' • ');
    $('#purpleStatus').textContent = ok? "Gagné ✅" : `Raté ❌ → ${sips} gorgées`;
  }
  function render(){
    const p = state.players[cur];
    gameArea.innerHTML = `
      <div style="text-align:center">
        <h2>${p.avatar} ${p.name}</h2>
        <div class="rps-buttons" style="margin:12px 0;">
          <button class="btn primary" id="callRed">Rouge ♥️</button>
          <button class="btn primary" id="callBlack">Noir ♠️</button>
          <button class="btn" id="callPurple">Purple 🔮</button>
        </div>
        <div id="purpleReveal" style="opacity:.8; margin:6px 0;">—</div>
        <div id="purpleStatus" style="margin-top:6px; font-weight:600;"></div>
      </div>`;
    $('#callRed').onclick = ()=> testCall('red');
    $('#callBlack').onclick = ()=> testCall('black');
    $('#callPurple').onclick = ()=> testCall('purple');
    $('#btnMain').textContent = "—";
  }
}

// ---- 3) RPS ----
function initRPS(){
  gameTitle.textContent = "Pierre‑Feuille‑Ciseaux";
  let i = 0, j = 1;
  render();
  setHandlers({
    prev(){ i=(i-1+state.players.length)%state.players.length; j=nextPlayerIndex(i); render(); },
    main(){ /* not used */ },
    next(){ i=nextPlayerIndex(i); j=nextPlayerIndex(i); render(); }
  });
  function round(choice){
    const bot = rand(['✊','✋','✌️']);
    const map = {'✊':0,'✋':1,'✌️':2};
    const res = (map[choice]-map[bot]+3)%3;
    let msg = `${choice} vs ${bot} → `;
    const sips = sipRange();
    if(res===1){ state.players[i].score++; msg+='${state.players[i].name} gagne ✅'; burst(); }
    else if(res===2){ state.players[j].score++; msg+='${state.players[j].name} gagne ✅'; }
    else { msg+='Égalité 😐'; }
    $('#rpsStatus').textContent = msg.replace('${state.players[i].name}', state.players[i].name).replace('${state.players[j].name}', state.players[j].name);
    scoreText.textContent = totalScore();
  }
  function render(){
    const a = state.players[i], b = state.players[j];
    gameArea.innerHTML = `
      <div class="rps">
        <h2>${a.avatar} ${a.name}  vs  ${b.avatar} ${b.name}</h2>
        <div class="rps-buttons" style="margin-top:10px">
          <button class="btn" id="rpsR">✊</button>
          <button class="btn" id="rpsP">✋</button>
          <button class="btn" id="rpsS">✌️</button>
        </div>
        <div id="rpsStatus" style="margin-top:8px; font-weight:600;"></div>
      </div>`;
    $('#rpsR').onclick = ()=> round('✊');
    $('#rpsP').onclick = ()=> round('✋');
    $('#rpsS').onclick = ()=> round('✌️');
    $('#btnMain').textContent = "—";
  }
}

// ---- 4) Qui pourrait… ----
const WHO = [
  "… survivre le plus longtemps sur une île déserte ?",
  "… oublier son propre anniversaire ?",
  "… envoyer un message à son ex après 2 verres ?",
  "… partir à l’aéroport sur un coup de tête ?",
  "… devenir célèbre par accident ?",
  "… raconter un secret par mégarde ?",
  "… danser au milieu de la piste tout seul ?",
  "… se marier à Las Vegas ?",
  "… perdre son téléphone 2 fois la même journée ?",
  "… rire au pire moment possible ?"
];
function initWhoWould(){
  gameTitle.textContent = "Qui pourrait… 🤔";
  let cur = 0;
  render();
  setHandlers({
    prev(){ cur=(cur-1+WHO.length)%WHO.length; render(); },
    main(){ burst(); },
    next(){ cur=(cur+1)%WHO.length; render(); }
  });
  function render(){
    const q = WHO[cur];
    gameArea.innerHTML = `
      <div style="text-align:center">
        <h2>Votez 👉 ${q}</h2>
        <div style="display:flex; flex-wrap:wrap; gap:8px; justify-content:center; margin-top:12px;">
          ${state.players.map((p,idx)=>`<button class="btn" data-vote="${idx}">${p.avatar} ${p.name}</button>`).join('')}
        </div>
        <div id="whoRes" style="margin-top:10px; opacity:.9;"></div>
      </div>`;
    $$('[data-vote]').forEach(b=> b.onclick = ()=>{
      const idx = +b.dataset.vote;
      state.players[idx].score++; scoreText.textContent = totalScore();
      $('#whoRes').textContent = `${state.players[idx].name} reçoit un point !`;
      burst(); beep(830,0.06);
    });
    $('#btnMain').textContent = "Confettis 🎉";
  }
}

// ---- 5) Quiz Équipe ----
const QUIZ = [
  {q:"Quel est le plus grand océan ?", opts:["Atlantique","Pacifique","Indien","Arctique"], a:1},
  {q:"Qui a peint la Joconde ?", opts:["Michel‑Ange","Raphaël","Léonard de Vinci","Botticelli"], a:2},
  {q:"Symbole chimique de l’or ?", opts:["Ag","Au","Fe","Hg"], a:1},
  {q:"Capitale de l’Australie ?", opts:["Sydney","Melbourne","Canberra","Brisbane"], a:2},
  {q:"Année du premier iPhone ?", opts:["2005","2007","2009","2011"], a:1}
];
function initQuiz(){
  gameTitle.textContent = "Quiz d’équipe 🧠";
  // Split players into 2 teams A/B alternately
  const A=[], B=[]; state.players.forEach((p,i)=> (i%2?B:A).push(p));
  let i=0;
  render();
  setHandlers({
    prev(){ i=(i-1+QUIZ.length)%QUIZ.length; render(); },
    main(){ /* no-op */ },
    next(){ i=(i+1)%QUIZ.length; render(); }
  });
  function render(){
    const item = QUIZ[i];
    gameArea.innerHTML = `
      <div class="quiz">
        <div style="display:flex; gap:8px; justify-content:center; margin-bottom:6px;">
          <div class="score-pill">Équipe A: ${A.map(p=>p.avatar).join(' ')}</div>
          <div class="score-pill">Équipe B: ${B.map(p=>p.avatar).join(' ')}</div>
        </div>
        <h2>${item.q}</h2>
        ${item.opts.map((o,idx)=>`<div class="opt" data-idx="${idx}">${o}</div>`).join('')}
        <div id="quizRes" style="margin-top:8px; opacity:.9;"></div>
      </div>`;
    $$('.opt').forEach(opt => opt.onclick = ()=>{
      const idx = +opt.dataset.idx;
      if(idx===item.a){ opt.classList.add('correct'); burst(); $('#quizRes').textContent="Bonne réponse ! +1 pour l’équipe en main"; beep(840,0.06); }
      else { opt.classList.add('wrong'); $('#quizRes').textContent="Raté ! L’autre équipe choisit qui boit"; }
    });
    $('#btnMain').textContent = "—";
  }
}

// ---- 6) Spin the Bottle ----
function initSpin(){
  gameTitle.textContent = "Bouteille 🍾";
  render();
  setHandlers({
    prev(){ render(); },
    main(){ spin(); },
    next(){ render(); }
  });
  function render(){
    gameArea.innerHTML = `
      <div class="spin-area">
        <div class="bottle"><div class="needle" id="needle"></div></div>
        <button class="btn primary" id="spinBtn">Tourner</button>
        <div id="spinRes"></div>
      </div>`;
    $('#spinBtn').onclick = spin; $('#btnMain').textContent = "Tourner";
  }
  function spin(){
    const n = $('#needle');
    const turns = 360*5 + Math.floor(Math.random()*360);
    n.style.transition = "transform 2s cubic-bezier(.1,.8,.2,1)";
    n.style.transform = `rotate(${turns}deg)`;
    setTimeout(()=>{
      const idx = Math.floor(Math.random()*state.players.length);
      $('#spinRes').textContent = `${state.players[idx].name} ! → distribue ${sipRange()} gorgées`;
      burst(); beep(840,0.06);
    }, 2000);
  }
}
