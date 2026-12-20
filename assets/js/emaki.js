(function(){
  var rm=matchMedia('(prefers-reduced-motion: reduce)').matches;
  // 節気（日付で自動）
  var SK=[[1,5,'小寒','冬'],[1,20,'大寒','冬'],[2,4,'立春','春'],[2,19,'雨水','春'],[3,5,'啓蟄','春'],[3,20,'春分','春'],[4,4,'清明','春'],[4,20,'穀雨','春'],[5,5,'立夏','夏'],[5,21,'小満','夏'],[6,5,'芒種','夏'],[6,21,'夏至','夏'],[7,7,'小暑','夏'],[7,22,'大暑','夏'],[8,7,'立秋','秋'],[8,23,'処暑','秋'],[9,7,'白露','秋'],[9,23,'秋分','秋'],[10,8,'寒露','秋'],[10,23,'霜降','秋'],[11,7,'立冬','冬'],[11,22,'小雪','冬'],[12,7,'大雪','冬'],[12,21,'冬至','冬']];
  var n=new Date(),md=(n.getMonth()+1)*100+n.getDate(),ci=SK.length-1;
  SK.forEach(function(k,i){if(k[0]*100+k[1]<=md)ci=i});
  var cur=SK[ci],nx=SK[(ci+1)%SK.length];
  var sec=document.querySelector('[data-season]');
  if(sec){
    var im=sec.querySelector('[data-season-img]');
    im.src='assets/img/sb-'+{'春':'spring','夏':'summer','秋':'autumn','冬':'winter'}[cur[3]]+'.webp';
    sec.querySelector('[data-season-t]').innerHTML='<span class="ssn-a">今は'+cur[3]+'、'+cur[2]+'</span><span class="ssn-b">'+nx[0]+'月'+nx[1]+'日から'+nx[2]+'</span>';
  }
  // ヘッダー：入口を過ぎたら紙の色に
  var head=document.querySelector('.emaki-top .site-head'),hero=document.querySelector('.hero');
  function hd(){if(head&&hero)head.classList.toggle('on',scrollY>hero.offsetHeight*.8)}
  if(head){addEventListener('scroll',hd,{passive:true});hd()}
  // 下の階層の頭：巨大な枠文字の番号
  var gh=document.querySelector('.gp-head .gp-no');
  if(gh){var m=gh.textContent.match(/其の(.)/);if(m){var sp=document.createElement('span');sp.className='num';sp.setAttribute('aria-hidden','true');sp.textContent='一二三四五六'.indexOf(m[1])+1;gh.parentNode.insertBefore(sp,gh.parentNode.firstChild)}}
  // 絵巻：広い画面だけ、縦に送ると横に流れる
  var em=document.querySelector('[data-emaki]');if(!em)return;
  var track=em.querySelector('.track'),pans=[].slice.call(track.children),prog=em.querySelector('[data-prog]');
  var mq=matchMedia('(min-width:900px) and (min-height:640px), (max-width:759px) and (min-height:560px)'),on=false,bars=[];
  em.style.setProperty('--n',pans.length);
  prog.innerHTML=pans.map(function(p,i){return '<button type="button" tabindex="-1" data-i="'+i+'" aria-label="其の'+'一二三四五六'[i]+'へ"></button>'}).join('');
  bars=[].slice.call(prog.children);
  function sc(){
    if(!on)return;
    var r=em.getBoundingClientRect(),len=r.height-innerHeight;
    var t=Math.min(Math.max(-r.top/len,0),1),x=t*(pans.length-1);
    track.style.transform='translate3d('+(-x*100)+'vw,0,0)';
    bars.forEach(function(b,i){b.style.setProperty('--p',Math.min(Math.max(x-i+1,0),1))});
    pans.forEach(function(p,i){if(Math.abs(x-i)<.55)p.classList.add('in')});
  }
  function set(){
    on=mq.matches&&!rm;
    em.classList.toggle('is-h',on);
    if(!on){track.style.transform='';pans.forEach(function(p){p.classList.remove('in')})}
    sc();
  }
  prog.addEventListener('click',function(e){var b=e.target.closest('button');if(!b)return;
    var len=em.offsetHeight-innerHeight,i=+b.dataset.i;
    scrollTo({top:em.getBoundingClientRect().top+scrollY+len*i/(pans.length-1)+2,behavior:rm?'auto':'smooth'})});
  var pin=em.querySelector('.pin');
  em.addEventListener('focusin',function(e){
    if(!on)return;
    pin.scrollLeft=0;
    var p=e.target.closest&&e.target.closest('.pan');if(!p)return;
    var i=pans.indexOf(p),len=em.offsetHeight-innerHeight;
    scrollTo({top:em.getBoundingClientRect().top+scrollY+len*i/(pans.length-1)+2,behavior:'auto'});
  });
  pin.addEventListener('scroll',function(){pin.scrollLeft=0});
  addEventListener('scroll',sc,{passive:true});addEventListener('resize',set);
  mq.addEventListener&&mq.addEventListener('change',set);set();
})();
