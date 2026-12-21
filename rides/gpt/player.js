(() => {
  'use strict';
  const $ = id => document.getElementById(id);
  const canvas=$('scene'),stage=$('stage'),load=$('load');
  const buttons=[...document.querySelectorAll('[data-mode]')];
  const announce=text=>{$('announce').textContent=text;};
  const icon=(button,name)=>button.querySelector('use').setAttribute('href','#i-'+name);
  const clamp=(n,min,max)=>Math.max(min,Math.min(max,n));
  let renderer,scene,camera,rider,world;
  function error(text){load.hidden=false;load.innerHTML='';const p=document.createElement('p');p.textContent=text;load.append(p);}
  try {
    renderer=new THREE.WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance',alpha:false});
    renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,1.65));
    renderer.outputColorSpace=THREE.SRGBColorSpace;
    renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;
    renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.02;
    scene=new THREE.Scene();camera=new THREE.PerspectiveCamera(35,1,.035,260);
    rider=window.createRider(THREE);scene.add(rider.group);world=window.createCoast(THREE,scene);
  } catch(e) {
    console.error(e);error('三维画面未能启动。请使用支持 WebGL 的浏览器，并开启图形加速后重新打开。');return;
  }
  let mode=0,playing=!matchMedia('(prefers-reduced-motion: reduce)').matches;
  let t=0,prev=0,modeStart=0,spinStart=.93,yaw=0,pitch=0,zoom=1,w=1,h=1;
  let framing=.105,targetFraming=.105,sceneAge=0;
  const speed=3.5,T=THREE,eye=new T.Vector3(),gaze=new T.Vector3(),focus=new T.Vector3(),desiredEye=new T.Vector3(),desiredGaze=new T.Vector3();
  function resize(){
    w=Math.max(1,stage.clientWidth);h=Math.max(1,stage.clientHeight);
    renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix();
  }
  new ResizeObserver(resize).observe(stage);resize();
  function setMode(value){
    mode=value;modeStart=t;
    spinStart=.93;yaw=0;pitch=0;zoom=1;
    buttons.forEach((b,i)=>{b.classList.toggle('current',i===mode);b.setAttribute('aria-pressed',String(i===mode));});
    announce(buttons[mode].textContent.trim());
  }
  buttons.forEach((b,i)=>b.addEventListener('click',()=>setMode(i)));
  function reflectPlayback(){
    const b=$('playback'),label=playing?'暂停骑行':'继续骑行';
    b.setAttribute('aria-label',label);b.title=label+' (空格)';icon(b,playing?'pause':'play');
    b.querySelector('span').textContent=playing?'暂停':'播放';stage.classList.toggle('paused',!playing);
  }
  function togglePlay(){playing=!playing;reflectPlayback();updateSoundLevel();}
  $('playback').addEventListener('click',togglePlay);reflectPlayback();
  function updateCamera(dt,instant=false){
    const a=w/h,portrait=a<.94,wide=a>1.4;
    let fov,angle=0,elev=0,radius=0;
    if(mode===2){
      targetFraming=0;fov=clamp(65*zoom,43,84);
      const heading=yaw,tilt=clamp(-.12+pitch,-1.08,.84);
      desiredEye.set(.69,3.35+.012*Math.sin(t*8.54),0);
      desiredGaze.copy(desiredEye).add(new T.Vector3(Math.cos(heading)*Math.cos(tilt),Math.sin(tilt),Math.sin(heading)*Math.cos(tilt)).multiplyScalar(5));
    }else{
      const side=mode===0,orbit=mode===1;
      targetFraming=portrait?.015:side?.116:orbit?.070:.035;
      fov=side?33:orbit?38:44;
      radius=side?8.65:orbit?7.65:12.5;
      // In portrait, retain the complete bicycle and room to read the silhouette.
      if(a<1.17)radius*=Math.max(1,1.04/a);
      radius*=zoom;
      angle=(side?.60:orbit?spinStart+.15*(t-modeStart):-.74)+yaw;
      elev=clamp((side?.106:orbit?.21+.062*Math.sin((t-modeStart)*.23):.86)+pitch,-.025,1.39);
      focus.set(side?.02:orbit?.06:.62,side?1.58:orbit?1.65:.76,0);
      desiredEye.set(focus.x+Math.sin(angle)*Math.cos(elev)*radius,Math.max(.23,focus.y+Math.sin(elev)*radius),focus.z+Math.cos(angle)*Math.cos(elev)*radius);
      desiredGaze.copy(focus);
    }
    const k=instant?1:1-Math.exp(-dt*5.4);
    eye.lerp(desiredEye,k);gaze.lerp(desiredGaze,k);framing+=(targetFraming-framing)*k;
    camera.position.copy(eye);camera.lookAt(gaze);camera.fov+=(fov-camera.fov)*k;
    const yoff=portrait&&mode!==2?.018:wide?.013:0;
    camera.setViewOffset(w,h,-w*framing,h*yoff,w,h);
    camera.updateProjectionMatrix();
  }
  const pointers=new Map();let pinch=0;
  function changeZoom(factor){zoom=clamp(zoom*factor,mode===2?.70:.57,mode===2?1.29:1.95);}
  function rotate(dx,dy){
    if(mode===2){yaw-=dx*.005;pitch=clamp(pitch+dy*.004,-1,.9);}
    else {yaw-=dx*.007;pitch=clamp(pitch+dy*.0045,-.80,1.27);}
  }
  const getGap=()=>{const [a,b]=[...pointers.values()];return a&&b?Math.hypot(a.x-b.x,a.y-b.y):0;};
  canvas.addEventListener('pointerdown',e=>{
    if(e.pointerType==='mouse'&&e.button!==0)return;
    canvas.setPointerCapture(e.pointerId);pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});pinch=getGap();
  });
  canvas.addEventListener('pointermove',e=>{
    const p=pointers.get(e.pointerId);if(!p)return;
    const dx=e.clientX-p.x,dy=e.clientY-p.y;p.x=e.clientX;p.y=e.clientY;
    if(pointers.size>1){const gap=getGap();if(pinch>3&&gap>3)changeZoom(pinch/gap);pinch=gap;}
    else rotate(dx,dy);
  });
  for(const ev of ['pointerup','pointercancel','lostpointercapture'])canvas.addEventListener(ev,e=>{pointers.delete(e.pointerId);pinch=getGap();});
  canvas.addEventListener('wheel',e=>{e.preventDefault();changeZoom(Math.exp(clamp(e.deltaY*(e.deltaMode===1?16:1),-300,300)*.0012));},{passive:false});
  let pseudoFull=false;
  async function toggleFull(){
    try{
      if(document.fullscreenElement)await document.exitFullscreen();
      else if(document.documentElement.requestFullscreen)await document.documentElement.requestFullscreen();
      else {pseudoFull=!pseudoFull;document.body.classList.toggle('immersive',pseudoFull);reflectFull();}
    }catch{pseudoFull=!pseudoFull;document.body.classList.toggle('immersive',pseudoFull);reflectFull();}
  }
  function reflectFull(){
    const full=!!document.fullscreenElement||pseudoFull,label=full?'退出全屏':'进入全屏';
    $('full').setAttribute('aria-label',label);$('full').title=label+' (F)';icon($('full'),full?'collapse':'expand');resize();
  }
  $('full').addEventListener('click',toggleFull);document.addEventListener('fullscreenchange',reflectFull);
  // Procedural ocean ambience: two differently filtered noise bands, with a slow swell.
  let audio=null,master=null,soundOn=false;
  function buildSound(){
    const C=window.AudioContext||window.webkitAudioContext;audio=new C();master=audio.createGain();master.gain.value=0;master.connect(audio.destination);
    const samples=Math.ceil(audio.sampleRate*6),buffer=audio.createBuffer(2,samples,audio.sampleRate);
    for(let ch=0;ch<2;ch++){const out=buffer.getChannelData(ch);let last=0;for(let i=0;i<samples;i++){last=(last+.034*(Math.random()*2-1))/1.034;out[i]=last*4;}}
    const src=audio.createBufferSource();src.buffer=buffer;src.loop=true;
    const surf=audio.createBiquadFilter();surf.type='lowpass';surf.frequency.value=1100;surf.Q.value=.35;
    const swell=audio.createGain();swell.gain.value=.42;
    const wave=audio.createOscillator(),mod=audio.createGain();wave.frequency.value=.115;mod.gain.value=.27;wave.connect(mod).connect(swell.gain);
    src.connect(surf).connect(swell).connect(master);src.start();wave.start();
  }
  function updateSoundLevel(){if(master)master.gain.setTargetAtTime(soundOn && playing && !document.hidden ? .57 : 0,audio.currentTime,.22);}
  $('sound').addEventListener('click',async()=>{
    try{if(!audio)buildSound();await audio.resume();soundOn=!soundOn;updateSoundLevel();
      $('sound').setAttribute('aria-pressed',String(soundOn));$('sound').setAttribute('aria-label',soundOn?'关闭环境音':'开启环境音');
    }catch{announce('此浏览器无法播放环境音');}
  });
  document.addEventListener('keydown',e=>{
    if(e.metaKey||e.ctrlKey||e.altKey)return;
    if(e.code==='Space'&&e.target.tagName!=='BUTTON'){e.preventDefault();if(!e.repeat)togglePlay();return;}
    if(/^[1-4]$/.test(e.key)){setMode(Number(e.key)-1);return;}
    if(e.key.toLowerCase()==='f'&&!e.repeat)toggleFull();
    if(e.key==='Escape'&&pseudoFull)toggleFull();
    if(e.target===canvas){
      const dirs={ArrowLeft:[-14,0],ArrowRight:[14,0],ArrowUp:[0,12],ArrowDown:[0,-12]};
      if(dirs[e.key]){e.preventDefault();rotate(...dirs[e.key]);}
      if(e.key==='+'||e.key==='=')changeZoom(.9);
      if(e.key==='-')changeZoom(1.1);
    }
  });
  let lastSecond=-1,raf=0,contextLost=false;
  function draw(now){
    if(document.hidden||contextLost)return;
    const elapsed=prev?Math.max(0,(now-prev)/1000):0;prev=now;
    const dt=Math.min(.12,elapsed);
    if(playing)t+=Math.min(.20,elapsed);
    rider.update(t,speed);updateCamera(dt,sceneAge===0);world(t,t*speed,camera);
    renderer.render(scene,camera);load.hidden=true;sceneAge++;
    const sec=Math.floor(t);
    if(sec!==lastSecond){lastSecond=sec;$('timecode').textContent=[Math.floor(sec/3600),Math.floor(sec/60)%60,sec%60].map(v=>String(v).padStart(2,'0')).join(':');}
    raf=requestAnimationFrame(draw);
  }
  document.addEventListener('visibilitychange',()=>{cancelAnimationFrame(raf);prev=0;updateSoundLevel();if(!document.hidden&&!contextLost)raf=requestAnimationFrame(draw);});
  canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();contextLost=true;cancelAnimationFrame(raf);error('正在恢复三维画面…');});
  canvas.addEventListener('webglcontextrestored',()=>{contextLost=false;prev=0;raf=requestAnimationFrame(draw);});
  raf=requestAnimationFrame(draw);
})();
