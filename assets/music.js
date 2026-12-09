/* SQL Quest jukebox: a small playlist of arcade tracks that plays non-stop on every page.
   Each track flows into the next one. The controls live in the top bar (music on/off, next track)
   and in Settings (volume, track). Every choice is remembered. To add or replace music, edit TRACKS and drop the mp3 in src/audio. */
(function(){
  "use strict";
  var TRACKS=[{file:"pixel-rush.mp3",name:"Pixel Rush"},{file:"coin-op-chill.mp3",name:"Coin-Op Chill"}];
  var me=document.currentScript,base=me?me.src.replace(/music\.js.*$/,""):"assets/";
  var XF=2.5;
  var get=function(k){try{return localStorage.getItem(k)}catch(e){return null}};
  var set=function(k,v){try{localStorage.setItem(k,v)}catch(e){}};
  var want=get("sq_music")!=="off",vol=parseFloat(get("sq_music_vol"));
  if(!(vol>=0&&vol<=1))vol=.35;
  var idx=parseInt(get("sq_track"),10);if(!(idx>=0&&idx<TRACKS.length))idx=0;
  var a=[new Audio(),new Audio()],cur=0,playing=false,gain=0,timer=null,resumeAt=0,loaded=false;
  var fade=null; /* {t0,dur} while one deck fades into the other */
  try{var sv=JSON.parse(sessionStorage.getItem("sq_music_t")||"null");if(sv&&sv.i===idx)resumeAt=+sv.t||0}catch(e){}
  a.forEach(function(x){x.preload="none";x.loop=false});
  /* iOS ignores audio.volume, so the two-deck crossfade can't work there: tracks simply follow each other */
  var canFade=(function(){try{a[1].volume=.5;return a[1].volume===.5}catch(e){return false}})();
  var url=function(i){return base+"audio/"+TRACKS[i].file};

  var ready=false,all=function(q){return Array.prototype.slice.call(document.querySelectorAll(q))};
  function build(){
    all('[data-mx="toggle"]').forEach(function(b){b.onclick=toggle});
    all('[data-mx="next"]').forEach(function(b){b.onclick=function(){next(true)}});
    var v=document.getElementById("mxVol");
    if(v){if(!canFade)v.hidden=true;v.oninput=function(){setVol(v.value/100)}}
    ready=true;paint();
  }
  function paint(){
    if(!ready)return;
    var nm=TRACKS[idx].name;
    all('[data-mx="toggle"]').forEach(function(b){
      b.setAttribute("aria-pressed",playing);
      if(b.id==="mxBtn"){b.setAttribute("aria-label",playing?"Pause music":"Play music");b.title=playing?"Now playing: "+nm+" (click to pause)":"Play music"}
    });
    all('[data-mx="next"]').forEach(function(b){b.title="Next track (now: "+nm+")"});
    all("[data-mx-name]").forEach(function(n){n.textContent=nm});
    var v=document.getElementById("mxVol");if(v)v.value=Math.round(vol*100);
    document.dispatchEvent(new CustomEvent("sq-music",{detail:{on:playing,vol:vol,track:nm}}));
  }
  function apply(){
    if(!canFade)return;
    var A=a[cur],B=a[1-cur];
    if(fade){
      var k=Math.min(1,Math.max(0,(Date.now()-fade.t0)/fade.dur));
      A.volume=vol*gain*Math.cos(k*Math.PI/2);B.volume=vol*gain*Math.sin(k*Math.PI/2);
    }else A.volume=vol*gain;
  }
  function swap(){a[cur].pause();cur=1-cur;fade=null;apply()}
  /* move to the following track: the other deck starts it and the two cross over */
  function next(manual){
    idx=(idx+1)%TRACKS.length;set("sq_track",idx);resumeAt=0;
    if(!playing){loaded=false;a[cur].removeAttribute("src");paint();if(manual){want=true;set("sq_music","on");play()}return}
    if(canFade){
      if(fade)swap();
      var B=a[1-cur];B.src=url(idx);B.volume=0;B.play().catch(function(){});
      fade={t0:Date.now(),dur:(manual?.7:XF)*1000};
    }else{var A=a[cur];A.src=url(idx);A.play().catch(function(){})}
    paint();
  }
  function tick(){
    var A=a[cur];if(!playing)return;
    if(gain<1)gain=Math.min(1,gain+.08);
    if(fade){if(Date.now()-fade.t0>=fade.dur)swap()}
    else if(canFade&&A.duration&&A.duration-A.currentTime<=XF)next(false);
    apply();
    if(Math.random()<.1)keep();
  }
  function keep(){try{sessionStorage.setItem("sq_music_t",JSON.stringify({i:idx,t:fade?0:(a[cur].currentTime||0)}))}catch(e){}}
  a.forEach(function(x,i){x.addEventListener("ended",function(){
    if(!playing)return;
    if(fade){if(i===cur)swap();return}
    if(i===cur)next(false);
  })});
  function load(){
    if(loaded)return;loaded=true;
    var A=a[cur];A.src=url(idx);A.preload="auto";
    if(resumeAt>0)A.addEventListener("loadedmetadata",function(){if(resumeAt<A.duration-XF-1)try{A.currentTime=resumeAt}catch(e){}},{once:true});
  }
  function play(){
    load();gain=0;apply();
    var p=a[cur].play();
    var ok=function(){playing=true;clearInterval(timer);timer=setInterval(tick,80);paint()};
    if(p&&p.then)return p.then(ok,function(){playing=false;paint();return false});
    ok();return Promise.resolve();
  }
  function pause(){
    if(fade)swap();
    a.forEach(function(x){x.pause()});playing=false;clearInterval(timer);keep();paint();
  }
  function toggle(){if(playing){want=false;set("sq_music","off");pause()}else{want=true;set("sq_music","on");play()}}
  function setVol(v){vol=Math.min(1,Math.max(0,v));set("sq_music_vol",vol);apply();paint()}

  /* browsers only allow sound after a first tap or key press: start then */
  function firstTouch(e){
    if(!want||playing)return;
    if(e&&e.target&&e.target.closest&&e.target.closest("[data-mx]"))return;
    play();
  }
  function init(){
    build();
    if(want){play().then(function(){if(playing)return;
      ["pointerdown","keydown"].forEach(function(t){document.addEventListener(t,function h(e){firstTouch(e);if(playing||!want)document.removeEventListener(t,h,true)},true)})})}
  }
  window.addEventListener("pagehide",keep);
  window.SQMusic={toggle:toggle,play:play,pause:pause,next:function(){next(true)},vol:setVol,state:function(){return {on:playing,want:want,vol:vol,track:TRACKS[idx].name}}};
  if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",init);else init();
})();
