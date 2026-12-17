'use strict';
// 生成時だけ種を固定。復習では生成済みの問題をそのまま使う。
let draw=()=>Math.random();
function randomSource(seed){
 return ()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
}
const seq=n=>Array.from({length:n},(_,i)=>i+1),pick=a=>a[Math.floor(draw()*a.length)],int=(a,b)=>a+Math.floor(draw()*(b-a+1));
function mix(a){let v=[...a];for(let i=v.length-1;i>0;i--){let j=int(0,i);[v[i],v[j]]=[v[j],v[i]]}return v}
const gcd=(a,b)=>b?gcd(b,a%b):a,rat=(a,b)=>{let d=gcd(a,b);return b===d?String(a/d):a/d+'/'+(b/d)};
const pairs=(a,b=a)=>a.flatMap(x=>b.map(y=>[x,y])), dice=pairs(seq(6)), count=(a,f)=>a.filter(f).length;
const paths=(opts,n)=>n?paths(opts,n-1).flatMap(p=>opts.map(x=>p+x)):[''];
const num=(label,value,unit='通り')=>({label,unit,value:String(value),form:'integer'}),prob=(a,b,label)=>({label,value:rat(a,b),form:'any'}),choice=(label,value,...bad)=>({label,value,options:mix([value,...bad])});
const q=(text,fields,explain,h1,h2,board=null,visual='')=>({text,fields,explain,hints:[h1,h2],board,visual});
const table=rows=>'<table class="data">'+rows.map((r,i)=>'<tr>'+r.map(v=>i?'<td>'+v+'</td>':'<th>'+v+'</th>').join('')+'</tr>').join('')+'</table>';
const blocks=arr=>'<div class="tokens">'+arr.map(v=>'<span>'+v+'</span>').join('')+'</div>';

function makeSet(name,previous=[],seed=Math.floor(Math.random()*4294967296)){
 const saved=draw;draw=randomSource(seed);
 try{return selectSet(name,previous).map((v,i)=>({...v,seed,version:1,slot:i}))}finally{draw=saved}
}
function selectSet(name,previous){
 const k=types.indexOf(name),p=courses.indexOf(name);
 let out=[],used=new Set(),last=new Set(previous);
 for(let i=0;i<120&&(k<0||out.length<5);i++){
  const line=p>0?sheet(p):standard(), indexed=line.map((v,j)=>({...v,topic:p>0?name:types[j],key:v.text+'|'+v.fields.map(f=>f.label+'='+f.value).join(',')+'|'+(v.board?.parents||'')}));
  if(k<0){
   const overlap=list=>list.filter(v=>last.has(v.key)).length;
   if(!out.length||overlap(indexed)<overlap(out))out=indexed;
   if(i>=12||!overlap(out))break
  }
  else {let v=indexed[k];if(used.has(v.key)||i<12&&last.has(v.key))continue;out.push(v);used.add(v.key)}
 }
 if(out.length<5)for(const v of standard().map((v,j)=>({...v,topic:types[j],key:v.text})))if(!out.some(x=>x.text===v.text)&&out.length<5)out.push(v);
 return out
}
