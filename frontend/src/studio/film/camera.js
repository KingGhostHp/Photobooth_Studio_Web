import * as THREE from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";

function paint(width, height, draw) {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  draw(canvas.getContext("2d"), width, height);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

// Broad studio softboxes, with a dark horizon for the machined edges.
export function lightStudio(scene) {
  const map = paint(512, 256, (ctx) => {
    const sky = ctx.createLinearGradient(0, 0, 0, 256);
    for (const [stop, color] of [[0, "#fff8ea"], [.39, "#b6ab96"], [.5, "#353438"],
      [.57, "#1e1e21"], [.88, "#ddc8b0"], [1, "#fff8eb"]]) sky.addColorStop(stop, color);
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, 512, 256);
    ctx.fillStyle = "#fff";
    for (const x of [18, 109, 270, 460]) ctx.fillRect(x, 34, 33, 104);
    ctx.fillRect(332, 42, 87, 62);
    ctx.fillStyle = "#171414";
    for (const x of [66, 186, 251, 437]) ctx.fillRect(x, 52, 16, 118);
  });
  map.mapping = THREE.EquirectangularReflectionMapping;
  scene.environment = map;
  scene.environmentIntensity = .87;
  const key = new THREE.DirectionalLight(0xfff4e6, 1.76);
  key.position.set(-4, 6, 5);
  const edge = new THREE.DirectionalLight(0xffe1bd, 1.35);
  edge.position.set(3, 4, -2);
  scene.add(key, edge, new THREE.HemisphereLight(0xe9efff, 0xffdfc1, .65));
}

function grain(ctx, w, h) {
  ctx.fillStyle = "#777";
  ctx.fillRect(0, 0, w, h);
  let seed = 42;
  const random = () => (seed = (1664525 * seed + 1013904223) >>> 0) / 4294967296;
  for (let i = 0; i < 14500; i++) {
    const value = 60 + Math.floor(random() * 145);
    ctx.fillStyle = `rgb(${value},${value},${value})`;
    ctx.beginPath();
    ctx.ellipse(random() * w, random() * h, 1 + random() * 4, 1 + random() * 2, random() * 3, 0, Math.PI * 2);
    ctx.fill();
  }
}

function optics(ctx) {
  const radial = ctx.createRadialGradient(254, 247, 12, 256, 256, 256);
  for (const [r, c] of [[0, "#10111a"], [.29, "#060a13"], [.33, "#415256"],
    [.37, "#0b141d"], [.52, "#2b4352"], [.6, "#111929"], [.72, "#141826"],
    [.84, "#384b4c"], [.9, "#171a28"], [.96, "#070912"], [1, "#29354a"]])
    radial.addColorStop(r, c);
  ctx.fillStyle = radial;
  ctx.fillRect(0, 0, 512, 512);
  for (const [x,y,r,color] of [[147,109,154,"#ffc2709c"],[340,362,155,"#774fe888"],[130,305,90,"#129cbc70"]]) {
    const haze = ctx.createRadialGradient(x,y,0,x,y,r);
    haze.addColorStop(0, color);
    haze.addColorStop(1, "transparent");
    ctx.fillStyle = haze;
    ctx.fillRect(0,0,512,512);
  }
  for (const [x,y,w,h,c] of [[156,114,83,24,"#fdf4dc9c"],[190,157,43,9,"#fffbeacc"],
    [353,331,40,17,"#8bbae47d"],[158,194,8,8,"white"],[307,152,15,15,"#a6fcfa78"]]) {
    ctx.fillStyle = c;
    ctx.beginPath();
    ctx.ellipse(x,y,w,h,-.6,0,Math.PI*2);
    ctx.fill();
  }
}

function lensType(ctx) {
  ctx.translate(512, 512);
  ctx.fillStyle = "#efe8d6";
  ctx.font = "500 47px Arial";
  ctx.textAlign = "center";
  for (const [label, sign] of [["A U R A    •    A S P H .", 1], ["1 : 1.8     50 mm     ∅ 49", -1]]) {
    ctx.save();
    ctx.rotate(-sign * (label.length - 1) * .042);
    for (const char of label) {
      ctx.fillText(char, 0, sign > 0 ? -418 : 449);
      ctx.rotate(sign * .084);
    }
    ctx.restore();
  }
}

export function buildCamera(logo) {
  const body = new THREE.Group();
  const material = (color, metalness, roughness, extra) =>
    new THREE.MeshStandardMaterial({color, metalness, roughness, ...extra});
  const silver = material(0xe1dbd0, .86, .28);
  const bright = material(0xf9f4eb, .96, .16);
  const gunmetal = material(0x373734, .82, .32);
  const black = material(0x19191a, .44, .39);
  const rubber = material(0x121215, .05, .64);
  const red = material(0xb84123, .25, .31);
  const gold = material(0xd19b52, .75, .33);
  const texture = paint(512,256,grain);
  texture.colorSpace = THREE.NoColorSpace;
  const leather = material(0x453932, .06, .74, { map: texture, bumpMap: texture, bumpScale: .28 });
  const place = (geometry, mat, x, y, z) => {
    const mesh = new THREE.Mesh(geometry, mat);
    mesh.position.set(x,y,z);
    body.add(mesh);
    return mesh;
  };
  const box = (w,h,d,r,mat,x,y,z) =>
    place(new RoundedBoxGeometry(w,h,d,2,r), mat,x,y,z);
  const disc = (r,thickness,mat,x,y,z,top = false) => {
    const m = place(new THREE.CylinderGeometry(r,r,thickness,64),mat,x,y,z);
    if (!top) m.rotation.x = Math.PI / 2;
    return m;
  };
  const rim = (r,t,mat,x,y,z) =>
    place(new THREE.TorusGeometry(r,t,8,80),mat,x,y,z);
  const face = (w,h,map,x,y,z,back=false) => {
    const mesh = place(new THREE.PlaneGeometry(w,h),
      new THREE.MeshBasicMaterial({map,transparent:true}), x,y,z);
    if (back) mesh.rotation.y = Math.PI;
  };
  // One instanced draw per milled grip instead of hundreds of individual teeth.
  const knurl = (radius, depth, n, mat, x, y, z, top=false) => {
    const teeth = new THREE.InstancedMesh(
      new THREE.BoxGeometry(radius * 3 / n, .024, depth), mat, n);
    const m = new THREE.Matrix4();
    for (let i = 0; i < n; i++) {
      const a = Math.PI * 2 * i / n;
      m.makeRotationZ(a).setPosition(-Math.sin(a)*radius,Math.cos(a)*radius,0);
      teeth.setMatrixAt(i,m);
    }
    teeth.position.set(x,y,z);
    if (top) teeth.rotation.x = Math.PI / 2;
    body.add(teeth);
  };

  // Rangefinder chassis, leatherette wrap and satin metal plates.
  box(4.3,2.46,1.22,.19,black,0,0,0);
  box(4.33,1.72,1.26,.15,leather,0,-.19,0);
  box(4.34,.59,1.26,.13,silver,0,.953,0);
  box(4.32,.22,1.245,.1,silver,0,-1.151,0);
  for (const y of [.662,-1.045]) box(4.28,.033,1.24,.015,gunmetal,0,y,0);
  const brand = new THREE.CanvasTexture(logo);
  brand.colorSpace = THREE.SRGBColorSpace;
  brand.anisotropy = 4;
  face(1.09,.325,brand,-1.385,.957,.634);
  box(.83,.4,.09,.045,gunmetal,1.38,.951,.632);
  box(.72,.33,.074,.036,black,1.38,.951,.674);
  const finder = material(0x284344,.55,.1);
  box(.59,.255,.05,.023,finder,1.38,.951,.703);
  box(.21,.083,.012,.005,silver,1.25,.995,.732);
  box(.33,.305,.06,.025,gunmetal,.623,.95,.63);
  box(.26,.235,.04,.018,finder,.623,.95,.67);
  disc(.119,.07,gunmetal,-.55,.96,.63);
  disc(.081,.076,black,-.55,.96,.641);
  disc(.13,.082,red,-1.67,.31,.626);
  rim(.13,.012,bright,-1.67,.31,.665);
  box(.21,1.52,.15,.07,black,1.77,-.19,.59);
  for (const sign of [-1,1]) {
    box(.19,.27,.29,.06,silver,sign*2.15,.535,0);
    rim(.119,.031,bright,sign*2.284,.5,.026);
  }
  // Shutter release, winding lever, shutter speed and rewind dials.
  for (const [x,r,h,mat] of [[-1.59,.346,.215,silver],[-.817,.209,.113,bright],[1.51,.4,.182,gunmetal]]) {
    disc(r+.024,.05,black,x,1.254,0,true);
    disc(r,h,mat,x,1.285+h/2,0,true);
    knurl(r,h*.79,66,mat,x,1.28+h/2,0,true);
    disc(r*.78,.022,x<0?gunmetal:silver,x,1.291+h,0,true);
  }
  disc(.125,.058,red,-.817,1.434,0,true);
  box(.707,.06,.151,.03,bright,1.668,1.517,-.06).rotation.y = -.24;
  box(.646,.098,.59,.028,gunmetal,.07,1.29,-.195);
  for (const x of [-.21,.35]) box(.104,.076,.566,.018,bright,x,1.355,-.195);
  // Rear door, eyecup, thumb rest and film speed memo dial.
  box(3.635,1.55,.098,.05,gunmetal,0,-.2,-.626);
  box(3.54,1.46,.098,.048,leather,0,-.2,-.644);
  box(.86,.43,.192,.071,rubber,1.373,.95,-.646);
  box(.574,.271,.054,.025,finder,1.373,.95,-.746);
  for (const [r,z,m] of [[.493,-.71,black],[.422,-.754,silver],[.353,-.79,gunmetal]]) disc(r,.065,m,0,-.19,z);
  face(.54,.26,paint(300,144,(ctx)=>{
    ctx.fillStyle="#eee9da";ctx.font="bold 45px Arial";ctx.textAlign="center";
    ctx.fillText("ISO",150,48);ctx.fillText("400",150,112);
  }),0,-.19,-.83,true);
  box(.6,.142,.125,.05,black,-1.38,.903,-.63);
  for (const x of [-1.895,1.895]) disc(.045,.03,gunmetal,x,1.016,-.628);

  const y = -.15, x = .03;
  for (const [radius,from,to,mat] of [
    [1.105,.59,.72,gunmetal],[1.028,.72,.82,bright],[.97,.82,1.01,black],
    [.978,1.01,1.07,silver],[.954,1.07,1.51,black],[.964,1.51,1.573,gunmetal],
    [.924,1.573,1.674,black],[.925,1.674,1.711,gold],[.926,1.711,1.878,black],
    [.915,1.878,1.939,gunmetal],[.9,1.939,1.977,black],[.648,1.977,2.006,rubber],
  ]) disc(radius,to-from,mat,x,y,(from+to)/2);
  knurl(.966,.133,92,gunmetal,x,y,.915);
  knurl(.955,.351,138,gunmetal,x,y,1.29);
  knurl(.925,.14,115,gunmetal,x,y,1.795);
  rim(.898,.014,gunmetal,x,y,1.976);
  rim(.655,.015,gunmetal,x,y,1.991);
  rim(.594,.028,gunmetal,x,y,2.01);
  rim(.555,.014,black,x,y,2.032);
  face(1.79,1.79,paint(1024,1024,lensType),x,y,1.98);
  const glass = place(new THREE.SphereGeometry(.553,64,32),
    material(0xffffff,.18,.19,{map:paint(512,512,optics),envMapIntensity:.48}),
    x,y,2.016);
  // Project the optical coating straight onto the front of a shallow convex lens.
  glass.scale.z=.24;
  const {position,uv}=glass.geometry.attributes;
  for(let i=0;i<uv.count;i++)
    uv.setXY(i,position.getX(i)/1.11+.5,position.getY(i)/1.11+.5);
  box(.07,.089,.054,.009,red,x,.84,1.54);
  return body;
}
