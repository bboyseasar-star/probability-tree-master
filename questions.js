const id=2,title='樹形図と場合の数',goal='順番を区別するか考えて、もれなく、重なりなく数えよう。',courses=['総合練習','硬貨の樹形図','２人・２枚の選び方'],types=['並びを作る','２桁の数','役割を決める','順序のない組','戻す・戻さない'];
const coin=['表','裏'],abc=[...'ＡＢＣＤＥＦ'];
const group=(options,correct,unordered=true)=>({kind:'set',options,correct,unordered,repeat:false,size:2});
function team(){
 let n=int(3,6),names=abc.slice(0,n),[x,y,z]=mix(names),base=names.join('、')+'の'+n+'人から、くじで',den=n*(n-1),g=den/2,comb=pairs(names).filter(([a,b])=>a<b).map(t=>t.join(''));
 return {n,names,x,y,z,base,den,g,comb}
}
function standard(){
 let n=int(2,3),face=pick(coin),t=int(1,n),adj=draw()<.35,all=paths(coin,n),cond=adj?face+'が２回以上続く':face+'がちょうど'+t+'回',right=all.filter(v=>adj?v.includes(face+face):count([...v],x=>x===face)===t);
 let digits=mix(seq(9)).slice(0,int(3,5)).sort(),values=pairs(digits).filter(([a,b])=>a!==b).map(([a,b])=>10*a+b),k=pick(digits.slice(1))*10,j=int(0,4),valid=values.filter(x=>[x>=k,x%2===0,x%2===1,x%3===0,x%10<Math.floor(x/10)][j]);
 if(!valid.length||valid.length===values.length){j=0;valid=values.filter(x=>x>=k)}
 let u=team(),{x,y,z,den,g,base}=u,one=draw()<.45,a=int(1,3),b=int(1,3),back=draw()<.5,draws=pairs(seq(a+b)).filter(([x,y])=>back||x!==y),f=int(0,3),m=count(draws,([x,y])=>[(x<=a)===(y<=a),(x<=a)!==(y<=a),x<=a&&y>a,x<=a||y<=a][f]);
 let first=q(`硬貨を${n}回投げる。${cond}並びをすべて登録し、確率を求めよう。`,[prob(right.length,all.length,cond+'出る確率')],`全部で${all.length}通り。${right.join('、')}の${right.length}通りが条件に合う。`,'１回目を表と裏に分けよう。','それぞれの先でも、表と裏に分けよう。',{kind:'set',options:coin,size:n,repeat:true,correct:right});
 if(draw()<.25){
 let [l,r,w]=mix(abc).slice(0,3),o=[l,r,w],s=paths(o,3).filter(v=>new Set(v).size===3&&Math.abs(v.indexOf(l)-v.indexOf(r))===1);
 first=q(o.join('、')+'を無作為に１列に並べる。'+l+'と'+r+'が隣り合う並びをすべて登録し、その確率を求めよう。',[prob(s.length,6,l+'と'+r+'が隣り合う確率')],'全６通り。２枚をまとめ、左右と並び順を入れ替えて４通り。','指定の２枚を１組にしよう。','組の中の順番も入れ替えよう。',{kind:'set',options:o,size:3,repeat:false,correct:s})}
 let third=q(base+`司会と記録を１人ずつ選ぶ。兼任はしない。司会が${x}、記録が${y}となる確率は？`,[prob(1,den,'司会が'+x+'、記録が'+y+'になる確率')],`司会は${u.n}人、記録は残り${u.n-1}人。${den}通りのうち指定された１通り。`,'２人の役割を交換してもよいかな？','司会を先に決めてから記録を選ぼう。');
 if(draw()<.2){let l=int(2,4),r=int(2,4);third=q(`赤班${l}人と青班${r}人からくじで１人ずつ選ぶ。赤班のＡと青班のＢが選ばれる確率は？`,[prob(1,l*r,'ＡとＢが選ばれる確率')],`赤班の１人ごとに青班の候補が${r}人。全${l*r}通りのうち１通り。`,'班を分けて考えよう。','赤班の人を決めると青班には何人いる？')}
 return [first,
 q(`${digits.join('、')}の札を１枚ずつ戻さず２回引き、順に十の位、一の位とする。できた数が${[k+'以上','偶数','奇数','３の倍数','十の位の方が大きい数'][j]}になる確率は？`,[prob(valid.length,values.length,['できた数が'+k+'以上になる','偶数になる','奇数になる','３の倍数になる','十の位が一の位より大きくなる'][j]+'確率')],`全${values.length}通り。該当するのは${valid.join('、')}。`,'十の位を１つ決めてみよう。','一の位には残りの札だけを使おう。',null,blocks(digits)),third,
 q(base+`役割のない代表２人を選ぶ。${one?z+'が含まれる':x+'と'+y+'が選ばれる'}確率は？`,[prob(one?u.n-1:1,g,(one?z+'が代表に選ばれる':x+'と'+y+'が代表に選ばれる')+'確率')],`全${g}組。${one?'相手を選ぶ方法は'+(u.n-1)+'通り。':'２人の順番を入れ替えても同じ１組。'}`,'代表には役割の違いがあるかな？','順に選んだ場合の数を２で割って組の数を求めよう。'),
 q(`赤${a}個、青${b}個の球を混ぜて１個取る。球を${back?'戻して再び混ぜ':'戻さずに'}もう１個取る。${['同じ色になる','異なる色になる','赤、青の順になる','少なくとも１個は赤になる'][f]}確率は？`,[prob(m,draws.length,['２個が同じ色になる','２個が違う色になる','赤、青の順になる','少なくとも１個が赤になる'][f]+'確率')],`１回目は${a+b}通り、２回目は${a+b-(back?0:1)}通り。赤から始まる該当例は${count(draws,([x,y])=>x<=a&&[y<=a,y>a,y>a,true][f])}通り。全${draws.length}通り中${m}通り。`,'同じ色の球も１個ずつ区別しよう。','２回目に選べる球の数を確認しよう。')]}
function sheet(p){
 if(p===1){
 let coins=mix([5,10,50,100,500]).slice(0,3).sort((a,b)=>a-b),labels=coins.map(x=>x+'円'),base=labels.join('、')+'の硬貨を１枚ずつ同時に投げる。',all=paths(coin,3),sums=all.map(v=>coins.reduce((s,x,i)=>s+(v[i]==='表'?x:0),0)).sort((a,b)=>a-b),t=pick(sums.slice(1,-1)),j=int(0,2),hits=sums.filter(x=>[x>=t,x<=t,x===t][j]),f=pick(coin),k=int(2,5),two=mix(seq(6)).slice(0,2),l=int(7,12);
 const condition=pick(['表がちょうど２枚','裏がちょうど２枚','３枚とも同じ面','表が少なくとも１枚','裏が少なくとも１枚']);
 const matches=all.filter(path=>{
  if(condition==='３枚とも同じ面')return new Set(path).size===1;
  const n=count([...path],x=>x===condition[0]);
  return condition.includes('ちょうど')?n===2:n>=1;
 });
 return [q('１〜６のさいころを１回投げる。次の確率を求めよう。',[prob(2,6,two.join('か')+'の目が出る確率'),prob(Math.floor(6/k),6,k+'の倍数の目が出る確率')],`指定の２つは６通り中２通り。${k}の倍数は${seq(6).filter(x=>x%k===0).join('、')}。`,'１から６まで書き出そう。','それぞれの条件で別々に数えよう。'),
 q('１〜６のさいころで、次の確率を求めよう。',[prob(1,1,l+'未満の目が出る確率'),prob(0,1,l+'以上の目が出る確率')],'すべての目が'+l+'未満。','目の最大値は？','６と境界を比べよう。'),
 q(base+'図の名前を選ぼう。枠で囲まれたところから、もれも重なりもないように枝をつけよう。',[choice('硬貨の表と裏を枝で表した図の名前は？','樹形図','度数分布表','箱ひげ図')],'最後の硬貨にも表と裏の両方がある。親の枝ごとに２本ずつ付ける。','左から１枚ずつ確認しよう。','最後の硬貨の結果は前の硬貨に左右されないよ。',{kind:'tree',labels,options:coin,parents:coin.map(x=>f+x),fixed:all.filter(s=>s[0]!==f),correct:all.filter(s=>s[0]===f)}),
 q(base+condition+'になる場合をすべて選び、確率を求めよう。',[num('３枚の硬貨の表と裏の出方は全部で何通り？',all.length),prob(matches.length,all.length,condition+'になる確率')],`${labels.join('、')}の順に読むと、条件に合うのは${matches.join('、')}。全部で２×２×２＝８通りのうち${matches.length}通りなので、確率は${rat(matches.length,all.length)}。`,'左から右へ枝をたどって、３枚の面を順に読もう。',condition.includes('少なくとも')?'１枚も出ない場合を除こう。':condition.includes('ちょうど')?'残りの１枚がどの硬貨かで分けよう。':'すべて表の場合と、すべて裏の場合を探そう。',{kind:'treeSelect',labels,options:coin,parents:[],fixed:all,correct:matches}),
 q(base+`表になった硬貨の合計が${t}円${['以上','以下','ちょうど'][j]}になる確率は？`,[prob(hits.length,8,'表の硬貨の合計が'+t+'円'+['以上','以下','ちょうど'][j]+'になる確率')],`８通りの合計金額のうち条件に合うのは${hits.join('、')}円。`,'裏になった硬貨は０円で考えよう。','一番高い硬貨の表と裏で分けよう。')]}
 let {n,names,x,y,z,base,g,comb}=team(),a=base+'同じ役割の係を２人選ぶ。',N=int(4,6),nums=seq(N).map(String),k=int(2,5),b='１〜'+N+'の数札を１枚ずつ袋に入れ、よく混ぜて２枚同時に取る。',all=pairs(nums).filter(([x,y])=>x<y),hit=all.filter(([x,y])=>(+x + +y)%k===0).map(t=>t.join(''));
 return [q(a+'すべての組を登録して、組の数も答えよう。',[num('係の２人の選び方は全部で何組？',g,'組')],`${n}×${n-1}÷２＝${g}組。`,'最初の人を固定して考えよう。','入れ替えた組は１つと数えよう。',group(names,comb)),
 q(a+x+'と'+y+'が選ばれる確率は？',[prob(1,g,x+'と'+y+'が係に選ばれる確率')],g+'組のうち指定の１組。','２人に別々の役割はあるかな？','順序を入れ替えても同じ組だね。'),
 q(a+z+'が選ばれる確率は？',[prob(n-1,g,z+'が係に選ばれる確率')],`${g}組のうち相手の選び方は${n-1}通り。`,'指定された１人を固定しよう。','残りは何人？'),
 q(b+'何組の取り方がある？',[num('同時に取る２枚の札の組は全部で何組？',all.length,'組')],`${N}×${N-1}÷２＝${all.length}組。`,'２枚の順は関係あるかな？','小さい方の数を１から順に決めよう。'),
 q(b+`和が${k}の倍数になる組をすべて登録し、確率を求めよう。`,[prob(hit.length,all.length,'２枚の札の和が'+k+'の倍数になる確率')],`全${all.length}組中${hit.length}組。２枚を交換しても和は同じ。`,'同じ札は２枚使えないよ。','小さい方を１に決めたときから調べよう。',group(nums,hit))]}

