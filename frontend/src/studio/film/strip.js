import * as THREE from "three";
import { frameCrop, frameSource, readPhoto } from "./frames";

const SIDE = 320;
const COUNT = 6;
const TAU = 2 * Math.PI;

function drawFilm(ctx, photos, frames, reverse) {
  ctx.clearRect(0, 0, SIDE, COUNT * SIDE);
  frames.forEach((frame, i) => {
    ctx.save();
    ctx.translate(0, i * SIDE);
    if (reverse) {
      ctx.translate(0, SIDE);
      ctx.scale(1, -1);
    }
    ctx.fillStyle = "#211f1c";
    ctx.fillRect(0, 0, SIDE, SIDE);
    ctx.fillStyle = "#bc7442";
    ctx.fillRect(4, 0, 1, SIDE);
    ctx.fillRect(SIDE - 5, 0, 1, SIDE);
    for (const x of [12,288]) {
      for (let y = 11; y < SIDE; y += 40) {
        ctx.beginPath();
        ctx.roundRect(x, y, 20, 16, 3);
        ctx.save();
        ctx.clip();
        ctx.clearRect(x, y, 20, 16);
        ctx.restore();
      }
    }
    const img = photos[i];
    ctx.drawImage(img, ...frameCrop(img.width, img.height, frame), 40, 10, 240, 300);
    ctx.fillStyle = "#f4b765";
    ctx.font = "bold 11px monospace";
    ctx.fillText("AURA   400", 44, 9);
    ctx.fillText("0" + (i + 1) + "  ▶", 238, 9);
    ctx.restore();
  });
}

// Two spans of six frames. The strip travels around the camera in a tilted
// vertical plane. Bank the edges toward the viewer to keep the portraits wide.
function ribbon() {
  const steps = 192;
  const positions = [], colors = [], uv = [], indices = [];
  for (let i = 0; i <= steps; i++) {
    const t = TAU * i / steps;
    const c = Math.cos(t), s = Math.sin(t);
    const light = .52 + .39 * Math.abs(c) + .09 * c;
    for (const edge of [-1, 1]) {
      positions.push(2.06 * c + edge * .697, 3.1 * s, 2.45 * c - edge * .493);
      uv.push((edge + 1) / 2, 2 * i / steps);
      colors.push(light, light, light);
    }
    const a = 2 * i;
    if (i < steps) indices.push(a,a+1,a+2,a+2,a+1,a+3);
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  geometry.setAttribute("color", new THREE.Float32BufferAttribute(colors, 3));
  geometry.setIndex(indices);
  return geometry;
}

export function createStrip() {
  const geometry = ribbon();
  const group = new THREE.Group();
  group.rotation.set(.215, 0, -.39, "ZXY");
  const maps = [THREE.FrontSide, THREE.BackSide].map((side) => {
    const canvas = document.createElement("canvas");
    canvas.width = SIDE;
    canvas.height = SIDE * COUNT;
    const map = new THREE.CanvasTexture(canvas);
    map.colorSpace = THREE.SRGBColorSpace;
    map.wrapT = THREE.RepeatWrapping;
    map.anisotropy = 4;
    const material = new THREE.MeshBasicMaterial({
      map, side, vertexColors: true, alphaTest: .25, alphaToCoverage: true,
    });
    group.add(new THREE.Mesh(geometry, material));
    return map;
  });
  let revision = 0;
  // Reuse decoded originals while the editor moves the crop sliders.
  const sources = new Map();
  return {
    group,
    async update(frames) {
      const id = ++revision;
      const urls = frames.map(frameSource);
      for (const url of sources.keys()) {
        if (!urls.includes(url)) sources.delete(url);
      }
      const photos = await Promise.all(urls.map((url) => {
        if (!sources.has(url)) sources.set(url, readPhoto(url));
        return sources.get(url);
      }));
      if (id !== revision) return;
      maps.forEach((map, i) => {
        drawFilm(map.image.getContext("2d"), photos, frames, i === 1);
        map.needsUpdate = true;
      });
    },
    advance(offset) {
      for (const map of maps) map.offset.y = offset;
    },
  };
}
