/* 確率の操作図。解答の照合は画面上の順序とは独立に行う。 */
window.Board = (() => {
  'use strict';
  let root, b, branches, chosen, draft, locked, parent, ink, range, from, undo, note;
  const rows = [1,2,3,4,5,6];
  const marks = ['Ａ','Ｂ','引',''];
  const btn = (id, text, on=false, disabled=false, label='') =>
    `<button type="button" data-key="${id}" class="${on?'bd-on':''}" ${disabled||locked?'disabled':''} ${label?'aria-label="'+label+'"':''}>${text}</button>`;
  const line = (...items) => '<div class="bd-line">'+items.join('')+'</div>';
  const legend = '✓ 正解　＋ もれ　× 余分';
  function mount(el, board) {
    root=el; b=board; branches=[]; chosen=new Set(); draft=''; locked=range=false;
    parent=b.parents?.[0]; ink='Ａ'; from=note=''; undo=[];
    root.classList.add('bd-root');
    root.onclick = e => {
      const key=e.target.closest('button[data-key]')?.dataset.key;
      if(key && !locked) act(key);
    };
    root.onkeydown = e => {
      const arrows={ArrowUp:-10,ArrowDown:10,ArrowLeft:-1,ArrowRight:1};
      const key=e.target.dataset.key;
      if(!locked && key?.startsWith('cell') && arrows[e.key]){
        e.preventDefault();
        root.querySelector('[data-key="cell'+(+key.slice(4)+arrows[e.key])+'"]')?.focus();
      }
    };
    render();
  }
  function read(){
    if(b.kind==='tree') return branches.length ? branches.slice() : null;
    if(!chosen.size || draft || from || (b.kind==='game'&&chosen.size!==36)) return null;
    return Array.from(chosen);
  }
  function toggle(x){ if(chosen.has(x)) chosen.delete(x); else chosen.add(x); }
  function act(key) {
    note='';
    if(key.startsWith('pick')){
      const option=b.options[+key.slice(4)];
      if(b.kind==='tree'){
        branches.push(parent+option);
        note=option+'の枝をつけました。';
      }
      else if(draft.length < b.size) draft+=option;
    } else if(key.startsWith('remove')){
      const [removed]=branches.splice(Number(key.slice(6)),1);
      parent=removed.slice(0,-1);
      note=removed.at(-1)+'の枝を消しました。';
      key='parent'+parent;
    } else if(key.startsWith('leaf')) toggle(key.slice(4));
    else if(key==='back') draft=draft.slice(0,-1);
    else if(key==='add'){
      const x=b.unordered?[...draft].sort((a,c)=>b.options.indexOf(a)-b.options.indexOf(c)).join(''):draft;
      if(chosen.has(x)) note='同じ組があるよ。';
      else chosen.add(x);
      draft='';
    } else if(key.startsWith('del')) chosen.delete(key.slice(3));
    else if(key.startsWith('parent')) parent=key.slice(6);
    else if(key==='range'){range=!range;from='';}
    else if(key.startsWith('ink')){ink=marks[+key.slice(3)];from='';}
    else if(key==='undo'){if(from)from=''; else if(undo.length)chosen=undo.pop();}
    else if(key.startsWith('cell')){
      const cell=key.slice(4);
      if(b.kind==='grid') toggle(cell);
      else if(range && !from) from=cell;
      else if(from && cell[0]!==from[0]) note='同じ行の終点を押そう。';
      else {
        undo.push(new Set(chosen));
        const first=+(from||cell)[1], last=+cell[1];
        for(let j=Math.min(first,last); j<=Math.max(first,last); j++){
          const id=cell[0]+j;
          marks.forEach(m=>chosen.delete(id+m));
          if(ink) chosen.add(id+ink);
        }
        from='';
      }
    }
    render(key);
  }
  function render(key) {
    const y=root.scrollTop, treeY=root.querySelector('.bd-tree-view')?.scrollTop||0;
    const tree=b.kind==='tree'||b.kind==='treeSelect';
    root.innerHTML=(b.kind==='set'?setHTML():tree?treeHTML():gridHTML())+
      (tree?'':'<div class="bd-note" aria-live="polite">'+note+'</div>');
    root.scrollTop=y;
    if(b.kind==='tree'&&!locked){
      const left=document.getElementById('tree-guide');
      if(left){
        const touched=b.parents.filter(p=>branches.some(path=>path.startsWith(p)));
        const stage=!branches.length?0:touched.length<b.parents.length?1:2;
        left.querySelectorAll('li').forEach((li,i)=>li.classList.toggle('now',i===stage));
        const msg=document.getElementById('message');
        if(msg)msg.textContent='';
        const live=left.querySelector('[role=status]');
        live.textContent=note+(stage===0?'まず、図の下の「＋」が付いたボタンを押そう。':stage===1?(touched.includes(parent)?'同じ枠に続けてつけられるよ。終わったら点線の枠を押そう。':'図の下のボタンで、この枠にも枝をつけよう。'):'枝のもれや重なりがないか確認したら「判定する」を押そう。');
      }
    }
    if(b.kind==='treeSelect'&&key)document.getElementById('message').textContent='';
    const view=root.querySelector('.bd-tree-view');
    if(view){
      view.scrollTop=treeY;
      const focus=view.querySelector('.bd-parent .bd-on');
      if(focus&&key){
        const center=focus.parentElement.offsetTop;
        const pad=Math.min(view.clientHeight/2,64);
        if(center-pad<view.scrollTop)view.scrollTop=center-pad;
        if(center+pad>view.scrollTop+view.clientHeight)view.scrollTop=center+pad-view.clientHeight;
      }
    }
    if(key) root.querySelector('[data-key="'+key+'"]:not(:disabled)')?.focus({preventScroll:true});
  }
  function status(x,text=x) {
    if(!locked) return x;
    const ok=b.correct.includes(x), hit=chosen.has(x);
    return `<span class="bd-${ok?(hit?'good':'miss'):'error'}">${ok?(hit?'✓':'＋') :'×'}${text}</span>`;
  }
  function setHTML(){
    const list=[...new Set([...chosen,...locked?b.correct:[]])];
    const tools=locked?legend:('順に押して、できたら「追加」'+line(...b.options.map((x,i)=>
      btn('pick'+i,x,false,draft.length===b.size||(b.repeat===false&&draft.includes(x)))))+
      line('<strong class="bd-draft">'+(draft||'…')+'</strong>',btn('back','１字戻す',false,!draft),btn('add','追加',true,draft.length!==b.size)));
    return tools+'<div class="bd-list">'+list.map(x=>locked?status(x):btn('del'+x,x+' ×',false,false,x+'を取り消す')).join('')+'</div>';
  }
  function treeHTML(){
    const fixed=b.fixed||[], select=b.kind==='treeSelect';
    const parents=[...new Set([...fixed.map(x=>x.slice(0,-1)),...b.parents])].sort((a,c)=>
      [...a].reduce((delta,x,i)=>delta||b.options.indexOf(x)-b.options.indexOf(c[i]),0));
    // １経路の終点ごとに１行。線とラベルには同じ座標を使う。
    const coins=parents[0].length===2;
    const columns=coins?[19,50,85]:[30,82];
    const mid=columns.at(-2), end=columns.at(-1);
    const step=48;
    const route=p=>b.labels[0]+'が'+p[0]+' → '+b.labels[1]+'が'+p[1];
    let height=0;
    const groups=parents.map(p=>{
      const editable=b.parents.includes(p);
      const indices=branches.map((path,i)=>path.startsWith(p)?i:-1).filter(i=>i>=0);
      const kids=editable?indices.map(i=>branches[i]):fixed.filter(x=>x.startsWith(p));
      if(locked&&editable){
        for(const path of b.correct){
          if(path.startsWith(p)&&!kids.includes(path))kids.push(path);
        }
      }
      const band=Math.max(2,kids.length)*step;
      height+=band;
      return {p,kids,editable,indices,y:height-band/2};
    });
    let lines='', nodes='';
    const edge=(x,y,x2,y2,active=false)=>{
      lines+='<line x1="'+x+'%" y1="'+y+'" x2="'+x2+'%" y2="'+y2+'" class="'+(active?'bd-active-edge':'')+'"/>';
    };
    const node=(x,y,cls,html,path='')=>{
      nodes+='<div class="bd-node '+cls+'" style="left:'+x+'%;top:'+y+'px" data-path="'+path+'">'+html+'</div>';
    };
    node(3,height/2,'bd-origin','');
    groups.forEach(({p,kids,editable,indices,y},i)=>{
      const active=!locked&&parent===p;
      if(coins){
        const center=(groups[i-i%2].y+groups[i-i%2+1].y)/2;
        if(i%2===0){
          edge(3,height/2,columns[0],center);
          node(columns[0],center,'bd-fixed',p[0],p[0]);
        }
        edge(columns[0],center,mid,y,active);
      }else edge(3,height/2,mid,y,active);
      const label=route(p)+'の先を編集';
      const badge=active?'<small>選択中</small>':'';
      const prompt=editable&&!locked&&!kids.length
        ?'<span aria-hidden="true" class="bd-callout">'+(active?'↓ 下で選ぶ':branches.length?'ここを押す':'次はここ')+'</span>':'';
      node(mid,y,editable?'bd-parent':'bd-fixed',
        editable?badge+'<button type="button" data-key="parent'+p+'" aria-label="'+label+'" aria-pressed="'+active+'" class="'+(active?'bd-on':'')+'" '+(locked?'disabled':'')+'>'+p.at(-1)+prompt+'</button>':p.at(-1),p);
      kids.forEach((path,j)=>{
        const leafY=y+(j-(kids.length-1)/2)*step;
        edge(mid,y,end,leafY,active);
        const value=path.at(-1);
        let html=value;
        const label=route(p)+' → '+b.labels[2]+'が'+value;
        if(select){
          const on=chosen.has(path);
          html=locked?(on||b.correct.includes(path)?status(path,value):value):
            '<button type="button" data-key="leaf'+path+'" aria-label="'+label+'" aria-pressed="'+on+'" class="'+(on?'bd-on':'')+'">'+(on?'✓ ':'')+value+'</button>';
        }else if(editable){
          if(locked){
            const miss=!branches.includes(path), extra=kids.indexOf(path)!==j||!b.correct.includes(path);
            html='<span class="bd-'+(extra?'error':miss?'miss':'good')+'">'+(extra?'×':miss?'＋':'✓')+value+'</span>';
          }else{
            const index=indices[j];
            html=btn('remove'+index,value+' ×',false,false,label+'の枝を消す');
          }
        }
        node(end,leafY,'bd-leaf'+(active?' bd-current':'')+(!locked&&(editable||select)?' bd-action':''),html,path);
      });
    });
    const head=b.labels.map((label,i)=>'<b style="left:'+columns[i]+'%">'+label+'</b>').join('');
    const controls=locked?legend:select?
      '<div class="bd-route">条件に合う枝の右端を押そう。</div><div class="bd-tip">もう一度押すと選択を外せます。</div>':
      '<div class="bd-route" aria-live="polite">'+route(parent)+' → '+b.labels[2]+'は？</div>'+
      line(...b.options.map((x,i)=>btn('pick'+i,'＋ '+x,false,false,x+'の枝をつける'))) +
      '<div class="bd-tip">押すたびに１本追加。枝の先の「×」で消せます。</div>';
    return '<div class="bd-head">'+head+'</div>'+
      '<div class="bd-tree-view"><div class="bd-tree '+(coins?'bd-coins':'bd-lots')+'" style="height:'+height+'px;--bd-step:'+step+'px">'+
      '<svg aria-hidden="true" width="100%" height="100%">'+lines+'</svg>'+nodes+'</div></div>'+
      '<div class="bd-tools">'+controls+'</div>';
  }
  function gridHTML(){
    const game=b.kind==='game';
    const controls=game?line(...['Ａ勝ち','Ｂ勝ち','引き分け','消す'].map((x,i)=>btn('ink'+i,x,ink===marks[i])))+
      line(btn('range','横にまとめて',range),btn('undo','戻す',false,!from&&!undo.length),range?(from?'終点を押す':'始点を押す'):''):'当てはまるマスをすべて押そう。';
    const axes=game?['Ａ','Ｂ']:['赤','青'];
    const header='<span>'+axes.join('＼')+'</span>'+rows.map(x=>'<b>'+x+'</b>').join('');
    return (locked?(game?'× のマスは正しい印に直しました。':legend):controls)+'<div class="bd-grid">'+header+rows.map(i=>'<strong>'+i+'</strong>'+rows.map(j=>{
      const c=''+i+j, label=axes[0]+i+'、'+axes[1]+j;
      const answer=locked&&b.correct.find(t=>t.startsWith(c));
      const val=[...chosen].find(t=>t.startsWith(c));
      const wrong=locked&&answer!==val;
      const symbol=game?(wrong?'×':'')+(locked?answer.at(-1):val?.at(-1)||''):(wrong?(answer?'＋':'×'):val?'✓':'');
      return '<div class="'+(wrong?(!game&&answer?'bd-miss':'bd-error'):locked&&val?'bd-good':from===c?'bd-anchor':'')+'">'+btn('cell'+c,symbol,!!val,false,label+' '+(symbol||'空白'))+'</div>';
    }).join('')).join('')+'</div>';
  }
  function summary(board,value) {
    if(!value?.length) return '未入力';
    const sorted=[...value].sort();
    if(board.kind==='game') return rows.map(i=>i+'行 '+rows.map(j=>sorted.find(x=>x.startsWith(''+i+j))?.at(-1)||'・').join('')).join('　');
    if(board.kind==='grid') return sorted.map(x=>'('+x[0]+', '+x[1]+')').join(' ');
    return sorted.join('、');
  }
  function reveal(){locked=true;note=from='';render();}
  return {mount,read,reveal,summary};
})();
