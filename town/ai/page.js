(function(){var id=document.body.dataset.id;
function get(k){try{var a=JSON.parse(localStorage.getItem(k)||'[]');return Array.isArray(a)?a:[]}catch(e){return []}}
function set(k,a){try{localStorage.setItem(k,JSON.stringify(a))}catch(e){}}
[['b-use','aitown-uses','使ってる','使ってる（押した）'],['b-keep','aitown-keeps','気になる','気になる（入れた）']].forEach(function(c){
var b=document.getElementById(c[0]);if(!b)return;
function draw(){var on=get(c[1]).indexOf(id)>-1;b.setAttribute('aria-pressed',on?'true':'false');b.textContent=on?c[3]:c[2]}
b.addEventListener('click',function(){var a=get(c[1]),i=a.indexOf(id);if(i>-1)a.splice(i,1);else a.push(id);set(c[1],a);draw()});draw()})})();
