const COLORS=["red","blue","green","yellow"];
const COLOR_NAMES={red:"Red",blue:"Blue",green:"Green",yellow:"Yellow"};
const EMOJI={skip:"⏭",reverse:"↩",draw2:"+2",swap:"🚫",recolor:"🔀",nominate:"🎯",reset:"♻"};
let players,board,deck,current=0,direction=1,selected=null,gameOver=false,modalAction=null;
const $=id=>document.getElementById(id);
function makeDeck(){
 const d=[];
 for(const c of COLORS){
  for(let n=0;n<=9;n++){const copies=n===0?1:3;for(let i=0;i<copies;i++)d.push({color:c,type:"number",value:n})}
  for(const t of ["skip","reverse","draw2","swap","recolor","nominate","reset"]){d.push({color:c,type:t},{color:c,type:t})}
  d.push({color:c,type:"swap"},{color:c,type:"recolor"});
  d.push({color:c,type:"number",value:1},{color:c,type:"number",value:2});
 }
 return shuffle(d);
}
function shuffle(a){for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a}
function draw(p,n=1){for(let i=0;i<n;i++)if(deck.length)p.hand.push(deck.pop())}
function newGame(){
 players=[{name:"Player 1",color:"red",hand:[],score:0},{name:"Player 2",color:"blue",hand:[],score:0},{name:"Player 3",color:"green",hand:[],score:0},{name:"Player 4",color:"yellow",hand:[],score:0}];
 board=Array.from({length:14},()=>({number:Math.floor(Math.random()*10),stack:[],special:false}));board.push({number:null,stack:[],special:true});
 deck=makeDeck();current=0;direction=1;gameOver=false;selected=null;modalAction=null;
 players.forEach(p=>draw(p,42));
 $("roundLabel").textContent="ROUND 1";
 $("status").textContent="Player 1 starts. Match the card number to a square number. All special cards go on the SPECIAL square.";
 render();
}
function label(c){return COLOR_NAMES[c]||c}
function cardFace(c){return c.type==="number"?c.value:EMOJI[c.type]}
function cardClass(c){return c.color}
function render(){
 renderPlayers();renderBoard();renderHand();
 $("turnName").textContent=players[current].name+" · "+label(players[current].color);
 $("turnName").style.color="var(--"+players[current].color+")";
 $("turnHint").textContent="Numbers match numbers · specials go to SPECIAL";
 $("boardCount").textContent=board.reduce((n,s)=>n+s.stack.length,0)+" CARDS PLAYED";
 $("handOwner").textContent=players[current].name.toUpperCase()+" · "+label(players[current].color).toUpperCase();
 $("handCount").textContent=players[current].hand.length+" CARDS";
}
function renderPlayers(){
 $("players").innerHTML=players.map((p,i)=>'<div class="player '+(i===current&&!gameOver?'active':'')+'"><span class="dot" style="background:var(--'+p.color+')"></span><div><strong>'+p.name+'</strong><small>'+label(p.color).toUpperCase()+'</small></div><span class="score">'+board.reduce((n,s)=>n+s.stack.filter(x=>x.owner===i).length,0)+'</span></div>').join("");
}
function renderBoard(){
 $("board").innerHTML=board.map((square,i)=>{
  const top=square.stack[square.stack.length-1];
  const pile=square.stack.length;
  return '<button class="cell '+(pile?'filled':'empty')+(square.special?' special-cell':'')+'" data-cell="'+i+'" aria-label="'+(square.special?'Special cards':'Square number '+square.number)+', '+pile+' cards"><span class="square-number">'+(square.special?'SPECIAL':square.number)+'</span>'+(top?'<span class="tile '+top.cardColor+(top.special?' special':'')+'">'+top.face+'</span><span class="stack-count">×'+pile+'</span>':'<span class="empty-mark">+</span>')+'</button>';
 }).join("");
 $("board").querySelectorAll("[data-cell]").forEach(el=>el.addEventListener("click",()=>place(Number(el.dataset.cell))));
}
function renderHand(){
 $("hand").innerHTML=players[current].hand.map((c,i)=>'<button class="card '+cardClass(c)+' '+(selected===i?'selected':'')+'" data-card="'+i+'"><span class="corner">'+label(c.color)[0]+'</span><span class="face">'+cardFace(c)+'</span><span class="corner" style="align-self:flex-end;transform:rotate(180deg)">'+cardFace(c)+'</span></button>').join("");
 $("hand").querySelectorAll("[data-card]").forEach(el=>el.addEventListener("click",()=>{selected=Number(el.dataset.card);const c=players[current].hand[selected];$("status").textContent="Selected "+cardFace(c)+". Choose a square"+(c.type==="number"?" numbered "+c.value+".":"; special cards can go on any square.");renderHand()}));
}
function animateCardToSquare(cardButton,cell,done){
 const from=cardButton.getBoundingClientRect(),to=cell.getBoundingClientRect();
 const ghost=cardButton.cloneNode(true);ghost.classList.add("flying-card");
 Object.assign(ghost.style,{left:from.left+"px",top:from.top+"px",width:from.width+"px",height:from.height+"px"});
 document.body.appendChild(ghost);
 requestAnimationFrame(()=>{ghost.style.transform="translate("+(to.left+to.width/2-from.left-from.width/2)+"px,"+(to.top+to.height/2-from.top-from.height/2)+"px) scale(.62) rotate(8deg)";ghost.style.opacity=".25"});
 ghost.addEventListener("transitionend",()=>{ghost.remove();done()},{once:true});
 setTimeout(()=>{if(ghost.isConnected){ghost.remove();done()}},650);
}
function showNominateChoice(){
 $("modalTitle").textContent="🎯 Nominate a player";
 $("modalText").textContent="Choose who takes the next turn.";
 $("colourChoices").classList.add("nominee-list");$("colourChoices").innerHTML=players.map((p,i)=>i===current?"":'<button class="nominee-choice" data-player="'+i+'"><span class="dot" style="background:var(--'+p.color+')"></span>'+p.name+'</button>').join("");
 $("modal").classList.remove("hidden");
 $("colourChoices").querySelectorAll("[data-player]").forEach(b=>b.addEventListener("click",()=>{
  current=Number(b.dataset.player);selected=null;$("modal").classList.add("hidden");render();
  $("status").textContent=players[current].name+" was nominated and takes the next turn.";
 }));
}
function place(index){
 if(gameOver)return;
 if(selected===null){$("status").textContent="Choose a card first.";return}
 const p=players[current],card=p.hand[selected],square=board[index];
 if(card.type==="number"&&square.special){$("status").textContent="Number cards must go on a matching numbered square.";return}
 if(card.type!=="number"&&!square.special){$("status").textContent="Special cards must go on the SPECIAL square.";return}
 if(card.type==="number"&&card.value!==square.number){$("status").textContent="That card is a "+card.value+". Choose a square numbered "+card.value+".";return}
 const handCard=$("hand").querySelector('[data-card="'+selected+'"]');
 const cell=$("board").querySelector('[data-cell="'+index+'"]');
 const finish=()=>{
  p.hand.splice(selected,1);selected=null;
  const owner=current;
  const tile={owner,ownerName:p.name,cardColor:card.color,face:cardFace(card),special:card.type!=="number",value:card.value,type:card.type};
  square.stack.push(tile);
  let nominated=false;
  if(card.type==="swap"){
   const target=players.findIndex((q,i)=>i!==owner&&q.color===card.color);
   if(target>=0){const old=p.color;p.color=players[target].color;players[target].color=old;$("status").textContent="🚫 "+p.name+" swapped colours with "+players[target].name+". Cards already on the board stay unchanged."}
   else $("status").textContent="🚫 No other player currently has "+label(card.color)+".";
  }else if(card.type==="recolor"){
   board.forEach(s=>s.stack.forEach(x=>x.cardColor=card.color));
   $("status").textContent="🔀 All cards in every stack are now "+label(card.color)+".";
  }else if(card.type==="reset"){
   const nextPlayer=(owner+direction+players.length)%players.length;
   let returned=[];
   board.forEach(s=>{
    const keep=[];
    s.stack.forEach(x=>{
     if(x.cardColor===card.color){returned.push({color:x.cardColor,type:x.type,value:x.value});}
     else keep.push(x);
    });
    s.stack=keep;
   });
   players[nextPlayer].hand.push(...returned);
   $("status").textContent="♻ Reset removed "+returned.length+" "+label(card.color)+" cards from the table and gave them to "+players[nextPlayer].name+".";
  }else if(card.type==="nominate"){
   $("status").textContent="🎯 Choose who takes the next turn.";nominated=true;
  }else if(card.type==="skip")$("status").textContent="⏭ The next player is skipped.";
  else if(card.type==="reverse"){direction*=-1;$("status").textContent="↩ Turn direction reversed."}
  else if(card.type==="draw2")$("status").textContent="+2 played. The draw pile has "+deck.length+" cards remaining.";
  else $("status").textContent=p.name+" placed "+card.value+" on square "+square.number+".";
  render();
  if(players.every(x=>x.hand.length===0)){endGame();return}
  if(nominated){showNominateChoice();return}
  if(card.type==="skip")advance(2);else advance(1);
 };
 animateCardToSquare(handCard,cell,finish);
}
function advance(steps=1){current=(current+direction*steps+players.length*4)%players.length;selected=null;render();if(!gameOver)$("status").textContent=players[current].name+"'s turn. Match numbers or use the SPECIAL square."}
function openColourModal(title){
 $("modalTitle").textContent=title;$("modalText").textContent="Choose the colour for this wild card.";
 $("colourChoices").innerHTML=COLORS.map(c=>'<button class="colour-choice '+c+'" data-colour="'+c+'" aria-label="'+c+'"></button>').join("");
 $("modal").classList.remove("hidden");
 $("colourChoices").querySelectorAll("button").forEach(b=>b.addEventListener("click",()=>{const c=b.dataset.colour;if(modalAction){const s=board[modalAction.index],t=s.stack[s.stack.length-1];if(t)t.cardColor=c;$("status").textContent="Wild colour set to "+label(c)+"."}modalAction=null;$("modal").classList.add("hidden");render()}));
}
function endGame(){
 gameOver=true;
 const scores=players.map((p,i)=>({p,n:board.reduce((sum,s)=>sum+s.stack.filter(x=>x.owner===i).length,0)})).sort((a,b)=>b.n-a.n);
 $("status").textContent="🏆 "+scores[0].p.name+" wins with "+scores[0].n+" cards played! "+scores.map(x=>x.p.name+": "+x.n).join(" · ");
 render();
}
$("passBtn").addEventListener("click",()=>{if(gameOver)return;if(!deck.length){$("status").textContent="The draw pile is empty.";return}draw(players[current],1);selected=null;$("status").textContent=players[current].name+" drew a card and ended their turn." ;advance(1);});
$("newGameBtn").addEventListener("click",()=>{if(confirm("Start a new game? The current board will be cleared."))newGame()});
$("closeModal").addEventListener("click",()=>{$("modal").classList.add("hidden");modalAction=null});
newGame();