'use strict';
const el=x=>document.getElementById(x),esc=x=>String(x).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const render=s=>esc(s).replace(/\\[dt]?frac(\d)(\d|\{[-\d]+\})/g,'\\frac{$1}$2').replace(/\\[dt]?frac(\{[-\d]+\})(\d)/g,'\\frac$1{$2}').replace(/\\%/g,'%').replace(/\\[dt]?frac\{(-?\d+)\}\{(-?\d+)\}/g,'$1/$2').replace(/(-?\d+)\/(-?\d+)/g,(_,a,b)=>window.MathJax?.typesetPromise?'\\(\\frac{'+a+'}{'+b+'}\\)':'<span class="fraction"><span>'+a+'</span><span>'+b+'</span></span>');
const typeset=()=>{if(window.MathJax?.typesetPromise)MathJax.typesetPromise([el('app')]).catch(()=>{})};
const key='chance.v2.'+id;
let logs=[],bests={},prev={},notice='',queue=[],answers=[],current,course,review=false,level,locked,playing=false;
try{let data=JSON.parse(localStorage.getItem(key)||'{}');logs=data.logs||[];bests=data.bests||{};prev=data.prev||{};localStorage.setItem(key,JSON.stringify(data))}catch{offline()}
// 旧コース名で記録した履歴・最高点も現行名で表示する。
function courseName(name){
 if(typeof name!=='string')return name;
 if(/^おすすめ/.test(name))return courses[0];
 if(/^発展[5５]/.test(name))return courses.at(-1);
 if(/^\d{2}　/.test(name))return courses[name.endsWith('２人・２枚の選び方')?2:1];
 return name
}
for(const h of logs){
 h.course=courseName(h.course);h.weak=courseName(h.weak);
 for(const row of h.detail||[])row[0]=courseName(row[0])
}
for(const data of [bests,prev])for(const name of Object.keys(data)){
 const next=courseName(name);
 if(name===next)continue;
 if(data===bests)data[next]=Math.max(data[next]||0,data[name]);else data[next]??=data[name];
 delete data[name]
}
function offline(){notice='この画面を閉じると記録は残りません。'}
function save(){try{localStorage.setItem(key,JSON.stringify({logs,bests,prev}))}catch{offline()}}
const score=()=>answers.filter(r=>r.ok).length;
function record(stop){
 let h={course,date:new Date().toLocaleString('ja-JP',{month:'numeric',day:'numeric',hour:'2-digit',minute:'2-digit'}),score:score(),total:stop?answers.length:queue.length,stop,review,weak:answers.find(r=>!r.ok)?.q.topic,detail:answers.map(r=>[r.q.topic,r.ok,r.level,r.q.seed,r.q.slot,r.q.version])};
 logs=[h,...logs].slice(0,20);
 if(!review&&!stop)bests[course]=Math.max(bests[course]||0,h.score);
 save()
}
function home(){window.confetti?.reset?.();playing=false;UI.home({id,title,goal,courses,types,history:logs,best:Object.values(bests).length?Math.max(...Object.values(bests)):null,weak:logs[0]?.weak,notice});
 document.querySelectorAll('.course,.theme').forEach((btn,i)=>{let name=courses.concat(types)[i];if(name in bests)btn.append('　★'+bests[name])})}
async function goHome(){if(playing){if(!await AppModal.confirm('ここまでの結果を中断として記録します。',{title:'ホームへ戻る？',okLabel:'中断する',cancelLabel:'続ける'}))return;record(true)}home()}
async function resetHistory(){if(await AppModal.confirm('このアプリの最高点と学習履歴を消します。',{title:'記録を消しますか？',okLabel:'記録を消す',cancelLabel:'やめる'})){logs=[];bests={};prev={};save();home()}}
function help(){AppModal.alert('コースかテーマを選んで「スタート！」を押そう。５問中４問正解でクリア。総合練習は各テーマから１問ずつ。テーマを選ぶと同じ考え方を５問練習できます。\n確率は約分した分数、０、１、またはぴったり等しい小数で答えよう。分数は分子を入力して / キーでも作れます。\nヒントは２段階。答えを見るとその問題は０点。まちがえた問題は結果画面から復習できます。\n★はそのコースの最高点です。',{title:'練習のしかた'})}
function start(name){if(![...courses,...types].includes(name))return;course=name;review=false;queue=makeSet(name,prev[name]);prev[name]=queue.map(v=>v.key);answers=[];show()}
function retry(){queue=answers.filter(a=>!a.ok).map(a=>a.q);answers=[];review=true;show()}
function again(){start(course)}
function field(f,i){
 let tag=customElements.get('math-field')?'math-field':'input';
 return '<div class="field"><label for="f'+i+'">'+esc(f.label)+'</label>'+(f.options?'<div class="choices" role="group" aria-label="'+esc(f.label)+'" id="f'+i+'">'+f.options.map((v,j)=>'<button aria-pressed="false" onclick="choose('+i+','+j+')">'+render(v)+'</button>').join('')+'</div>':'<div class="entry"><'+tag+' id="f'+i+'" aria-label="'+esc(f.label)+'" math-virtual-keyboard-policy="auto" autocomplete="off" maxlength="100">'+(tag==='input'?'':'</math-field>')+(f.unit?'<span class="unit">'+esc(f.unit)+'</span>':'')+(f.form==='any'?'<button aria-label="分数を入力" onclick="fraction('+i+')"><span class="fraction"><span>□</span><span>□</span></span></button>':'')+'</div>')+'</div>'
}
// タッチ併用端末では MathLive の入力用 textarea が読み取り専用になる。
// 物理キーを選択中の欄に１回だけ渡し、IME・ショートカット・仮想鍵盤はそのまま使う。
function focusAnswer(m){
 m.focus();
 const sink=m.shadowRoot?.querySelector('.ML__keyboard-sink');
 if(sink&&m.shadowRoot.activeElement!==sink)sink.focus({preventScroll:true});
}
function setupAnswers(){
 const area=el('fields');
 const inputs=[...area.querySelectorAll('.entry math-field,.entry input')];
 for(const m of inputs){
  if(m.tagName==='MATH-FIELD'){
   GraderCore.setupMathField(m);
   m.mathModeSpace='\\:';
  }else GraderCore.setupTextInput(m);
 }
 area.addEventListener('keydown',e=>{
  if(locked||e.isComposing||e.keyCode===229||e.ctrlKey||e.altKey||e.metaKey)return;
  const m=e.target,i=inputs.indexOf(m);
  if(i<0)return;
  if(e.key==='Tab'||e.key==='Enter'){
   const next=inputs[i+(e.shiftKey?-1:1)];
   if(!next)return;
   e.preventDefault();e.stopPropagation();focusAnswer(next);return;
  }
  if(m.tagName!=='MATH-FIELD'||!navigator.maxTouchPoints)return;
  const key=e.key;
  if(!/^[0-9.]$/.test(key))return;
  e.preventDefault();e.stopPropagation();
  m.insert(key);
 },true);
}
function bindKeyboard(){
 const kb=window.mathVirtualKeyboard;if(!kb||kb===bindKeyboard.current)return;
 bindKeyboard.current=kb;
 kb.addEventListener('geometrychange',()=>{
  const h=kb.boundingRect?.height||0;
  document.documentElement.style.setProperty('--kb',h+'px');
  if(h)requestAnimationFrame(()=>document.activeElement?.closest('.field')?.scrollIntoView({block:'nearest'}))
 })
}
function fraction(i){let m=el('f'+i);m.focus();if(m.executeCommand)m.executeCommand(['insert','\\frac{#0}{#?}']);else if(!m.value.includes('/'))m.setRangeText('/',m.selectionStart,m.selectionEnd,'end')}
function choose(i,j){let box=el('f'+i);box.dataset.selected=j;[...box.children].forEach((btn,k)=>{btn.classList.toggle('selected',j===k);btn.setAttribute('aria-pressed',j===k)})}
function condition(text){
 let info='';
 if(id!==1&&/さいころ/.test(text)&&!/記録|各目|同じ確率/.test(text))info='さいころは１〜６が同じ確率で出て、互いに影響しません。';
 else if(/硬貨/.test(text))info='表と裏は同じ確率で出て、ほかの結果に影響しません。';
 else if(/くじ|混ぜ|無作為|トランプ/.test(text))info='選べるものは、どれも同じ確率で選ばれます。';
 return info?'<small class="condition">'+info+'</small>':''
}
function show(){
 window.confetti?.reset?.();playing=true;level=0;locked=false;current=queue[answers.length];let v=current;
 UI.play({id,title,course:review?'復習':course,index:answers.length+1,total:queue.length,score:score(),topic:v.topic===course?'練習':v.topic,question:render(v.text)+condition(v.text),board:v.visual||'',fields:(v.predict?'<div class="field"><label for="guess">まず予想しよう（得点外）</label><select id="guess"><option>まだわからない</option><option>前者</option><option>後者</option><option>同じ</option></select></div>':'')+v.fields.map(field).join('')+(v.fields.some(f=>f.form==='any')?'<small>半角で入力。分数は約分しよう。</small>':v.fields.some(f=>f.form==='integer')?'<small>枠には半角の数字だけを入力しよう。</small>':'')});
 setupAnswers();
 if(v.board){
  if(v.board.kind==='tree'){
   const coins=v.board.labels.length===3;
   const target=coins?v.board.labels[2]+'の結果':'Ｂが引ける番号';
   el('fields').insertAdjacentHTML('beforeend','<section class="branch-guide" id="tree-guide"><h2>枝のつけ方</h2><ol>'+
    '<li>「選択中」の枠から始めよう。図の下で'+target+'を選ぼう。</li>'+
    '<li>もう一方の枠を押して、そこにも枝をつけよう。</li>'+
    '<li>'+(coins?'図の名前も選んで、':'')+'「判定する」を押そう。</li></ol><p role="status"></p></section>');
  }
  Board.mount(el('board'),v.board);
  if(v.board.kind==='game'){
   el('fields').innerHTML='<div class="guide"><b>勝敗表の書き方</b><ol><li>Ａ勝ち、Ｂ勝ち、引き分けから印を選ぼう。</li><li>行がＡの目、列がＢの目。マスを押すと印が入るよ。</li><li>同じ行は「横にまとめて」で最初と最後のマスを押すと、一度に記入できるよ。</li></ol><strong id="boardstate" role="status"></strong></div>';
   const update=()=>{if(!locked)el('boardstate').textContent='記入済み　'+el('board').querySelectorAll('.bd-grid .bd-on').length+' / 36 マス'};
   update();el('board').addEventListener('click',update)
  }
 }
 const memo=document.querySelector('.memo');
 if(v.board||matchMedia('(max-width:740px)').matches)memo.open=false;
 if(matchMedia('(max-width:740px)').matches&&(v.board||v.visual))el('fields').before(el('board'));
 if(v.predict){
  const line=document.createElement('div');line.className='sentence';el('fields').append(line);
  const refresh=()=>{const vals=v.fields.map((f,i)=>f.options?f.options[el('f'+i).dataset.selected]:el('f'+i).value);
   const [decision,why]=vals.slice(-2);
   line.textContent='説明　'+(why?why+'。':'根拠を選ぼう。')+(decision?(decision==='同じ'?'どちらも同じ確率です。':decision+'の方が起こりやすいです。'):'')};
  el('fields').addEventListener('click',refresh);refresh()
 }
 bindKeyboard();
 typeset()
}
async function hint(){if(locked)return;
 if(level===2){if(await AppModal.confirm('この問題は不正解になり、次の問題に進めます。',{title:'答えを見ますか？',okLabel:'答えを見る',cancelLabel:'やめる'}))check(true);return}
 el('hint').innerHTML='<b>ヒント '+(level+1)+'</b>　'+render(current.hints[level++])+(level===2?'<br>次は答えが表示されます。':'');
 el('actions').firstChild.textContent=level===2?'答えを見る':'次のヒント';el('hint').scrollIntoView({block:'nearest'});typeset()
}
function message(s,m){el('message').textContent=s;m?.focus();return false}
function check(give=false){
 if(locked||!playing)return;
 let v=current,results=[],b=v.board,guess=el('guess')?.value;
 if(b){
  let a=Board.read();if(!a&&!give)return message({treeSelect:'条件に合う枝の先を押して選ぼう。',tree:'図の下の「＋」が付いたボタンで枝をつけよう。',grid:'条件に合うマスを選ぼう。',game:'すべてのマスに記入しよう。',set:'並びを作って「追加」を押そう。'}[b.kind]);
  const notes=[];
  if(a&&b.kind==='tree'&&b.labels.length===3){
   for(const path of b.correct){
    const n=a.filter(x=>x===path).length;
    if(n===1)continue;
    const branch=Array.from(path,(face,i)=>b.labels[i]+'が'+face).join(' → ');
    notes.push(esc(branch+(n===0?' の枝が抜けています。':' の枝が'+n+'本あります。同じ出方は１回だけ数えよう。')));
   }
  }
  results.push({name:b.kind==='treeSelect'?'条件に合う出方':'図の答え',note:notes.join('<br>'),ok:!!a&&[...a].sort().join(',')===[...b.correct].sort().join(','),raw:a?Board.summary(b,a):'未完成',right:Board.summary(b,b.correct)})
 }
 for(const [i,f] of v.fields.entries()){
  let m=el('f'+i),raw=f.options?f.options[m.dataset.selected]:m.value.trim().normalize('NFKC'),ok=false,note='';
  if(!give){
   if(!raw)return message(f.label+'を'+(f.options?'選ぼう。':'入力しよう。'),m);
   if(f.options)ok=raw===f.value;
   else{
    let input=/^\d*\.\d+$/.test(raw)?raw.replace(/(\.\d*?[1-9])0+$/,'$1').replace(/\.0+$/,'.0'):raw;
    let r=GraderCore.gradeNumber(input,f.value,{form:f.form});
    if(r.reason==='tooManyDigits'||r.reason==='tooLong'||input.length>200)return message('数字が長すぎます。分数を使うなど、短く書き直そう。',m);
    if(/[,，、]$|\d(?:\\[:,; ]|\s)+\d/.test(raw)||GraderCore.hasEmptySlot(raw)||GraderCore.isBlank(raw)||/\{\s*\}|[=+\-*/.−,，、](?=\s*(?:\}|$))/.test(raw)||r.reason==='unexpectedEnd')return message('書きかけのところを完成させよう。',m);
    if(r.status==='negDenominator'||/^(?:\\[dt]?frac\{\d+\}\{[-−]\d+\}|\d+\/[-−]\d+)$/.test(raw))return message('△ マイナスは分子か分数の前に書こう。',m);
    ok=r.status==='correct';if(r.reason==='unreduced')note='分子と分母を同じ数で割って約分しよう。';
   }
  }
  results.push({name:f.label,raw:raw||'未回答',math:!f.options,right:f.value,ok,note})
 }
 locked=true;
 let ok=!give&&results.every(r=>r.ok),detail=(guess?'<p>予想　'+esc(guess)+'</p>':'')+results.map(r=>'<div class="rowans"><b class="'+(r.ok?'ok':'bad')+'">'+(r.ok?'○':'×')+' '+esc(r.name)+'</b><br>あなたの答え　'+(r.math&&/\\/.test(r.raw)&&customElements.get('math-field')?'<math-field class="readback" read-only>'+esc(r.raw)+'</math-field>':render(r.raw))+(r.ok?'':'<br>正答　'+render(r.right))+(r.note?'<br>'+r.note:'')+'</div>').join('')+'<p><b>考え方</b><br>'+render(v.explain)+'</p>'+(v.solution?'<details><summary>表で確認する</summary>'+v.solution+'</details>':'')+(v.extra?'<details><summary>もう一歩</summary>'+render(v.extra)+'</details>':'');
 answers.push({q:v,ok,level,detail});
 if(b)Board.reveal();
 el('fields').hidden=true;el('hint').innerHTML='';el('message').textContent='';
 el('feedback').innerHTML='<strong class="'+(ok?'ok':'bad')+'">'+(ok?'正解！':give?'答えを確認しよう（０点）':'不正解')+'</strong>'+detail;
 document.querySelector('.mast > b').textContent=score()+' 点';
 el('actions').innerHTML='<button class="primary" onclick="nextQuestion()">'+(queue.length===answers.length?'結果を見る':'次の問題へ')+'</button>';
 document.querySelector('.answer-scroll').scrollTop=0;typeset()
}
function nextQuestion(){
 if(!locked||!playing)return;
 if(answers.length<queue.length)return show();
 playing=false;record(false);
 UI.result({id,title,total:answers.length,score:score(),solo:answers.filter(a=>a.ok&&!a.level).length,review,miss:answers.length-score(),items:answers.map((a,i)=>'<details class="review-item"><summary><b class="'+(a.ok?'ok':'bad')+'">'+(a.ok?'○':'×')+'</b>　'+(i+1)+'　'+esc(a.q.topic)+(a.level?'　ヒント使用':'')+'</summary><p>'+render(a.q.text)+'</p>'+a.q.visual+a.detail+'</details>').join('')});
 if((score()===answers.length||score()>=4)&&!matchMedia('(prefers-reduced-motion: reduce)').matches)window.confetti?.({particleCount:int(60,100),spread:int(65,100),origin:{y:.65}});
 typeset()
}
home();
