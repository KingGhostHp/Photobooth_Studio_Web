import * as THREE from "three";
import { buildCamera, lightStudio } from "./camera";
import { createStrip } from "./strip";
import { readPhoto } from "./frames";

const start = { yaw: -.41, pitch: .22 };
const TAU = Math.PI * 2;
const clamp = (v) => THREE.MathUtils.clamp(v, -1.1, 1.1);

export async function createScene(canvas, onFailure) {
  const logo = await readPhoto("/brand/aura-wordmark.svg");
  const context = canvas.getContext("webgl2", { alpha: true, antialias: true });
  if (!context) throw new Error("WebGL 2 unavailable");
  const renderer = new THREE.WebGLRenderer({ canvas, context, alpha: true, antialias: true });
  const scene = new THREE.Scene();
  const view = new THREE.PerspectiveCamera(26, 1, .2, 50);
  view.position.z = 16;
  const strip = createStrip();
  const model = buildCamera(logo);
  model.scale.setScalar(.935);
  model.position.set(-.23, .03, 0);
  strip.group.position.x = -.24;
  scene.add(model, strip.group);
  lightStudio(scene);
  let { yaw, pitch } = start;
  let spin = 0, phase = 0, pointer = null, active = false, playing = true;
  let disposed = false, request = 0, last = 0, ready = false, revision = 0;
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)");

  function schedule() {
    if (ready && active && !disposed && !request) request = requestAnimationFrame(render);
  }
  function render(now) {
    request = 0;
    if (!active || disposed) return;
    const dt = last ? Math.min(.1, (now - last) / 1000) : 0;
    last = now;
    if (!pointer && Math.abs(spin) > .01) {
      yaw += spin * dt;
      spin *= Math.exp(-5.8 * dt);
    }
    if (playing && !pointer) phase = (phase + dt / 28) % 1;
    strip.advance(-1 / 12 - phase);
    model.rotation.set(pitch, yaw, -.105, "ZXY");
    renderer.render(scene, view);
    if (!pointer && (playing || Math.abs(spin) > .01)) schedule();
    else last = 0;
  }
  function resize() {
    const w = canvas.clientWidth, h = canvas.clientHeight;
    if (!w || !h) return;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2, 1200 / Math.max(w, h)));
    renderer.setSize(w,h,false);
    view.aspect = w / h;
    view.fov = THREE.MathUtils.radToDeg(2 * Math.atan(Math.max(7.1, 7.15 / view.aspect) / 32));
    view.updateProjectionMatrix();
    schedule();
  }
  const bounds = new ResizeObserver(resize);
  bounds.observe(canvas);
  resize();
  const visibility = new IntersectionObserver(([entry]) => {
    active = entry.isIntersecting;
    last = 0;
    schedule();
  });
  visibility.observe(canvas);

  function begin(event) {
    if (!event.isPrimary || event.button !== 0) return;
    canvas.setPointerCapture(event.pointerId);
    pointer = event;
    spin = 0;
  }
  function drag(event) {
    if (pointer?.pointerId !== event.pointerId) return;
    const scale = TAU / Math.max(320, canvas.clientWidth);
    const angle = (event.clientX - pointer.clientX) * scale;
    yaw += angle;
    pitch = clamp(pitch + (event.clientY - pointer.clientY) * scale * .6);
    spin = reduce.matches ? 0 : THREE.MathUtils.clamp(
      angle * 1000 / Math.max(12, event.timeStamp - pointer.timeStamp), -3, 3,
    );
    pointer = event;
    schedule();
  }
  function release(event) {
    if (pointer?.pointerId !== event.pointerId) return;
    if (event.type === "pointercancel" || event.timeStamp - pointer.timeStamp > 90) spin = 0;
    pointer = null;
    last = 0;
    schedule();
  }
  function reset() {
    yaw = start.yaw;
    pitch = start.pitch;
    spin = 0;
    schedule();
  }
  function keydown(event) {
    switch (event.key) {
      case "ArrowLeft": yaw -= .22; break;
      case "ArrowRight": yaw += .22; break;
      case "ArrowUp": pitch = clamp(pitch - .16); break;
      case "ArrowDown": pitch = clamp(pitch + .16); break;
      case "Home": reset(); break;
      default: return;
    }
    event.preventDefault();
    spin = 0;
    schedule();
  }
  const handlers = { pointerdown: begin, pointermove: drag, lostpointercapture: release,
    pointerup: release, pointercancel: release, keydown, webglcontextlost: onFailure };
  for (const [type, handler] of Object.entries(handlers)) canvas.addEventListener(type, handler);
  return {
    reset,
    play(value) {
      playing = value;
      last = 0;
      schedule();
    },
    async update(frames) {
      const id = ++revision;
      await strip.update(frames);
      if (disposed || id !== revision) return;
      ready = true;
      schedule();
    },
    focus(index) {
      phase = index / 6;
      schedule();
    },
    dispose() {
      disposed = true;
      cancelAnimationFrame(request);
      bounds.disconnect();
      visibility.disconnect();
      for (const [type, handler] of Object.entries(handlers)) canvas.removeEventListener(type, handler);
      const materials = new Set(), textures = new Set([scene.environment]);
      scene.traverse((node) => {
        if (!node.isMesh) return;
        node.geometry.dispose();
        if (node.isInstancedMesh) node.dispose();
        materials.add(node.material);
      });
      for (const material of materials) {
        if (material.map) textures.add(material.map);
        if (material.bumpMap) textures.add(material.bumpMap);
        material.dispose();
      }
      for (const map of textures) map.dispose();
      renderer.dispose();
      renderer.forceContextLoss();
    },
  };
}
