/* The rider faces +X. All geometry and animation are generated locally. */
window.createRider = function createRider(THREE) {
  const T = THREE;
  const tau = Math.PI * 2;
  const v = (x, y, z) => new T.Vector3(x, y, z);
  const group = new T.Group();
  group.name = 'Pelican & touring bicycle';
  const sub = (parent) => { const g = new T.Group(); parent.add(g); return g; };
  const frame = sub(group), bird = sub(group), head = sub(bird);
  const materials = new Map();
  const modes = {
    paint: { roughness: .78, metalness: .02 },
    satin: { roughness: .45, metalness: .12 },
    metal: { roughness: .36, metalness: .53 },
    lamp: { roughness: .27, emissive: 0xffc371, emissiveIntensity: 2.1 },
    ruby: { roughness: .32, emissive: 0xff5137, emissiveIntensity: 1.2 }
  };
  function material(color, mode = 'paint') {
    const key = color + mode;
    if (!materials.has(key)) {
      const m = new T.MeshStandardMaterial({ color, ...modes[mode] });
      m.userData.mode = mode;
      materials.set(key, m);
    }
    return materials.get(key);
  }
  function add(parent, geom, color, mode) {
    const m = new T.Mesh(geom, material(color, mode));
    parent.add(m);
    return m;
  }
  function oval(p, x, y, z, a, b, c, color, mode, detail = 16) {
    const m = add(p, new T.SphereGeometry(1, detail, Math.max(6, Math.round(detail * .6))), color, mode);
    m.position.set(x,y,z); m.scale.set(a,b,c);
    return m;
  }
  function box(p,x,y,z,a,b,c,color,mode) {
    const m=add(p,new T.BoxGeometry(a,b,c),color,mode); m.position.set(x,y,z); return m;
  }
  const up = v(0,1,0);
  function orient(m, a, b, radius = 1) {
    const d = b.clone().sub(a);
    m.position.copy(a).addScaledVector(d,.5);
    m.quaternion.setFromUnitVectors(up,d.clone().normalize());
    m.scale.set(radius, d.length(), radius);
  }
  function rod(p, a, b, radius, color, mode, sides = 9, endScale = 1) {
    const m = add(p,new T.CylinderGeometry(endScale,1,1,sides),color,mode);
    orient(m,v(...a),v(...b),radius); return m;
  }
  function curve(p, points, radius, color, mode, steps = 16, sides = 7) {
    const path = new T.CatmullRomCurve3(points.map(a => v(...a)));
    return add(p,new T.TubeGeometry(path,steps,radius,sides,false),color,mode);
  }
  function hoop(p,x,y,z,r,t,color,mode) {
    const m=add(p,new T.TorusGeometry(r,t,8,64),color,mode); m.position.set(x,y,z); return m;
  }
  function surface(p,pos,idx,color,mode) {
    const g=new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(pos,3)); g.setIndex(idx); g.computeVertexNormals();
    return add(p,g,color,mode);
  }
  // Cross sections give the bill, plumage, and helmet distinct silhouettes.
  // X loft sections contain x, y, z, upper depth, lower depth, and half-width.
  function loft(p, sections, color, mode, slices = 20, vertical = false) {
    const pos=[], idx=[];
    sections.forEach(([x,y,z,a,b,c],i) => {
      for (let j=0; j<slices; j++) {
        const co=Math.cos(j*tau/slices), si=Math.sin(j*tau/slices);
        if (vertical) pos.push(x + a*co,y,z + c*si);
        else pos.push(x,y + (co>=0?a:b)*co,z + c*si);
        if(i+1===sections.length) continue;
        const k=i*slices+j,n=i*slices+(j+1)%slices;
        if(vertical) idx.push(k,k+slices,n+slices,k,n+slices,n);
        else idx.push(k,n,n+slices,k,n+slices,k+slices);
      }
    });
    // Capped open rings matter on the visor and frame bags.
    const end=(sections.length-1)*slices;
    for(let j=1;j<slices-1;j++) {
      if(vertical) idx.push(0,j,j+1,end,end+j+1,end+j);
      else idx.push(0,j+1,j,end,end+j,end+j+1);
    }
    return surface(p,pos,idx,color,mode);
  }
  function fin(p, outline, z, thick, color) {
    const shape=new T.Shape();
    outline.forEach(([x,y],i)=> i ? shape.lineTo(x,y) : shape.moveTo(x,y));
    shape.closePath();
    const g=new T.ExtrudeGeometry(shape,{depth:thick,bevelEnabled:false,curveSegments:3});
    const m=add(p,g,color); m.position.z=z-thick/2; return m;
  }
  const wheelGroups=[];
  const rubber=0x182731, chrome=0xc1d5d5, dark=0x344b51;
  const mint=0x77d9c6, jade=0x278b86, gold=0xdba65e;
  for (const x of [-.96,.96]) {
    const w=sub(group); w.position.set(x,.62,0); wheelGroups.push(w);
    hoop(w,0,0,0,.556,.059,rubber);
    for(const s of [-1,1]) {
      hoop(w,0,0,s*.044,.542,.020,0xd4b18b);
      hoop(w,0,0,s*.044,.520,.008,0xe5dcc2);
      hoop(w,0,0,s*.026,.499,.015,chrome,'metal');
      for(let j=0;j<18;j++) {
        const a=(j+s*.18)*tau/18, b=a+s*.38;
        rod(w,[Math.cos(b)*.064,Math.sin(b)*.064,s*.100],[Math.cos(a)*.491,Math.sin(a)*.491,s*.020],.0055,0xb2c7cb,'metal',4);
      }
    }
    rod(w,[0,0,-.13],[0,0,.13],.049,dark,'metal',12);
    for(const s of [-1,1]) oval(w,0,0,s*.094,.073,.073,.020,chrome,'metal',12);
    const reflector=box(w,.33,.30,.030,.088,.027,.016,0xeac788); reflector.rotation.z=.73;
    oval(w,0,.487,.035,.013,.027,.013,dark,'metal',8);
    // The mudguards stay fixed while the wire wheels rotate.
    const arc=[];
    for(let j=0;j<=22;j++) {
      const a=(x<0?-.11:.09)*Math.PI + j/22 * (x<0?1.23: .98)*Math.PI;
      arc.push([x+.64*Math.cos(a),.62+.64*Math.sin(a),0]);
    }
    for(const s of [-1,1]) curve(frame,arc.map(([a,b])=>[a,b,s*.038]),.027,jade,'satin',28);
    curve(frame,arc,.036,mint,'satin',28);
  }
  const bb=[-.055,.72,0], seat=[-.39,1.47,0], front=[.59,1.42,0], headTop=[.66,1.58,0];
  rod(frame,bb,seat,.049,mint,'satin');
  rod(frame,bb,front,.060,mint,'satin');
  curve(frame,[[-.37,1.41,0],[-.12,1.35,0],[.14,1.38,0],[.62,1.53,0]],.043,mint,'satin');
  rod(frame,front,headTop,.066,mint,'satin',16);
  for(const s of [-1,1]){
    curve(frame,[[-.96,.62,s*.14],[-.74,.64,s*.10],[-.055,.72,s*.076]],.028,jade,'satin');
    rod(frame,[-.96,.62,s*.14],[-.37,1.41,s*.026],.025,mint,'satin');
    curve(frame,[[.63,1.45,s*.035],[.70,1.25,s*.105],[.82,.86,s*.115],[.96,.62,s*.13]],.035,mint,'satin');
    oval(frame,.96,.62,s*.136,.045,.052,.014,chrome,'metal');
    curve(frame,[[-.96,.62,s*.14],[-1.09,.88,s*.11],[-1.28,1.16,s*.07]],.009,chrome,'metal');
    curve(frame,[[.96,.62,s*.14],[.75,.85,s*.104],[.46,1.015,s*.068]],.009,chrome,'metal');
  }
  // Small enamel bands on the steel downtube.
  [[.35,1.16],[.40,1.21]].forEach(([x,y])=>rod(frame,[x-.014,y-.015,0],[x+.014,y+.015,0],.061,0xf3dfad,'satin'));
  rod(frame,[-.39,1.43,0],[-.46,1.65,0],.033,chrome,'metal');
  curve(frame,[[-.65,1.63,-.065],[-.49,1.57,0],[-.28,1.64,0]],.017,dark,'metal');
  const saddle=loft(frame,[[-.73,1.67,0,.020,.015,.06],[-.64,1.68,0,.057,.042,.155],[-.51,1.68,0,.060,.052,.142],[-.31,1.68,0,.042,.033,.063],[-.21,1.69,0,.020,.020,.027]],0x794c3d,'satin');
  for(const s of [-1,1]) oval(frame,-.63,1.68,s*.151,.016,.014,.008,gold,'metal',8);
  rod(frame,[.64,1.53,0],[.70,1.75,0],.031,chrome,'metal');
  rod(frame,[.70,1.75,0],[.79,1.80,0],.035,dark,'metal');
  for(const s of [-1,1]){
    curve(frame,[[.79,1.80,0],[.81,1.82,s*.14],[.75,1.89,s*.24],[.63,1.88,s*.32]],.024,chrome,'metal');
    rod(frame,[.72,1.89,s*.267],[.615,1.877,s*.330],.036,0x794c3d,'satin');
    curve(frame,[[.75,1.88,s*.25],[.72,1.83,s*.29],[.66,1.82,s*.32]],.009,chrome,'metal');
    curve(frame,[[.75,1.85,s*.26],[.92,1.67,s*.17],[.66,1.43,s*.105],[.75,1.18,s*.08]],.006,rubber);
  }
  // Chain and crank, with a solid chain guard and cut-out chainwheel.
  hoop(frame,bb[0],bb[1],.105,.164,.023,0xc1ccc2,'metal');
  hoop(frame,-.96,.62,.113,.073,.012,dark,'metal');
  curve(frame,[[-.965,.691,.111],[-.45,.805,.111],[-.065,.888,.111],[.101,.78,.111],[.08,.63,.111],[-.06,.558,.111],[-.47,.550,.111],[-.963,.548,.111],[-1.031,.613,.111],[-.965,.691,.111]],.012,0x526260,'metal',45,6);
  const crank=sub(group); crank.position.set(bb[0],bb[1],0);
  for(let i=0;i<5;i++){
    const a=i*tau/5;
    rod(crank,[0,0,.106],[.145*Math.cos(a),.145*Math.sin(a),.106],.015,chrome,'metal',7);
  }
  for(const s of [-1,1]) {
    rod(crank,[0,0,s*.145],[s*.205,0,s*.19],.020,chrome,'metal');
    rod(crank,[s*.205,0,s*.18],[s*.205,0,s*.29],.016,dark,'metal',8);
  }
  oval(frame,bb[0],bb[1],0,.050,.050,.16,dark,'metal');
  // A slatted wicker basket with flared walls, corner bindings and rolled rim.
  const bx=1.226, by=1.235;
  function basketLoop(t,radius,color) {
    const w=.249+t*.091, d=.186+t*.071, y=by+t*.351;
    const corners=[[bx-w,y,-d],[bx+w,y,-d],[bx+w,y,d],[bx-w,y,d]];
    corners.forEach((a,i)=>rod(frame,a,corners[(i+1)%4],radius,color,'paint',6));
  }
  box(frame,bx,by,0,.495,.034,.369,0xac7846);
  for(let i=0;i<7;i++) basketLoop(i/6,.0105+(i===6?.008:0),[0xe0ac65,0xbf884e,0xd59c58][i%3]);
  for(const side of [-1,1]) {
    for(let j=0;j<=7;j++){
      const f=j/7*2-1;
      rod(frame,[bx+.249*f,by,side*.186],[bx+.340*f,by+.351,side*.257],.0125,0xe7b976,'paint',6);
    }
    for(let j=1;j<5;j++) {
      const f=j/5*2-1;
      rod(frame,[bx+side*.249,by,.186*f],[bx+side*.340,by+.351,.257*f],.0125,0xdbab70,'paint',6);
    }
    curve(frame,[[.96,.63,side*.14],[1.05,.87,side*.15],[1.27,1.23,side*.17]],.016,dark,'metal');
    rod(frame,[.71,1.53,side*.075],[.95,1.47,side*.18],.017,dark,'metal');
  }
  function fish(x,y,z,scale,angle,yaw,tint) {
    const f=sub(frame); f.position.set(x,y,z); f.rotation.set(0,yaw,angle); f.scale.setScalar(scale);
    loft(f,[[-.25,0,0,.032,.03,.023],[-.16,.005,0,.078,.056,.045],[.015,0,0,.106,.092,.065],[.155,0,0,.086,.083,.057],[.246,-.006,0,.036,.031,.029],[.266,-.006,0,.007,.007,.005]],tint,'satin',16);
    fin(f,[[-.239,.022],[-.395,.119],[-.359,.012],[-.405,-.090],[-.245,-.021]],0,.027,0x66a8b4);
    fin(f,[[-.087,.079],[-.075,.150],[.056,.096]],0,.018,0x45949f);
    fin(f,[[-.085,-.062],[-.129,-.116],[.018,-.089]],0,.012,0x54929e);
    for(const s of [-1,1]){
      const stripe=oval(f,.009,-.023,s*.052,.174,.037,.018,0xd8e9d8,'satin'); stripe.rotation.z=.04;
      oval(f,.172,.016,s*.051,.026,.028,.012,0xf8efc9,'satin',12);
      oval(f,.177,.018,s*.061,.013,.015,.008,0x132e42,'satin',12);
      curve(f,[[.12,.043,s*.055],[.105,.004,s*.064],[.116,-.044,s*.055]],.004,0x559899);
      for(let j=0;j<4;j++){
        const m=oval(f,-.142+j*.058,.044,s*.050,.006,.016,.007,0x47848f);
        m.rotation.z=-.48;
      }
    }
  }
  fish(1.20,1.59,.088,1.10,-.34,-.15,0x95d7d6);
  fish(1.24,1.625,-.050,.99,.49,.22,0x7ab6c5);
  fish(1.39,1.54,-.115,.81,-.72,-.32,0xb1d8c8);
  // A brass dynamo lamp below the basket and an enamel rear reflector.
  rod(frame,[1.31,1.225,0],[1.41,1.17,0],.019,dark,'metal');
  oval(frame,1.435,1.17,0,.110,.079,.076,0xb4a67d,'metal');
  oval(frame,1.513,1.17,0,.038,.069,.065,0xffe1a0,'lamp');
  oval(frame,-1.52,.94,0,.040,.046,.039,0xff5c42,'ruby');

  const white=0xfff1d6, ivory=0xf2e4cb, shade=0xd5d4c7;
  // Tail and scapular feathers fan from the seat to the rear rack.
  for(const s of [-1,0,1]){
    const m=loft(bird,[[-1.22,1.99,s*.099,.008,.008,.010],[-1.01,2.028,s*.075,.048,.039,.077],[-.73,2.054,s*.046,.087,.066,.112],[-.47,2.055,s*.018,.070,.067,.097]],s===0?0x9eacac:0x788b92);
    m.rotation.z=s*.013;
  }
  loft(bird,[[-1.06,2.02,0,.015,.011,.018],[-.89,2.05,0,.117,.093,.14],[-.69,2.09,0,.218,.212,.254],[-.46,2.11,0,.289,.318,.310],[-.25,2.12,0,.316,.330,.323],[-.04,2.13,0,.29,.249,.282],[.10,2.15,0,.235,.161,.205],[.205,2.17,0,.13,.104,.107],[.239,2.17,0,.012,.016,.012]],ivory);
  loft(bird,[
    [-.12,2.04,0,.244,.244,.236],[-.011,2.18,0,.252,.252,.235],[.071,2.32,0,.224,.224,.207],[.114,2.48,0,.175,.175,.164],[.102,2.60,0,.142,.142,.132],[.088,2.73,0,.13,.13,.129],[.121,2.86,0,.148,.148,.142],[.23,2.99,0,.194,.194,.160],[.327,3.07,0,.165,.165,.15],[.34,3.12,0,.066,.066,.077]
  ],white,'paint',22,true);
  function feather(x,y,z,len,wide,angle,color,side) {
    const m=loft(bird,[[-len,0,0,.009,.006,.005],[-len*.76,-.005,0,wide*.43,wide*.37,.026],[-len*.4,.003,0,wide*.84,wide*.62,.039],[-len*.13,.01,0,wide,wide*.83,.047],[0,0,0,wide*.59,wide*.53,.028],[.035,0,0,.004,.004,.005]],color,'paint',12);
    m.position.set(x,y,side*z); m.rotation.z=angle;
  }
  for(const s of [-1,1]) {
    // Black primaries, silver coverts and overlapping creamy contour feathers.
    feather(-.42,2.07,.199,.798,.111,.12,0x384d58,s);
    feather(-.41,2.045,.232,.735,.104,.22,0x52636b,s);
    feather(-.39,2.041,.256,.641,.097,.34,0x6b7a7c,s);
    feather(-.33,2.113,.274,.596,.128,.21,0x9da8a4,s);
    feather(-.26,2.124,.293,.53,.129,.33,0xc3c8bc,s);
    feather(-.19,2.145,.305,.419,.123,.46,0xe1e0cc,s);
    feather(-.15,2.17,.306,.346,.111,.49,0xece7d1,s);
    const shoulder=oval(bird,-.158,2.184,s*.268,.255,.183,.099,white); shoulder.rotation.z=-.22;
    // Alula and three articulated flight-feather tips wrap over each handle.
    const outer=loft(bird,[
      [-.115,2.20,s*.286,.105,.113,.068],[.023,2.19,s*.317,.112,.114,.069],[.185,2.109,s*.335,.093,.110,.059],[.352,1.994,s*.34,.067,.087,.058],[.54,1.915,s*.333,.05,.064,.053],[.644,1.898,s*.320,.037,.036,.04],[.694,1.884,s*.306,.011,.015,.018]
    ],0xf5e8cf,'paint',16);
    for(let j=0;j<3;j++){
      curve(bird,[[.40+j*.014,1.96+j*.012,s*(.344+j*.013)],[.52+j*.012,1.908+j*.012,s*(.35+j*.006)],[.666+j*.012,1.897+j*.004,s*(.321-j*.009)]],.012,[0xc7c9bc,0xe3dcc9,0xffefd8][j],'paint',8,5);
    }
  }
  // One continuous lower pouch, a dark mandibular seam and a hooked, ridged upper bill.
  loft(head,[[.076,3.055,0,.03,.04,.052],[.144,3.064,0,.172,.151,.149],[.282,3.078,0,.213,.195,.205],[.433,3.078,0,.222,.208,.215],[.544,3.063,0,.193,.180,.197],[.651,3.048,0,.13,.117,.163],[.725,3.033,0,.075,.075,.108]],white);
  loft(head,[[.382,2.973,0,.042,.074,.104],[.51,2.989,0,.072,.172,.135],[.665,3.005,0,.033,.236,.154],[.852,2.991,0,.022,.252,.148],[1.051,2.97,0,.018,.217,.121],[1.248,2.951,0,.015,.155,.089],[1.435,2.939,0,.010,.071,.058],[1.59,2.928,0,.008,.018,.025],[1.632,2.927,0,.005,.008,.01]],0xef9b59,'paint',20);
  loft(head,[[.521,3.014,0,.032,.025,.095],[.65,3.025,0,.037,.023,.155],[.88,3.005,0,.029,.021,.155],[1.11,2.98,0,.021,.020,.118],[1.38,2.956,0,.017,.019,.065],[1.594,2.943,0,.013,.011,.032],[1.66,2.937,0,.005,.009,.012]],0x925f44,'paint',16);
  loft(head,[[.51,3.058,0,.022,.030,.083],[.62,3.064,0,.064,.051,.14],[.735,3.052,0,.073,.043,.155],[.91,3.029,0,.064,.045,.145],[1.135,3.003,0,.049,.034,.108],[1.36,2.978,0,.038,.026,.072],[1.543,2.961,0,.027,.017,.039],[1.622,2.952,0,.025,.017,.026],[1.671,2.927,0,.016,.020,.014],[1.667,2.903,0,.006,.007,.005]],0xf9c77b,'satin',20);
  curve(head,[[.67,3.127,0],[.88,3.096,0],[1.12,3.052,0],[1.37,3.012,0],[1.58,2.976,0]],.006,0xffdb97,'paint',21,6);
  for(const s of [-1,1]) {
    oval(head,.525,3.100,s*.184,.099,.087,.034,0xf5deac);
    oval(head,.535,3.103,s*.205,.069,.072,.029,0xffefd5,'satin');
    oval(head,.546,3.107,s*.226,.049,.056,.018,0x344f58,'satin');
    oval(head,.553,3.111,s*.240,.035,.043,.010,0x172c39,'satin');
    oval(head,.566,3.132,s*.249,.012,.015,.006,0xfff9e8,'satin',10);
    const nostril=oval(head,.737,3.085,s*.130,.031,.007,.008,0x9b7757); nostril.rotation.z=-.14;
    curve(head,[[.30,3.012,s*.181],[.37,2.977,s*.176],[.439,2.969,s*.168]],.013,shade,'paint',9);
    curve(head,[[.65,2.848,s*.098],[.83,2.787,s*.075],[1.015,2.8,s*.068],[1.222,2.839,s*.050],[1.395,2.884,s*.039]],.006,0xf7b573,'paint',18,5);
  }
  // Two-piece touring helmet. The shell has its own brim, vents, stripe and webbing.
  loft(head,[[.369,3.174,0,.308,.308,.238],[.351,3.199,0,.327,.327,.251],[.335,3.229,0,.318,.318,.251]],0x243a40,'satin',28,true);
  loft(head,[[.354,3.204,0,.323,.323,.252],[.332,3.264,0,.313,.313,.247],[.325,3.337,0,.273,.273,.229],[.328,3.397,0,.205,.205,.188],[.343,3.44,0,.109,.109,.120],[.345,3.453,0,.016,.016,.017]],0x287e79,'satin',32,true);
  loft(head,[[.416,3.207,0,.010,.01,.150],[.57,3.212,0,.022,.018,.187],[.691,3.203,0,.018,.012,.131],[.748,3.192,0,.009,.009,.079]],0x256c69,'satin',16);
  curve(head,[[.013,3.229,0],[.060,3.320,0],[.174,3.414,0],[.343,3.454,0],[.507,3.419,0],[.638,3.319,0],[.664,3.277,0]],.013,0xf2d99e,'satin',32,8);
  for(const s of [-1,1]) {
    curve(head,[[.172,3.212,s*.210],[.246,3.067,s*.203],[.340,2.935,s*.165],[.408,2.896,s*.100]],.018,0x334748,'paint',14,6);
    curve(head,[[.516,3.212,s*.208],[.451,3.060,s*.207],[.341,2.935,s*.165]],.014,0x334748,'paint',12,6);
    oval(head,.176,3.218,s*.216,.024,.023,.011,0xe0b776,'metal',10);
    const buckle=box(head,.347,2.941,s*.169,.045,.036,.027,gold,'metal'); buckle.rotation.z=-.38;
    for(const [x,y,z,rx,rot] of [[.187,3.319,.203,.064,.46],[.357,3.346,.208,.076,.02],[.521,3.302,.195,.051,-.50]]) {
      const vent=oval(head,x,y,s*z,rx,.025,.015,0x205451,'paint',12);
      vent.rotation.z=rot; vent.rotation.x=-s*.28;
    }
  }

  // Bake each rigid assembly into just a few vertex-coloured batches.
  const mergedMaterials=new Map();
  function bake(g) {
    g.updateWorldMatrix(true,true);
    const inv=new T.Matrix4().copy(g.matrixWorld).invert(), matrix=new T.Matrix4();
    const pools=new Map();
    for(const child of [...g.children]) {
      // Animated subassemblies in bird must retain their own pivots.
      if(child===head) continue;
      child.traverse(node=>{
        if(!node.isMesh) return;
        const mode=node.material.userData.mode, col=node.material.color;
        if(!pools.has(mode)) pools.set(mode,{pos:[],norm:[],color:[]});
        const pool=pools.get(mode), geom=node.geometry.clone();
        matrix.multiplyMatrices(inv,node.matrixWorld); geom.applyMatrix4(matrix);
        const ps=geom.getAttribute('position'), ns=geom.getAttribute('normal'), ind=geom.index;
        const count=ind?ind.count:ps.count;
        for(let i=0;i<count;i++){
          const k=ind?ind.getX(i):i;
          pool.pos.push(ps.getX(k),ps.getY(k),ps.getZ(k));
          pool.norm.push(ns.getX(k),ns.getY(k),ns.getZ(k));
          pool.color.push(col.r,col.g,col.b);
        }
        geom.dispose(); node.geometry.dispose();
      });
      g.remove(child);
    }
    pools.forEach((data,mode)=>{
      if(!mergedMaterials.has(mode)) mergedMaterials.set(mode,new T.MeshStandardMaterial({vertexColors:true,...modes[mode]}));
      const geom=new T.BufferGeometry();
      geom.setAttribute('position',new T.Float32BufferAttribute(data.pos,3));
      geom.setAttribute('normal',new T.Float32BufferAttribute(data.norm,3));
      geom.setAttribute('color',new T.Float32BufferAttribute(data.color,3));
      geom.computeBoundingSphere();
      const mesh=new T.Mesh(geom,mergedMaterials.get(mode)); mesh.castShadow=true; mesh.receiveShadow=true;
      g.add(mesh);
    });
  }
  [frame,...wheelGroups,crank,head,bird].forEach(bake);
  // Feet stay level on the pedals. The two-link legs follow the crank through a full turn.
  const legs=[];
  for(const s of [-1,1]) {
    const thigh=add(group,new T.SphereGeometry(1,12,8),ivory);
    const shin=add(group,new T.CylinderGeometry(.7,1,1,9),0xcb844d);
    const joint=oval(group,0,0,0,.063,.059,.054,0xe7ab68);
    const foot=sub(group);
    box(foot,0,-.032,0,.171,.037,.129,rubber,'satin');
    for(const side of [-1,1]) box(foot,0,-.031,side*.065,.078,.018,.006,0xf1ad55,'satin');
    loft(foot,[[-.10,.030,0,.031,.028,.055],[-.046,.035,0,.039,.032,.067],[.033,.024,0,.028,.019,.071],[.103,.008,0,.010,.007,.066],[.125,.003,0,.008,.006,.045]],0xf1ac60,'paint',12);
    for(let j=-1;j<=1;j++){
      const toe=oval(foot,.095,.013,j*.041,.058,.014,.016,0xed9c55,'paint',10);
      toe.rotation.y=-.22*j;
    }
    bake(foot); legs.push({s,thigh,shin,joint,foot});
  }
  const hip=v(0,0,0), ankle=v(0,0,0), knee=v(0,0,0), delta=v(0,0,0);
  function update(t,speed=3.5) {
    const phase=-t*speed*1.22;
    for(const w of wheelGroups) w.rotation.z=-t*speed/.615;
    crank.rotation.z=phase;
    const bounce=.014*Math.sin(2*phase);
    bird.position.y=bounce;
    bird.rotation.z=.005*Math.sin(phase);
    head.position.set(.010*Math.sin(phase),.005*Math.sin(2*phase),0);
    for(const {s,thigh,shin,joint,foot} of legs) {
      const a=phase+(s<0?Math.PI:0);
      foot.position.set(bb[0]+.205*Math.cos(a),bb[1]+.205*Math.sin(a),s*.245);
      hip.set(-.327,1.87+bounce,s*.165);
      ankle.copy(foot.position); ankle.x-=.055; ankle.y+=.047;
      delta.subVectors(ankle,hip);
      const d=Math.hypot(delta.x,delta.y),ux=delta.x/d,uy=delta.y/d;
      const l1=.57,l2=.78;
      const along=Math.max(0,Math.min(l1,(l1*l1-l2*l2+d*d)/(2*d)));
      const across=Math.sqrt(Math.max(0,l1*l1-along*along));
      knee.set(hip.x+along*ux-uy*across,hip.y+along*uy+ux*across,s*.253);
      orient(thigh,hip,knee,1); thigh.scale.set(.095,hip.distanceTo(knee)*.585,.078);
      orient(shin,knee,ankle,.035); joint.position.copy(knee);
    }
  }
  update(0);
  return {group,update};
};
