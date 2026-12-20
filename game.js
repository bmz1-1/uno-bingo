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
 const layout=[[1,null,null,null,2],[null,3,null,4,null],[null,null,5,null,null],[null,6,null,7,null],[8,null,null,null,9]];board=layout.flat().map((number,i)=>({number,stack:[],special:false,pattern:number===null,row:Math.floor(i/5),col:i%5}));
 deck=makeDeck();current=0;direction=1;gameOver=false;selected=null;modalAction=null;
 players.forEach(p=>draw(p,42));
 $("roundLabel").textContent="ROUND 1";
 $("status").textContent="Player 1 starts. Complete your colour from 1 to 9. Wrong-colour and duplicate cards go face down.";
 render();
}
function label(c){return COLOR_NAMES[c]||c}
function cardFace(c){return c.type==="number"?c.value:EMOJI[c.type]}
function cardClass(c){return c.color}
function render(){
 renderPlayers();renderBoard();renderHand();
 $("turnName").textContent=players[current].name+" · "+label(players[current].color);
 $("turnName").style.color="var(--"+players[current].color+")";
 $("turnHint").textContent="Complete 1–9 in your colour · wrong cards go face down";
 $("boardCount").textContent=board.reduce((n,s)=>n+s.stack.length,0);
 $("handOwner").textContent=players[current].name.toUpperCase()+" · "+label(players[current].color).toUpperCase();
 $("handCount").textContent=players[current].hand.length+" CARDS";
}
function renderPlayers(){
 $("players").innerHTML=players.map((p,i)=>'<div class="player '+(i===current&&!gameOver?'active':'')+'"><span class="dot" style="background:var(--'+p.color+');--player-colour:var(--'+p.color+')"></span><div><strong>'+p.name+'</strong><small>'+label(p.color).toUpperCase()+'</small></div><span class="score">'+board.reduce((n,s)=>n+s.stack.filter(x=>x.owner===i).length,0)+'</span></div>').join("");
}
function renderBoard(){
 $("board").innerHTML=board.map((square,i)=>{
  const top=square.stack[square.stack.length-1];
  const pile=square.stack.length;
  const content=top?(top.faceDown?'<span class="face-down-card">▧</span>':'<span class="tile '+top.cardColor+(top.special?' special':'')+'">'+top.face+'</span>'):'<span class="empty-mark">'+(square.number===null?'':'＋')+'</span>';return '<button class="cell '+(pile?'filled':'empty')+(square.pattern?' pattern-cell':'')+'" data-cell="'+i+'" aria-label="'+(square.number===null?'Pattern space':'Square number '+square.number)+', '+pile+' cards">'+(square.number!==null?'<span class="square-number">'+square.number+'</span>':'')+content+(pile>1?'<span class="stack-count">×'+pile+'</span>':'')+'</button>';
 }).join("");
 $("board").querySelectorAll("[data-cell]").forEach(el=>el.addEventListener("click",()=>place(Number(el.dataset.cell))));
}
function renderHand(){
 const count=players[current].hand.length;
 const chosen=selected!==null;
 $("hand").innerHTML=count
  ? '<button class="card-pile '+(chosen?'selected':'')+'" id="cardPile" aria-label="'+(chosen?'Top card selected':'Pick the top face-down card')+'"><span class="pile-shadow pile-shadow-one"></span><span class="pile-shadow pile-shadow-two"></span><span class="pile-top"><span class="back-emblem">G</span><span class="back-label">GRAND</span></span><span class="pile-count">'+count+' cards</span><span class="pile-prompt">'+(chosen?'CARD SELECTED':'TAP TO PICK')+'</span></button>'
  : '<div class="empty-pile">Your pile is empty</div>';
 const pile=$("cardPile");
 if(pile)pile.addEventListener("click",()=>{
  if(selected!==null){$("status").textContent="You already picked a card. Place it on the board first.";return}
  selected=0;
  $("status").textContent="Top card picked face down. Choose a square — its face stays hidden until played.";
  renderHand();
 });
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
 const p=players[current],card=p.hand[selected],square=board[index],numberCard=card.type==="number";
 if(numberCard&&square.number===null){$("status").textContent="Number cards must go on their matching numbered square.";return}
 if(numberCard&&card.value!==square.number){$("status").textContent="That card is a "+card.value+". Choose square "+card.value+".";return}
 if(!numberCard&&square.number!==null){$("status").textContent="Wildcard cards go on a blank pattern space.";return}
 if(!numberCard&&square.stack.length){$("status").textContent="That pattern space is occupied.";return}
 const handCard=$("cardPile"),cell=$("board").querySelector('[data-cell="'+index+'"]');
 const finish=()=>{
  const playedColor=card.color;
  p.hand.splice(selected,1);selected=null;
  const owner=current,ownColour=card.color===p.color,duplicate=numberCard&&square.stack.length>0,faceDown=numberCard&&(!ownColour||duplicate);
  square.stack.push({owner,ownerName:p.name,cardColor:card.color,face:cardFace(card),special:!numberCard,value:card.value,type:card.type,faceDown});
  let nominated=false;
  if(faceDown)$("status").textContent=!ownColour?"Wrong colour: placed face down. Turn missed.":"Duplicate number: placed face down. Turn missed.";
  else if(card.type==="swap"){const target=players.findIndex((q,i)=>i!==owner&&q.color===card.color);if(target>=0){const old=p.color;p.color=players[target].color;players[target].color=old;$("status").textContent="🚫 Colours swapped. Existing cards stay unchanged."}else $("status").textContent="🚫 No other player has that colour."}
  else if(card.type==="recolor"){board.forEach(s=>s.stack.forEach(x=>{if(!x.faceDown&&x.cardColor===card.color)x.cardColor=p.color}));$("status").textContent="🔀 Matching face-up cards changed to "+label(p.color)+"."}
  else if(card.type==="reset"){const next=(owner+direction+players.length)%players.length;let returned=[];board.forEach(s=>{const keep=[];s.stack.forEach(x=>{if(x.cardColor===card.color&&!x.faceDown)returned.push({color:x.cardColor,type:x.type,value:x.value});else keep.push(x)});s.stack=keep});players[next].hand.push(...returned);$("status").textContent="♻ Reset returned "+returned.length+" cards to "+players[next].name+"."}
  else if(card.type==="nominate"){nominated=true;$("status").textContent="🎯 Choose who takes the next turn."}
  else if(card.type==="draw2")$("status").textContent="+2 played.";
  else if(card.type==="skip")$("status").textContent="⏭ The next player is skipped.";
  else if(card.type==="reverse"){direction*=-1;$("status").textContent="↩ Turn direction reversed."}
  else $("status").textContent=p.name+" placed "+card.value+" on square "+square.number+".";
  render();
  const winner=players.find(q=>Array.from({length:9},(_,n)=>board.some(s=>s.number===n+1&&s.stack.some(x=>!x.faceDown&&x.cardColor===q.color))).every(Boolean));
  if(winner){gameOver=true;$("status").textContent="🏆 "+winner.name+" completed 1–9 and wins!";render();return}
  if(nominated){showNominateChoice();return}
  // The colour on the card decides who takes the next turn.
  const colourOwner=players.findIndex(q=>q.color===playedColor);
  if(colourOwner>=0)current=colourOwner;
  else current=(current+direction+players.length)%players.length;
  // Skip advances past the player whose colour matched the card.
  if(card.type==="skip")current=(current+direction+players.length)%players.length;
  selected=null;
  render();
  $("status").textContent=players[current].name+"'s turn — "+label(players[current].color)+" card played.";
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