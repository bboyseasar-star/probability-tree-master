(() => {
'use strict';
const esc = s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));

const mark = '<span class="emoji-icon">👹</span>';
const mount=(id,view,content)=>{
  const app=document.getElementById('app');
  app.dataset.theme=id;
  app.className=view;
  app.innerHTML=content;
  app.scrollTop=0;
  window.Handwriting.reset(view==='play');
  app.querySelector('h1')?.focus({preventScroll:true});
};
function art(id){
  const die=(x,y,r,points,color)=>'<g transform="translate('+x+' '+y+') rotate('+r+')"><rect x="-39" y="-33" width="78" height="78" rx="15" fill="#172653" opacity=".4"/><rect x="-39" y="-39" width="78" height="78" rx="15" fill="'+color+'"/>'+points.map(([x,y])=>'<circle cx="'+x+'" cy="'+y+'" r="6" fill="#172653"/>').join('')+'</g>';
  const patterns=[[[0,0]],[[-18,-18],[18,18]],[[-18,-18],[0,0],[18,18]],[[-18,-18],[18,18],[-18,18],[18,-18]],[[-18,-18],[18,18],[-18,18],[18,-18],[0,0]]];
  return '<svg class="chance-art" aria-hidden="true" viewBox="0 0 300 190"><g fill="none" stroke="white"><ellipse opacity=".38" cx="150" cy="98" rx="147" ry="54" transform="rotate(-23 150 98)" stroke-width="2" stroke-dasharray="6 6"/><circle cx="148" cy="95" r="91" opacity=".1" fill="white"/><path d="M44 77v22m-11-11h22M257 101v26m-13-13h26M126 12v16m-8-8h16" stroke-width="4" stroke-linecap="round"/></g><g fill="#ffdb76"><circle cx="82" cy="33" r="6"/><circle cx="228" cy="156" r="8"/><path d="M162 145l5 13 13 5-13 5-5 13-5-13-13-5 13-5z"/></g>'+die(193,68,18,patterns[id-1],'#ffdc70')+die(106,103,-16,patterns[4],'white')+'</svg>';
}
function home({id,title,goal,courses,types,history,best,weak,notice}){
  const list=(arr,cls)=>arr.map(name=>'<button class="'+cls+'" data-name="'+esc(name)+'" aria-pressed="false">'+esc(name)+'</button>').join('');
  const logs=history.map(h=>'<li><span>'+esc(h.course)+'<small>'+esc(h.date)+(h.stop?' ・中断':'')+(h.review?' ・復習':'')+'</small></span><b>'+(h.total?esc(h.score)+' / '+esc(h.total):'未回答')+'</b></li>').join('');
  mount(id,'home','<div class="frame"><header class="mast"><span>'+mark+' 中２数学　確率 <b>0'+id+'</b></span><button onclick="help()">使い方</button></header>'+
   '<section class="hero"><div><h1 tabindex="-1">'+esc(title)+'</h1><p>'+esc(goal)+'</p></div>'+art(id)+'</section>'+
   '<div class="dash"><section class="panel courses"><h2>コースを選ぼう（各５問）</h2><div class="course-list">'+list(courses,'course')+'</div><h2>テーマを選んで練習</h2><div class="theme-list">'+list(types,'theme')+'</div>'+
   (weak?'<button class="revisit" data-name="'+esc(weak)+'">もう一度　'+esc(weak)+'</button>':'')+
   '<div class="launch"><span id="selection" aria-live="polite"></span><button id="start-btn" class="primary">スタート！</button></div></section>'+
   '<aside class="panel records"><div class="record-title"><h2>最高点</h2><strong>'+esc(best??'–')+'<small> / 5</small></strong></div><div class="record-title"><h2>学習履歴</h2><button onclick="resetHistory()">履歴を消す</button></div><ul>'+(logs||'<li>５問に挑戦すると、ここに記録が残ります。</li>')+'</ul></aside></div>'+
   '<footer class="home-foot"><span role="status">'+esc(notice)+'</span><a href="legal.html">このアプリについて</a></footer></div>');
  const buttons=[...document.querySelectorAll('.courses [data-name]')];
  const chooseCourse=name=>{
    for(const button of buttons){
      const active=button.dataset.name===name;
      button.classList.toggle('selected',active);
      button.setAttribute('aria-pressed',String(active))
    }
    document.getElementById('selection').textContent=name===courses[0]?'各テーマから１問ずつ':name+'　５問';
    document.getElementById('start-btn').onclick=()=>start(name)
  };
  for(const button of buttons)button.onclick=()=>chooseCourse(button.dataset.name);
  chooseCourse(courses[0])
}
function play({id,title,course,index,total,score,topic,question,board,fields}){
  mount(id,'play','<div class="frame"><header class="mast"><button onclick="goHome()">中断</button><span class="play-title">'+mark+' '+esc(title)+'</span><div class="meter">第 '+index+' 問 / '+total+' 問<progress value="'+index+'" max="'+total+'"></progress></div><b>'+score+' 点</b></header>'+
    '<div class="workspace"><section class="panel answer"><div class="answer-scroll"><div class="topic">'+esc(course)+'　·　'+esc(topic)+'</div><h1 tabindex="-1" class="question">'+question+'</h1><div id="fields">'+fields+'</div><div id="hint" aria-live="polite"></div><div id="feedback" class="feedback" aria-live="polite"></div></div><div id="message" role="alert"></div><div id="actions"><button class="secondary" onclick="hint()">ヒント</button><button class="primary" onclick="check()">判定する</button></div></section>'+
    '<aside class="panel prompt"><div id="board">'+board+'</div><details class="memo" open><summary>考えるメモ</summary><textarea id="note" aria-label="考えるメモ" maxlength="900" placeholder="ここに入力するか、右下のペンで画面に書こう" spellcheck="false"></textarea><small>採点には含みません。次の問題で消えます。</small></details></aside></div></div>');
}
function result({id,title,score,total,solo,review,items,miss}){
  const headline=miss===0?(solo===total?'自力で全問正解！':'全問正解！'):(!review&&score>=4?'クリア！':'解き方をふり返ろう');
  mount(id,'result','<div class="frame"><header class="mast"><span>'+mark+' '+esc(title)+'</span><button onclick="goHome()">ホームへ</button></header><section class="hero"><div><h1 tabindex="-1">'+headline+'</h1><p>'+(review?'復習':'今回の記録')+'　ヒントなしで '+solo+' 問正解</p></div><div class="points">'+score+'<small> / '+total+' 点</small></div></section><section class="panel review-list">'+items+'</section><div class="result-actions">'+(miss?'<button class="primary" onclick="retry()">まちがえた '+miss+' 問を復習</button>':'')+'<button class="'+(miss?'secondary':'primary')+'" onclick="again()">新しい５問</button></div></div>');
}
window.UI={home,play,result};
})();
