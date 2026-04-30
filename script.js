const grid = document.getElementById("grid");
const leaderboardDiv = document.getElementById("leaderboard");
const turnText = document.getElementById("turn");
const bgMusic = document.getElementById("bgMusic");

let board = Array(9).fill("");
let revealed = Array(9).fill(false);

let p1="🍎", p2="🍌";
let current=p1;

let player1Name="Player 1";
let player2Name="AI";

let mode="ai";
let aiPersonality="aggressive";
let gameOver=false;
let musicPlaying=false;

const winPatterns=[
[0,1,2],[3,4,5],[6,7,8],
[0,3,6],[1,4,7],[2,5,8],
[0,4,8],[2,4,6]
];


// 🔊 FIX: Unlock audio on first click
document.body.addEventListener("click", ()=>{
  bgMusic.play().then(()=>{
    bgMusic.pause();
  }).catch(()=>{});
},{once:true});


// 🎵 MUSIC TOGGLE
function toggleMusic(){
  if(musicPlaying){
    bgMusic.pause();
  } else {
    bgMusic.play().catch(()=>{
      alert("Click anywhere first to enable music");
    });
  }
  musicPlaying=!musicPlaying;
}


// 🎙️ VOICE
function speak(text){
  const msg = new SpeechSynthesisUtterance(text);

  if(aiPersonality==="aggressive"){ msg.pitch=1.5; msg.rate=1.2; }
  else if(aiPersonality==="defensive"){ msg.pitch=0.8; msg.rate=0.9; }
  else if(aiPersonality==="random"){ msg.pitch=Math.random()*2; msg.rate=0.8+Math.random(); }

  speechSynthesis.speak(msg);
}

const aiDialogues={
  aggressive:["I will win 😈","Too easy!","You can't beat me!"],
  defensive:["Blocking you!","Nice try!"],
  random:["Haha random 😂","Oops!"],
  adaptive:["Learning you 🧠","I know your move!"]
};

function speakAI(){
  let lines=aiDialogues[aiPersonality];
  speak(lines[Math.floor(Math.random()*lines.length)]);
}


// 🎮 MODE
function setMode(m){ mode=m; }
function setAI(type){ aiPersonality=type; }


// 🚀 START
function startGame(){
  player1Name=document.getElementById("p1Name").value||"Player 1";

  player2Name = mode==="ai" ? "AI 🤖" :
    document.getElementById("p2Name").value || "Player 2";

  resetGame();
}


// 🎮 BOARD
function createBoard(){
  grid.innerHTML="";

  board.forEach((v,i)=>{
    let c=document.createElement("div");
    c.className="card";

    if(revealed[i]) c.classList.add("flipped");

    c.innerHTML=`
    <div class="inner">
      <div class="front">?</div>
      <div class="back">${v}</div>
    </div>`;

    c.onclick=()=>handleClick(i);
    grid.appendChild(c);
  });

  updateTurn();
}

function updateTurn(){
  turnText.innerText="Turn: "+(current===p1?player1Name:player2Name);
}


// 🧠 LEARNING
function recordPlayerMove(i){
  let stats=JSON.parse(localStorage.getItem("playerStats"))||Array(9).fill(0);
  stats[i]++;
  localStorage.setItem("playerStats",JSON.stringify(stats));
}

function adaptiveMove(){
  let stats=JSON.parse(localStorage.getItem("playerStats"))||Array(9).fill(0);
  let idx=stats.indexOf(Math.max(...stats));
  return board[idx]===""?idx:bestMove();
}


// 🖱 CLICK
function handleClick(i){
  if(revealed[i]||gameOver) return;

  recordPlayerMove(i);

  revealed[i]=true;
  board[i]=current;

  createBoard();

  if(checkWin(current)) return endGame(current);
  if(isDraw()) return endGame("draw");

  if(mode==="ai"){
    current=p2;
    setTimeout(aiMove,600);
  } else {
    current=current===p1?p2:p1;
  }
}


// 🤖 AI MOVE
function aiMove(){
  speakAI();

  let move =
    aiPersonality==="random" ? randomMove() :
    aiPersonality==="defensive" ? blockMove() :
    aiPersonality==="adaptive" ? adaptiveMove() :
    bestMove();

  revealed[move]=true;
  board[move]=p2;

  createBoard();

  if(checkWin(p2)) return endGame(p2);
  if(isDraw()) return endGame("draw");

  current=p1;
}


// 🧠 MINIMAX
function bestMove(){
  let bestScore=-Infinity, move;

  for(let i=0;i<9;i++){
    if(board[i]===""){
      board[i]=p2;
      let score=minimax(0,false);
      board[i]="";
      if(score>bestScore){ bestScore=score; move=i; }
    }
  }
  return move;
}

function minimax(depth,isMax){
  if(checkWin(p2)) return 10-depth;
  if(checkWin(p1)) return depth-10;
  if(isDraw()) return 0;

  let best = isMax ? -Infinity : Infinity;

  for(let i=0;i<9;i++){
    if(board[i]===""){
      board[i]=isMax?p2:p1;
      let val=minimax(depth+1,!isMax);
      board[i]="";
      best = isMax ? Math.max(best,val) : Math.min(best,val);
    }
  }
  return best;
}


// 🛡 DEFENSIVE
function blockMove(){
  for(let i=0;i<9;i++){
    if(board[i]===""){
      board[i]=p1;
      if(checkWin(p1)){ board[i]=""; return i; }
      board[i]="";
    }
  }
  return randomMove();
}


// 🎲 RANDOM
function randomMove(){
  let empty=board.map((v,i)=>v===""?i:null).filter(v=>v!==null);
  return empty[Math.floor(Math.random()*empty.length)];
}


// ✅ WIN
function checkWin(sym){
  return winPatterns.some(p=>p.every(i=>board[i]===sym));
}


// 🤝 DRAW
function isDraw(){
  return board.every(c=>c!=="");
}


// 🏁 END
function endGame(w){
  gameOver=true;

  if(w==="draw"){
    alert("🤝 Draw!");
    speak("Draw game!");
  } else {
    let name=w===p1?player1Name:player2Name;
    alert("🎉 "+name+" Wins!");
    speak(name+" wins!");
    saveScore(name);
  }
}


// 🔄 RESET
function resetGame(){
  board=Array(9).fill("");
  revealed=Array(9).fill(false);
  current=p1;
  gameOver=false;
  createBoard();
}


// 💾 SCORE
function saveScore(name){
  let scores=JSON.parse(localStorage.getItem("scores"))||[];
  let ex=scores.find(s=>s.name===name);

  ex?ex.score++:scores.push({name,score:1});

  localStorage.setItem("scores",JSON.stringify(scores));
  loadLeaderboard();
}


// 🏆 LEADERBOARD
function loadLeaderboard(){
  let scores=JSON.parse(localStorage.getItem("scores"))||[];

  scores.sort((a,b)=>b.score-a.score);

  leaderboardDiv.innerHTML="";

  scores.forEach((p,i)=>{
    let medal=i===0?"🥇":i===1?"🥈":i===2?"🥉":i+1;
    let avatar=`https://api.dicebear.com/7.x/initials/svg?seed=${p.name}`;

    let div=document.createElement("div");
    div.className="leaderboard-item";
    div.style.animationDelay=`${i*0.1}s`;

    div.innerHTML=`
      <div>${medal}</div>
      <img src="${avatar}" class="avatar">
      <div>${p.name}</div>
      <div>${p.score}</div>
    `;

    leaderboardDiv.appendChild(div);
  });
}


// 🚀 INIT
createBoard();
loadLeaderboard();