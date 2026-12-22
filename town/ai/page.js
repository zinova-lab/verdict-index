(function(){var id=document.body.dataset.id;
function get(k){try{var a=JSON.parse(localStorage.getItem(k)||'[]');return Array.isArray(a)?a:[]}catch(e){return []}}
function set(k,a){try{localStorage.setItem(k,JSON.stringify(a))}catch(e){}}
[['b-use','aitown-uses'],['b-keep','aitown-keeps']].forEach(function(c){
var b=document.getElementById(c[0]);if(!b)return;
function draw(){var on=get(c[1]).indexOf(id)>-1;b.setAttribute('aria-pressed',on?'true':'false');b.textContent=on?b.dataset.on:b.dataset.off}
b.addEventListener('click',function(){var a=get(c[1]),i=a.indexOf(id);if(i>-1)a.splice(i,1);else a.push(id);set(c[1],a);draw()});draw()})})();
(function(){var el=document.getElementById('fresh');if(!el)return;var p=(el.getAttribute('data-cd')||'').split('-');if(p.length!==3)return;
var d0=new Date(+p[0],+p[1]-1,+p[2]),n=new Date(),t=new Date(n.getFullYear(),n.getMonth(),n.getDate()),k=Math.max(0,Math.round((t-d0)/864e5)),en=document.documentElement.lang==='en';
var a=document.getElementById('ago');if(a)a.textContent=en?(k===0?' (today)':k===1?' (yesterday)':' ('+k+' days ago)'):(k===0?'（今日）':k===1?'（きのう）':'（'+k+'日前）');
var s=document.getElementById('stale');if(s&&k>=60){s.textContent=en?('It has been '+k+' days since we checked. Please check the official page before you subscribe.'):('確かめてから'+k+'日たっています。申し込む前に、公式ページで確かめてください。');s.hidden=false}})();
