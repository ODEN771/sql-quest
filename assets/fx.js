/* SQL Quest motion: things that make the page feel alive. Purely decorative and safe to remove.
   Skipped entirely for visitors who ask their device for reduced motion. */
(function(){
  "use strict";
  if(matchMedia("(prefers-reduced-motion: reduce)").matches)return;
  var root=document.documentElement;root.classList.add("fxon");

  /* 1. sections step into view as you scroll */
  var sel=".sec-h,.steps li,.wcard,.loadout article,.pcard,.final,.scoreline,.doc article,.doc .grid a,.doc .playcta,.doc h1,.doc .lead";
  function countUp(el){
    var end=parseInt(el.textContent,10);if(!(end>0)||el.dataset.done)return;el.dataset.done=1;
    var n=0,steps=Math.min(end,16),i=0,t=setInterval(function(){i++;n=Math.round(end*i/steps);el.textContent=n;if(i>=steps)clearInterval(t)},45);
  }
  if("IntersectionObserver" in window){
    var io=new IntersectionObserver(function(es){es.forEach(function(e){
      if(!e.isIntersecting)return;e.target.classList.add("in");io.unobserve(e.target);
      e.target.querySelectorAll("dd").forEach(countUp);
    })},{threshold:.1,rootMargin:"0px 0px -5% 0px"});
    document.querySelectorAll(sel).forEach(function(el){
      var k=0,p=el;while((p=p.previousElementSibling))k++;
      el.classList.add("rv");el.style.setProperty("--d",(k%6)*70+"ms");io.observe(el);
    });
  }

  /* 2. a little burst of pixels wherever you click or tap */
  var COL=["--p1","--p2","--p3","--ok"],last=0;
  document.addEventListener("pointerdown",function(e){
    var now=Date.now();if(now-last<90)return;last=now;
    var cs=getComputedStyle(root);
    for(var i=0;i<7;i++){
      var s=document.createElement("i"),ang=Math.PI*2*i/7+Math.random()*.6,d=22+Math.random()*26;
      s.className="spark";s.style.left=e.clientX+"px";s.style.top=e.clientY+"px";
      s.style.background=cs.getPropertyValue(COL[i%COL.length]).trim()||"#fff";
      s.style.setProperty("--dx",Math.round(Math.cos(ang)*d)+"px");s.style.setProperty("--dy",Math.round(Math.sin(ang)*d)+"px");
      document.body.appendChild(s);setTimeout(function(n){n.remove()},520,s);
    }
  },{passive:true});

  /* 3. the hero art drifts a few pixels against the pointer */
  var art=document.querySelector(".hero-art img"),sp=document.querySelector(".sprites");
  if(art&&matchMedia("(pointer:fine)").matches){
    document.addEventListener("pointermove",function(e){
      if(root.dataset.view!=="attract")return;
      var x=Math.round((e.clientX/innerWidth-.5)*-6)*3,y=Math.round((e.clientY/innerHeight-.5)*-4)*3;
      art.style.translate=x+"px "+y+"px";if(sp)sp.style.translate=(-x)+"px "+(-y)+"px";
    },{passive:true});
  }
})();
