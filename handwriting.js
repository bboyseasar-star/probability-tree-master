// この問題の手書きだけをメモリに保持する。採点・履歴とは独立。
window.Handwriting = (() => {
  'use strict';
  const app=document.getElementById('app');
  const canvas=document.createElement('canvas');
  canvas.id='ink-layer';
  canvas.setAttribute('aria-hidden','true');
  const ctx=canvas.getContext('2d');
  const tools=document.createElement('div');
  tools.id='ink-tools';
  tools.setAttribute('role','group');
  tools.setAttribute('aria-label','手書きメモ');
  const icons={
    pen:['ペン','M4 16 16 4a2.8 2.8 0 0 1 4 4L8 20l-5 1Z M14 6l4 4'],
    erase:['消しゴム','m3 14 10-11 8 7-10 11H8l-5-5Z M8 9l8 7 M11 21h10'],
    undo:['元に戻す','M9 5 3 11l6 6 M4 11h10q7 0 7 8'],
    clear:['全消去','M3 6h18 M9 6V3h6v3 M6 6l1 15h10l1-15 M10 10v7 M14 10v7']
  };
  const controls={};
  for(const [key,[label,path]] of Object.entries(icons)){
    const button=document.createElement('button');
    button.type='button';
    button.dataset.tool=key;
    button.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+path+'"/></svg>'+label;
    tools.append(button);
    controls[key]=button;
  }
  let mode='',stroke=null,history=[],marked=false,frame=0;
  const protectedArea='button,math-field,input,textarea,select,a,[role="button"],label,summary,#ink-tools,.app-modal-overlay,[contenteditable]';
  function sync(){
    for(const key of ['pen','erase'])controls[key].setAttribute('aria-pressed',String(mode===key));
    controls.undo.disabled=!history.length;
    controls.clear.disabled=!marked;
    app.classList.toggle('inking',!!mode);
  }
  function paint(s,a,b){
    ctx.globalCompositeOperation=s.mode==='erase'?'destination-out':'source-over';
    ctx.lineWidth=s.mode==='erase'?24:3;
    ctx.fillStyle=ctx.strokeStyle='#1456dc';
    ctx.lineJoin=ctx.lineCap='round';
    ctx.beginPath();
    if(!b){
      ctx.arc(a.x,a.y,ctx.lineWidth/2,0,Math.PI*2);
      ctx.fill();
    }else{
      ctx.moveTo(a.x,a.y);
      ctx.lineTo(b.x,b.y);
      ctx.stroke();
    }
  }
  function offset(area){
    const el=area&&app.querySelector(area);
    return (el?.scrollTop||0)+(area==='.bd-tree-view'?(app.querySelector('.prompt')?.scrollTop||0):0)+app.scrollTop;
  }
  function replay(){
    frame=0;
    ctx.clearRect(0,0,innerWidth,innerHeight);
    marked=false;
    const start=history.findLastIndex(s=>s.mode==='clear')+1;
    for(let i=start;i<history.length;i++){
      const s=history[i];
      if(s.mode==='pen')marked=true;
      ctx.save();
      const dy=s.top-offset(s.area);
      if(dy&&s.area){
        const el=app.querySelector(s.area);
        if(el){
          const box=el.getBoundingClientRect();
          ctx.beginPath();ctx.rect(0,box.top,innerWidth,box.height);ctx.clip();
        }
      }
      ctx.translate(0,dy);
      paint(s,s.points[0]);
      for(let j=1;j<s.points.length;j++)paint(s,s.points[j-1],s.points[j]);
      ctx.restore();
    }
    sync();
  }
  function resize(){
    if(!canvas.isConnected)return;
    stroke=null;
    const dpr=devicePixelRatio||1;
    const copy=document.createElement('canvas');
    copy.width=canvas.width;copy.height=canvas.height;
    copy.getContext('2d').drawImage(canvas,0,0);
    canvas.width=Math.round(innerWidth*dpr);
    canvas.height=Math.round(innerHeight*dpr);
    ctx.globalCompositeOperation='source-over';
    ctx.drawImage(copy,0,0);
    ctx.setTransform(dpr,0,0,dpr,0,0);
    // 同じCSS座標で線を再構成し、画面外になった線も復元できるようにする。
    replay();
  }
  tools.addEventListener('click',e=>{
    const key=e.target.closest('button')?.dataset.tool;
    if(!key)return;
    stroke=null;
    if(key==='undo'){history.pop();replay();return}
    if(key==='clear'){history.push({mode:'clear'});replay();return}
    mode=mode===key?'':key;
    sync();
  });
  function blocked(el){
    return !el||!app.contains(el)||el.closest(protectedArea)||document.querySelector('.app-modal-overlay:not([hidden])');
  }
  function point(e){return {x:e.clientX,y:e.clientY}}
  document.addEventListener('pointerdown',e=>{
    if(!mode||stroke||e.button!==0||blocked(e.target)||(!marked&&mode==='erase'))return;
    e.preventDefault();
    const area=['.bd-tree-view','.answer-scroll','.prompt'].find(s=>e.target.closest(s));
    stroke={id:e.pointerId,mode,points:[point(e)],area,top:offset(area)};
    history.push(stroke);
    paint(stroke,stroke.points[0]);
    marked=true;
    sync();
  },{capture:true,passive:false});
  function move(e){
    if(!stroke||stroke.id!==e.pointerId)return;
    if(blocked(document.elementFromPoint(e.clientX,e.clientY))){stroke=null;return}
    const a=stroke.points.at(-1),b=point(e);
    if(a.x===b.x&&a.y===b.y)return;
    paint(stroke,a,b);
    stroke.points.push(b);
  }
  document.addEventListener('pointermove',move,true);
  for(const type of ['pointerup','pointercancel','lostpointercapture']){
    document.addEventListener(type,e=>{
      if(stroke?.id!==e.pointerId)return;
      if(type==='pointerup')move(e);
      stroke=null;
    },true);
  }
  window.addEventListener('blur',()=>{stroke=null});
  window.addEventListener('resize',resize);
  document.addEventListener('scroll',e=>{
    if(marked&&!frame&&app.contains(e.target))frame=requestAnimationFrame(replay);
  },true);
  function reset(play){
    if(frame)cancelAnimationFrame(frame);
    frame=0;stroke=null;mode='';history=[];marked=false;
    canvas.remove();tools.remove();canvas.width=1;canvas.height=1;
    sync();
    if(play){app.append(canvas,tools);resize()}
  }
  return {reset};
})();
