(function(){
var A=window.CMP||[],by={};A.forEach(function(r){by[r.id]=r});
var sel=[],MAX=3;
function esc(s){return String(s==null?'':s).replace(/[&<>"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]})}
function $(id){return document.getElementById(id)}
function fromUrl(){var p;try{p=new URLSearchParams(location.search)}catch(e){return []}var o=[];['a','b','c'].forEach(function(k){var v=p.get(k);if(v&&by[v]&&o.indexOf(v)<0)o.push(v)});return o}
function toUrl(){try{var p=new URLSearchParams();sel.forEach(function(id,i){p.set('abc'.charAt(i),id)});var q=p.toString();history.replaceState(null,'',location.pathname+(q?'?'+q:''))}catch(e){}}
function kana(s){return String(s).toLowerCase().replace(/[\u30a1-\u30f6]/g,function(c){return String.fromCharCode(c.charCodeAt(0)-96)}).replace(/[\s\u3000.\-・;:]/g,'')}
function sug(){
var q=kana($('cq').value),box=$('cs'),head=$('csh'),list=[];
if(sel.length>=MAX){box.innerHTML='';head.textContent='';return}
if(q){list=A.filter(function(r){return sel.indexOf(r.id)<0&&(kana(r.n).indexOf(q)>-1||kana(r.c).indexOf(q)>-1)});head.textContent=list.length?'名前を押すと、比べる中に入ります。':'見つかりませんでした。名前の一部で探してみてください。'}
else if(sel.length){var c=by[sel[sel.length-1]].c;list=A.filter(function(r){return sel.indexOf(r.id)<0&&r.c===c});head.textContent=list.length?'同じ種類（'+c+'）のAI':''}
else{head.textContent=''}
box.innerHTML=list.slice(0,12).map(function(r){return '<li><button type="button" data-add="'+esc(r.id)+'">'+esc(r.n)+'<small>'+esc(r.c)+'</small></button></li>'}).join('');
}
function cell(r,inner){return '<div class="cmp-c"><span class="cmp-n">'+esc(r.n)+'</span>'+inner+'</div>'}
function lab(l,t){return (l?'<b>'+esc(l)+'。</b>':'')+esc(t)}
function draw(){
$('chips').innerHTML=sel.map(function(id){return '<button type="button" data-del="'+esc(id)+'" aria-label="'+esc(by[id].n)+'を外す">'+esc(by[id].n)+'　×</button>'}).join('');
$('pickw').hidden=sel.length>=MAX;
$('hint').textContent=sel.length===0?'比べたいAIを、2つか3つ選んでください。':(sel.length===1?'もう1つ選ぶと、並べて見られます。':(sel.length>=MAX?'3つまで並べられます。入れ替えるときは、上の名前を押して外してください。':''));
var R=sel.map(function(id){return by[id]}),out='';
if(R.length>=1){
var rows=[
['このAIは',function(r){return esc(r.w||'')+'<br><span class="k">'+(r.lt?'かんたん掲載':'くわしく調べた')+'</span> <span class="k">'+esc(r.c)+'</span>'},''],
['無料',function(r){return lab(r.fl,r.fn)},'row2'],
['料金',function(r){return '<b>'+esc(r.pr)+'</b>'+(r.pl?'<br>'+esc(r.pl):'')},'row2'],
['登録',function(r){return lab(r.rl,r.rn)},'row2'],
['日本語',function(r){return esc(r.jn)},'row2'],
['アプリ',function(r){return esc(r.an)},'row2'],
['運営',function(r){return esc(r.o||'公式ページで確かめられていません')},'row2'],
['ひらく',function(r){return '<div class="go">'+(r.u?'<a class="main" href="'+esc(r.u)+'" target="_blank" rel="noopener noreferrer">公式サイト</a>':'')+(r.p?'<a href="../'+esc(r.p)+'">'+(r.lt?'このAIのページ':'くわしいページ')+'</a>':'')+'</div>'},'row2']
];
out=rows.map(function(x){return '<h3>'+x[0]+'</h3><div class="cmp-r '+x[2]+'">'+R.map(function(r){return cell(r,x[1](r))}).join('')+'</div>'}).join('');
}
var c=$('cmp');c.style.setProperty('--n',Math.max(1,R.length));c.innerHTML=out;
document.title=(R.length>=2?R.map(function(r){return r.n}).join(' と ')+' を比べる':'AIを比べる')+'｜Dumera';
sug();
}
document.addEventListener('click',function(ev){
var a=ev.target.closest('[data-add]'),d=ev.target.closest('[data-del]');
if(a&&sel.length<MAX&&by[a.dataset.add]&&sel.indexOf(a.dataset.add)<0){sel.push(a.dataset.add);$('cq').value='';toUrl();draw()}
else if(d){sel=sel.filter(function(x){return x!==d.dataset.del});toUrl();draw()}
});
$('cq').addEventListener('input',sug);
sel=fromUrl().slice(0,MAX);draw();
})();
