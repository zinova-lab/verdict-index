(function(){
var A=window.CMP||[],L=window.CMPL||{},by={};A.forEach(function(r){by[r.id]=r});
var sel=[],MAX=3;
function esc(s){return String(s==null?'':s).replace(/[&<>"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]})}
function $(id){return document.getElementById(id)}
function fill(t,o){return String(t).replace(/\{(\w+)\}/g,function(m,k){return o[k]==null?'':o[k]})}
function fromUrl(){var p;try{p=new URLSearchParams(location.search)}catch(e){return []}var o=[];['a','b','c'].forEach(function(k){var v=p.get(k);if(v&&by[v]&&o.indexOf(v)<0)o.push(v)});return o}
function toUrl(){try{var p=new URLSearchParams();sel.forEach(function(id,i){p.set('abc'.charAt(i),id)});var q=p.toString();history.replaceState(null,'',location.pathname+(q?'?'+q:''))}catch(e){}}
function kana(s){return String(s).toLowerCase().replace(/[\u30a1-\u30f6]/g,function(c){return String.fromCharCode(c.charCodeAt(0)-96)}).replace(/[\s\u3000.\-・;:]/g,'')}
function sug(){
var q=kana($('cq').value),box=$('cs'),head=$('csh'),list=[];
if(sel.length>=MAX){box.innerHTML='';head.textContent='';return}
if(q){var a1=[],a2=[],a3=[];A.forEach(function(r){if(sel.indexOf(r.id)>-1)return;var n=kana(r.n);if(n.indexOf(q)===0)a1.push(r);else if(n.indexOf(q)>-1)a2.push(r);else if(kana(r.c).indexOf(q)>-1)a3.push(r)});list=a1.concat(a2,a3);head.textContent=list.length?L.sugq:L.nf}
else if(sel.length){var c=by[sel[sel.length-1]].c;list=A.filter(function(r){return sel.indexOf(r.id)<0&&r.c===c});head.textContent=list.length?fill(L.same,{c:c}):''}
else{head.textContent=''}
box.innerHTML=list.slice(0,12).map(function(r){return '<li><button type="button" data-add="'+esc(r.id)+'">'+esc(r.n)+'<small>'+esc(r.c)+'</small></button></li>'}).join('');
}
function cell(r,inner){return '<div class="cmp-c"><span class="cmp-n">'+esc(r.n)+'</span>'+inner+'</div>'}
function lab(l,t){return (l?'<b>'+esc(l)+esc(L.dot)+'</b>':'')+esc(t)}
function draw(){
$('chips').innerHTML=sel.map(function(id){return '<button type="button" data-del="'+esc(id)+'" aria-label="'+esc(fill(L.del,{n:by[id].n}))+'">'+esc(by[id].n)+'\u3000×</button>'}).join('');
$('pickw').hidden=sel.length>=MAX;
$('hint').textContent=sel.length===0?L.h0:(sel.length===1?L.h1:(sel.length>=MAX?L.h3:''));
var R=sel.map(function(id){return by[id]}),out='';
if(R.length>=1){
var rows=[
[L.rows[0],function(r){return esc(r.w||'')+'<br><span class="k">'+esc(r.lt?L.quick:L.detail)+'</span> <span class="k">'+esc(r.c)+'</span>'},''],
[L.rows[1],function(r){return lab(r.fl,r.fn)},'row2'],
[L.rows[2],function(r){return '<b>'+esc(r.pr)+'</b>'+(r.pl?'<br>'+esc(r.pl):'')},'row2'],
[L.rows[3],function(r){return lab(r.rl,r.rn)},'row2'],
[L.rows[4],function(r){return esc(r.jn)},'row2'],
[L.rows[5],function(r){return esc(r.an)},'row2'],
[L.rows[6],function(r){return esc(r.o||L.none)},'row2'],
[L.rows[7],function(r){return '<div class="go">'+(r.u?'<a class="main" href="'+esc(r.u)+'" target="_blank" rel="noopener noreferrer">'+esc(L.official)+'</a>':'')+(r.p?'<a href="../'+esc(r.p)+'">'+esc(r.lt?L.page:L.dpage)+'</a>':'')+'</div>'},'row2']
];
out=rows.map(function(x){return '<h3>'+esc(x[0])+'</h3><div class="cmp-r '+x[2]+'">'+R.map(function(r){return cell(r,x[1](r))}).join('')+'</div>'}).join('');
}
var c=$('cmp');c.style.setProperty('--n',Math.max(1,R.length));c.innerHTML=out;
var la=document.querySelector('.ft a[hreflang]');if(la)la.setAttribute('href',la.getAttribute('href').split('?')[0]+location.search);
document.title=(R.length>=2?fill(L.title2,{names:R.map(function(r){return r.n}).join(L.and)}):L.title0)+L.site;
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
