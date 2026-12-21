/* Coastal scenery. Distances are metres, with the bicycle travelling along +X. */
window.createCoast = function (T, scene) {
  const V = (x,y,z) => new T.Vector3(x,y,z);
  const tau = Math.PI * 2;
  let seed = 39103;
  const rand = () => ((seed = (Math.imul(1664525,seed) + 1013904223) >>> 0) / 4294967296);
  const solid = (color, roughness=.8, metalness=0) => new T.MeshStandardMaterial({color,roughness,metalness,flatShading:true});
  const basic = color => new T.MeshBasicMaterial({color});
  function mesh(parent, geometry, material, x=0,y=0,z=0) {
    const m=new T.Mesh(geometry,material);m.position.set(x,y,z);parent.add(m);return m;
  }
  const cube = new T.BoxGeometry();
  function box(parent,mat,x,y,z,sx,sy,sz) {
    const m=mesh(parent,cube,mat,x,y,z);m.scale.set(sx,sy,sz);return m;
  }
  const cylinder=new T.CylinderGeometry(1,1,1,10);
  function bar(parent,mat,a,b,r) {
    const axis=b.clone().sub(a),center=a.clone().add(b).multiplyScalar(.5);
    const m=mesh(parent,cylinder,mat,center.x,center.y,center.z);
    m.scale.set(r,axis.length(),r);m.quaternion.setFromUnitVectors(V(0,1,0),axis.normalize());return m;
  }
  function curveTube(parent,mat,points,r) {
    return mesh(parent,new T.TubeGeometry(new T.CatmullRomCurve3(points),16,r,7,false),mat);
  }
  const noiseGL = `
    float hash(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
    float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1)),f.x),f.y);}
    float fbm(vec2 p){return noise(p)*.55+noise(p*2.03+31.)*.27+noise(p*4.13-12.)*.12+noise(p*8.51)*.06;}
  `;
  const vertex=`varying vec3 w; void main(){w=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}`;
  const skyUniforms={clock:{value:0},origin:{value:V(0,0,0)}};
  const sky=mesh(scene,new T.SphereGeometry(210,32,20),new T.ShaderMaterial({
    side:T.BackSide,depthWrite:false,uniforms:skyUniforms,vertexShader:vertex,
    fragmentShader:`varying vec3 w;uniform vec3 origin;uniform float clock;${noiseGL}
      float stars(vec2 uv,float grid,float cutoff){
        vec2 p=uv*grid,cell=floor(p);float id=hash(cell);
        vec2 k=fract(p)-.18-.64*vec2(hash(cell+14.6),hash(cell+29.3));
        float dist=length(k);float radius=mix(.024,.10,pow(hash(cell+3.8),4.));
        return step(cutoff,id)*(1.-smoothstep(radius*.12,radius+fwidth(dist)*.72,dist))*(.42+.58*hash(cell+6.));
      }
      void main(){
        vec3 d=normalize(w-origin); float h=d.y;
        vec2 uv=vec2(atan(d.x,-d.z),asin(clamp(h,-1.,1.)));
        float coastal=clamp(-d.z*.5+.5,0.,1.);
        vec3 horizon=mix(vec3(.27,.25,.37),vec3(.265,.35,.46),coastal);
        vec3 col=mix(horizon,vec3(.062,.105,.228),smoothstep(-.018,.23,h));
        col=mix(col,vec3(.023,.039,.113),smoothstep(.10,.65,h));
        float neb=fbm(uv*vec2(6.,12.)+vec2(-3.1,5.4));
        float band=exp(-pow((uv.y-.29-.14*sin(uv.x*2.8))/.145,2.));
        col+=vec3(.052,.047,.080)*band*neb*neb;
        float clouds=smoothstep(.42,.78,fbm(uv*vec2(5.5,23.)+vec2(clock*.003,2.)));
        float cloudBand=exp(-pow((h-.10)/.12,2.));
        col=mix(col,vec3(.19,.215,.318),clouds*cloudBand*.53);
        float star=stars(uv,99.,.83)+stars(uv+40.,35.,.88)*.85;
        col+=vec3(.81,.86,.91)*star*smoothstep(.012,.17,h)*(1.-.66*clouds*cloudBand);
        vec3 md=normalize(vec3(-.81,.100,-.83));
        vec3 mr=normalize(cross(md,vec3(0,1,0))),mu=cross(mr,md);
        vec2 mp=vec2(dot(d,mr),dot(d,mu))/.0225;
        float l=length(mp);float mfront=step(.9,dot(d,md));
        col+=mfront*vec3(.22,.26,.28)*(exp(-l*.9)*.8+exp(-l*.25)*.25);
        float mare=fbm(mp*3.1+4.1)*.6+noise(mp*8.)*.4;
        vec3 moon=mix(vec3(.76,.81,.81),vec3(1.,.981,.862),smoothstep(.28,.74,mare)*.7+.28);
        moon-=vec3(.068)*smoothstep(.67,1.,l);
        col=mix(col,moon,mfront*(1.-smoothstep(.97,1.015,l)));
        col+=(hash(gl_FragCoord.xy)-.5)*.009;gl_FragColor=vec4(col,1.);
      }`
  }));sky.renderOrder=-5;sky.frustumCulled=false;
  scene.fog=new T.FogExp2(0x536581,.0125);
  const hemi=new T.HemisphereLight(0xb9d7ff,0x67617e,1.13);scene.add(hemi);
  const key=new T.DirectionalLight(0xffce97,2.55);key.position.set(-3.4,6,4);scene.add(key);
  key.castShadow=true;key.shadow.mapSize.set(1024,1024);
  Object.assign(key.shadow.camera,{left:-4,right:4,bottom:-4,top:4,near:.2,far:18});
  key.shadow.camera.updateProjectionMatrix();key.shadow.normalBias=.012;key.shadow.bias=-.00025;
  const rim=new T.DirectionalLight(0x7bcde5,2.65);rim.position.set(-4,4,-6);scene.add(rim);
  const bounce=new T.DirectionalLight(0xf9a46e,.48);bounce.position.set(-3,.8,2);scene.add(bounce);
  const u={clock:{value:0},travel:{value:0}};
  function ground(width,depth,z,y,frag,subdiv=1) {
    const geom=new T.PlaneGeometry(width,depth,subdiv,subdiv);geom.rotateX(-Math.PI/2);
    return mesh(scene,geom,new T.ShaderMaterial({uniforms:u,vertexShader:vertex,fragmentShader:`varying vec3 w;uniform float clock;uniform float travel;${noiseGL}${frag}`}),0,y,z);
  }
  ground(385,151,-77.9,-.83,`
    void main(){
      vec2 q=vec2(w.x+travel*.9,w.z);float z=-w.z;float t=clock;float farFade=exp(-length(w.xz)*.007);
      float swell=fbm(q*vec2(.12,.29)+vec2(t*.056,-t*.11));
      float tide=q.y*.90+sin(q.x*.21+t*.31)*.67+sin(q.x*.53+q.y*.06)*.22+t*.69+swell*3.6;
      float chops=fbm(q*vec2(.31,1.73)+vec2(-t*.16,t*.17));
      float crest=abs(sin(tide+.51*chops));float width=.027+fwidth(tide)*.48;
      float foam=(1.-smoothstep(width,width+.12,crest))*smoothstep(.32,.72,chops+.10*swell);
      float lace=(1.-smoothstep(.04,.24,abs(sin(tide*2.+chops*3.7))))*smoothstep(.48,.71,chops)*.40;
      float life=.32+.68*fbm(q*vec2(.053,.09)+3.6);
      float shore=exp(-max(0.,z-4.)*.039);
      float rip=sin(q.y*5.4+q.x*.28+chops*7.+t*1.3);
      vec3 base=mix(vec3(.035,.133,.211),vec3(.045,.32,.39),swell*.8+chops*.2);
      base+=vec3(.014,.025,.038)*rip*farFade;
      base+=vec3(.016,.14,.14)*exp(-crest*4.5)*life*shore;
      base+=vec3(.075,.87,.73)*(foam+lace)*life*(.36+.72*shore)*farFade;
      float reflection=w.x-(cameraPosition.x+(w.z-cameraPosition.z)*.976);
      float shaft=exp(-pow(reflection/(.9+z*.058),2.));
      float shimmer=smoothstep(.53,.77,chops*.62+.27+.24*rip);
      base+=vec3(.47,.54,.57)*shaft*shimmer*(.24+.76*smoothstep(4.,35.,z));
      float glitter=step(.993,hash(floor(q*vec2(5.,13.))))*smoothstep(.50,.68,chops);
      base+=vec3(.32,.8,.73)*glitter*farFade;
      base=mix(vec3(.268,.36,.456),base,exp(-max(0.,length(w.xz)-26.)*.014));
      gl_FragColor=vec4(base,1.);
    }`,1);
  const spacing=13.4, lampOffset=-4.8;
  ground(385,7.25,1.31,-.006,`
    void main(){
      vec2 q=vec2(w.x+travel,w.z);float d=length(w.xz);
      float grit=noise(q*15.)*.55+noise(q*54.)*.45;
      float patches=fbm(q*vec2(.51,1.7));float wet=smoothstep(.38,.79,patches);
      vec3 road=mix(vec3(.128,.158,.201),vec3(.218,.253,.307),patches*.72+grit*.28);
      road+=(grit-.5)*.044*exp(-d*.04);
      float stripe=1.-smoothstep(.043,.051+fwidth(q.y),abs(q.y+1.76));
      stripe=max(stripe,1.-smoothstep(.042,.055+fwidth(q.y),abs(q.y-4.54)));
      float dash=(1.-smoothstep(.04,.056+fwidth(q.y),abs(q.y-1.42)))*step(2.9,mod(q.x+1.3,6.1));
      road=mix(road,vec3(.65,.68,.67),stripe*(.68+.17*grit));road=mix(road,vec3(.78,.68,.47),dash*(.65+.22*grit));
      float lx=mod(q.x+4.8+6.7,13.4)-6.7;
      float pool=exp(-lx*lx/.95/(4.+1.3*abs(w.z+1.5))-pow((w.z+.75)/2.9,2.));
      road+=vec3(.32,.18,.058)*pool*(.39+wet*.67);
      gl_FragColor=vec4(mix(vec3(.31,.37,.44),road,exp(-max(0.,d-12.)*.021)),1.);
    }`);
  const cliffBase=solid(0x34444b),railMat=solid(0x84979c,.59,.26),railEdge=solid(0x435965,.7,.19),poleMat=solid(0x37444d,.6,.4),goldPaint=solid(0x9d7b50,.58,.25);
  box(scene,cliffBase,0,-.32,-2.27,380,.66,.49);
  box(scene,solid(0x3d4947),0,-.16,8.9,380,.28,8);
  box(scene,solid(0x25383c),0,-.38,50,380,.55,90);
  // Rolled metal guardrail, with folded edges that pick up the moonlight.
  box(scene,railMat,0,.64,-2.29,380,.20,.074);
  box(scene,railEdge,0,.65,-2.237,380,.045,.055);
  box(scene,railMat,0,.755,-2.26,380,.035,.108);
  box(scene,railMat,0,.532,-2.26,380,.035,.108);
  const moving=[];
  const cycle=(x,p)=>((x+p*.5)%p+p)%p-p*.5;
  function instanced(geometry,material,items,period) {
    const m=new T.InstancedMesh(geometry,material,items.length);
    const tmp=new T.Object3D();
    for(let i=0;i<items.length;i++){
      const o=items[i];tmp.position.set(o.x,o.y,o.z);tmp.scale.set(...o.s);tmp.rotation.set(...(o.r||[0,0,0]));tmp.updateMatrix();m.setMatrixAt(i,tmp.matrix);
      if(o.color)m.setColorAt(i,new T.Color(o.color));
    }
    m.frustumCulled=false;scene.add(m);
    if(period)moving.push({obj:m,period,instanced:true});
    return m;
  }
  // Repeated batches are laid out well past the visible fog distance.
  function repeatBatch(geo,mat,one,period) {
    const all=[];
    for(let rep=-2;rep<=2;rep++)for(const item of one)all.push({...item,x:item.x+rep*period});
    return instanced(geo,mat,all,period);
  }
  const posts=[],reflectors=[],bolts=[];
  for(let i=0;i<12;i++){
    const x=i*2.8;
    posts.push({x,y:.39,z:-2.36,s:[.12,.77,.13]});
    bolts.push({x,y:.646,z:-2.20,s:[.043,.043,.029]});
    if(i%2===0)reflectors.push({x:x+.19,y:.668,z:-2.235,s:[.17,.06,.026]});
  }
  repeatBatch(cube,railEdge,posts,33.6);repeatBatch(cube,basic(0xcbab7a),reflectors,33.6);repeatBatch(cube,solid(0xb8bfc0),bolts,33.6);
  // Weathered rocks and coastal grasses, grown in separate clusters.
  const rocks=[],blades=[],beachRocks=[];
  for(let i=0;i<145;i++){
    const x=rand()*56,z=-2.6-rand()*1.65,s=.17+rand()*.62;
    rocks.push({x,y:-.55+rand()*.24,z,s:[s*(1+rand()),s,s*.86],r:[rand(),rand()*5,rand()],color:rand()>.6?0x405967:0x304553});
  }
  for(let i=0;i<38;i++){
    const x=rand()*56,z=-4-rand()*4.6,s=.13+rand()*.61;
    beachRocks.push({x,y:-.88,z,s:[s*1.4,s*.68,s*.81],r:[.4,rand()*5,rand()],color:0x365364});
  }
  for(let i=0;i<155;i++){
    const x=rand()*56, near=rand()>.43,z=near?-2.49-rand()*.48:4.97+rand()*2.9;
    for(let j=0;j<4;j++)blades.push({x:x+(rand()-.5)*.32,y:near?.016:-.01,z:z+(rand()-.5)*.18,s:[.025+rand()*.026,.13+rand()*.34,.038],r:[rand()*.54-.23,rand()*3,rand()*.85-.425],color:rand()>.55?0x697b6d:0x455e50});
  }
  repeatBatch(new T.IcosahedronGeometry(1,0),solid(0xffffff),rocks,56);
  repeatBatch(new T.IcosahedronGeometry(1,0),solid(0xffffff),beachRocks,56);
  const grassGeo=new T.ConeGeometry(1,1,3);grassGeo.translate(0,.5,0);repeatBatch(grassGeo,solid(0xffffff),blades,56);
  function glowTexture(){
    const c=document.createElement('canvas');c.width=c.height=128;const ctx=c.getContext('2d');
    const gr=ctx.createRadialGradient(64,64,0,64,64,64);
    [[0,1],[.075,.91],[.18,.48],[.38,.16],[.67,.044],[1,0]].forEach(([p,a])=>gr.addColorStop(p,'rgba(255,255,255,'+a+')'));
    ctx.fillStyle=gr;ctx.fillRect(0,0,128,128);return new T.CanvasTexture(c);
  }
  const haloMap=glowTexture();
  function glow(parent,color,x,y,z,size,opacity=1) {
    const material=new T.SpriteMaterial({map:haloMap,color,opacity,transparent:true,blending:T.AdditiveBlending,depthWrite:false,fog:false});
    const s=new T.Sprite(material);s.position.set(x,y,z);s.scale.setScalar(size);parent.add(s);return s;
  }
  const bulb=basic(0xffe4a5),shade=solid(0x384750,.55,.4);
  for(let i=-5;i<=5;i++){
    const lamp=new T.Group();scene.add(lamp);lamp.position.set(lampOffset+i*spacing,0,-2.65);
    moving.push({obj:lamp,start:lamp.position.x,period:11*spacing});
    bar(lamp,poleMat,V(0,0,0),V(0,3.88,0),.045);
    bar(lamp,poleMat,V(0,.01,0),V(0,.34,0),.09);
    bar(lamp,goldPaint,V(0,.27,0),V(0,.31,0),.097);
    curveTube(lamp,poleMat,[V(0,3.83,0),V(0,4.19,.05),V(0,4.42,.30),V(0,4.44,.69),V(0,4.26,.93)],.042);
    mesh(lamp,new T.ConeGeometry(.261,.16,14),shade,0,4.20,.93);
    const lightGlass=mesh(lamp,new T.SphereGeometry(1,12,7),bulb,0,4.11,.93);lightGlass.scale.set(.197,.11,.19);
    glow(lamp,0xffad5f,0,4.095,.93,2.65,.72);glow(lamp,0xffd195,0,4.095,.93,.76,.95);
    // A softly fading shaft below the glass.
    const cone=mesh(lamp,new T.ConeGeometry(1.47,3.85,28,1,true),new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,blending:T.AdditiveBlending,
      vertexShader:`varying float level;void main(){level=uv.y;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader:`varying float level;void main(){float a=pow(level,2.5)*.021;gl_FragColor=vec4(.96,.65,.31,a);}`}),0,2.15,.93);cone.renderOrder=2;
  }
  // Faceted headlands rise out of the water. Each ring has an irregular outline.
  function island(parent,cx,cz,sx,sz,height,color,water=-.88) {
    const n=23,pts=[],colors=[],rows=[],c=new T.Color(color);
    const shape=Array.from({length:n},()=>.84+rand()*.23);
    for(const [radius,lift] of [[1,0],[.87,.34],[.54,.76],[.17,1]]){
      const ring=[];
      for(let i=0;i<n;i++){
        const a=tau*i/n,r=shape[i]*radius;
        ring.push([cx+(Math.cos(a)*r+.14*lift)*sx,water+(lift*(.75+rand()*.36))*height,cz+Math.sin(a)*r*sz]);
      }rows.push(ring);
    }
    function face(a,b,d){pts.push(...a,...b,...d);const k=.82+rand()*.20;for(let i=0;i<3;i++)colors.push(c.r*k,c.g*k,c.b*k);}
    for(let j=0;j<3;j++)for(let i=0;i<n;i++){
      let k=(i+1)%n;face(rows[j][i],rows[j+1][i],rows[j][k]);face(rows[j][k],rows[j+1][i],rows[j+1][k]);
    }
    for(let i=1;i<n-1;i++)face(rows[3][0],rows[3][i+1],rows[3][i]);
    const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pts,3));g.setAttribute('color',new T.Float32BufferAttribute(colors,3));g.computeVertexNormals();return mesh(parent,g,new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide}));
  }
  const horizon=new T.Group();scene.add(horizon);
  [[-105,-96,56,13,7],[-51,-98,29,10,4],[38,-92,34,14,6],[94,-85,54,19,15],[-48,-53,12,4.6,2.3],[26,-60,12,6,2.7],[48,-54,18,8,5.3]].forEach(a=>island(horizon,...a,0x27374e));
  for(let i=-3;i<=3;i++)island(horizon,i*44,35+rand()*22,30+rand()*17,23,9+rand()*15,0x243245,-1.2);
  island(horizon,-126,5,18,25,8,0x303e51,-1.5);island(horizon,140,2,23,27,12,0x303e51,-1.5);
  const tower=new T.Group();horizon.add(tower);tower.position.set(-48,.85,-53);
  const ivory=solid(0xd3cdc2),signal=solid(0x974c43),towerDark=solid(0x344957);
  mesh(tower,new T.CylinderGeometry(.34,.52,3.6,12),ivory,0,1.8,0);
  mesh(tower,new T.CylinderGeometry(.39,.42,.66,12),signal,0,2.2,0);
  mesh(tower,new T.CylinderGeometry(.57,.46,.15,12),towerDark,0,3.66,0);
  mesh(tower,new T.CylinderGeometry(.28,.28,.47,10),bulb,0,3.97,0);
  for(let i=0;i<6;i++){let a=i*tau/6;bar(tower,towerDark,V(.32*Math.cos(a),3.7,.32*Math.sin(a)),V(.32*Math.cos(a),4.22,.32*Math.sin(a)),.026);}
  mesh(tower,new T.ConeGeometry(.49,.30,12),signal,0,4.36,0);
  const beacon=glow(tower,0xffd99a,0,3.99,0,3.1,.8);
  box(tower,ivory,1.42,.48,.18,1.32,.85,.82);const roof=mesh(tower,new T.ConeGeometry(1.02,.63,4),signal,1.42,1.12,.18);roof.rotation.y=Math.PI/4;
  box(tower,bulb,1.43,.54,.597,.19,.25,.02);
  const trees=[];
  for(let i=0;i<550;i++){
    const x=rand()*115,z=10+rand()*24,h=1.6+rand()*5.8;
    for(let j=0;j<3;j++)trees.push({x,y:h*(.28+.235*j),z,s:[h*(.23-.045*j),h*(.56-.095*j),h*(.23-.045*j)],r:[0,rand()*3,0],color:j===2?0x2d4248:0x263a3e});
  }
  repeatBatch(new T.ConeGeometry(1,1,5),solid(0xffffff),trees,115);
  // Layered contact shadows keep both wheels firmly on the asphalt.
  function shadow(x,z,sx,sz,alpha){
    const mat=new T.MeshBasicMaterial({map:haloMap,color:0x030b15,transparent:true,opacity:alpha,depthWrite:false});
    const plane=new T.PlaneGeometry(sx,sz);plane.rotateX(-Math.PI/2);const m=mesh(scene,plane,mat,x,.006,z);m.renderOrder=1;
  }
  shadow(-.28,.01,5.4,1.45,.60);shadow(-.96,0,.63,.28,.96);shadow(.96,0,.63,.28,.96);
  const shadowGeometry=new T.PlaneGeometry(10,7.20);shadowGeometry.rotateX(-Math.PI/2);
  const projected=mesh(scene,shadowGeometry,new T.ShadowMaterial({opacity:.37,depthWrite:false}),0,.009,1.31);
  projected.receiveShadow=true;projected.renderOrder=2;
  return function updateWorld(t,distance,camera){
    sky.position.copy(camera.position);skyUniforms.origin.value.copy(camera.position);skyUniforms.clock.value=t;
    u.clock.value=t;u.travel.value=distance;
    for(const m of moving)m.obj.position.x=m.instanced?-((distance%m.period)+m.period)%m.period:cycle(m.start-distance,m.period);
    horizon.position.x=-2.4*Math.sin(distance/164);beacon.material.opacity=.65+.24*Math.cos(t*.69);
    key.intensity=2.25+.42*Math.cos((distance-lampOffset)*tau/spacing);
  };
};
