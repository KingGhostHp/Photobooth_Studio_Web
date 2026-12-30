// All measurements are in paper coordinates. Feed the texture through the
// stationary slot, so the part still inside the printer never bends or shows.
const width = 480;
const length = 1440;
const step = 3;

function paperTexture(name, number, paper, ink) {
  const texture = document.createElement("canvas");
  texture.width = width;
  texture.height = length;
  const pen = texture.getContext("2d");
  pen.fillStyle = paper;
  pen.fillRect(0, 0, width, length);
  pen.fillStyle = ink;
  pen.font = "bold 20px sans-serif";
  pen.fillText("A U R A    S T U D I O", 24, 42);
  pen.textAlign = "right";
  pen.fillText("N° " + String(number).padStart(2, "0"), width - 24, 42);
  pen.textAlign = "center";
  pen.font = "30px serif";
  pen.fillText("✳", width / 2, 44);
  pen.font = "italic 35px Georgia, serif";
  const label = name.length > 40 ? name.slice(0, 38) + "…" : name;
  pen.fillText(label, width / 2, length - 37, width - 44);
  return texture;
}

function printPhoto(texture, photo, index) {
  const pen = texture.getContext("2d");
  const w = 436, h = 302;
  const scale = Math.max(w / photo.width, h / photo.height);
  const sw = w / scale, sh = h / scale;
  const focus = [0.06, 0.26, 0.2, 0.54][index];
  pen.drawImage(photo, (photo.width - sw) / 2, (photo.height - sh) * focus,
    sw, sh, 22, 66 + index * 320, w, h);
}

function paperLight(ctx) {
  const { canvas } = ctx;
  const light = ctx.createLinearGradient(0, 0, 0, canvas.height);
  light.addColorStop(0, "#1d120993");
  light.addColorStop(0.043, "#1d120900");
  light.addColorStop(0.23, "#fff7dc21");
  light.addColorStop(0.45, "#fff7dc00");
  light.addColorStop(0.67, "#25130e1f");
  light.addColorStop(0.82, "#25130e00");
  light.addColorStop(0.93, "#ffeec534");
  return light;
}

// Integrate the local pitch along the paper. The feed moves the photos,
// while the shadow near the printer mouth stays fixed.
function project(ctx, texture, light, feed, sway) {
  const { canvas } = ctx;
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  const visible = length * feed;
  let y = 0;
  for (let pos = 0; pos < visible; pos += step) {
    const t = pos / length;
    const wave = Math.sin(2 * Math.PI * t);
    const pitch = 0.58 * wave + 0.95 * t ** 5;
    const bend = (0.106 + sway) * t * t - 0.058 * Math.sin(Math.PI * t) ** 2;
    const tilt = (0.2 + 2 * sway) * t - 0.16 * wave;
    const perspective = 1 + 0.105 * Math.sin(Math.PI * t) ** 2 + 0.055 * t;
    const x = canvas.width / 2 + bend * length;
    const dy = Math.cos(pitch) * (1 - tilt * tilt / 2);
    const span = Math.min(step, visible - pos);
    const w = width * perspective;
    const cos = Math.cos(tilt), sin = Math.sin(tilt);
    ctx.setTransform(cos, -sin, sin, cos, x, y);
    // Slight overlap prevents bright seams at fractional device pixels.
    const h = span * dy + 1.6;
    ctx.drawImage(texture, 0, length - visible + pos, width, span, -w / 2, 0, w, h);
    y += span * dy;
  }
  ctx.resetTransform();
  ctx.globalCompositeOperation = "source-atop";
  ctx.fillStyle = light;
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.globalCompositeOperation = "source-over";
}

export function startPrint(canvas, concept, number, shots, fallback) {
  const ctx = canvas.getContext("2d");
  const style = getComputedStyle(canvas);
  const texture = paperTexture(concept.name, number,
    style.getPropertyValue("--frame-paper"), style.getPropertyValue("--frame-ink"));
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  let frame, started, feed = reduced.matches ? 1 : 0, sway = 0;
  const light = paperLight(ctx);
  const paint = () => project(ctx, texture, light, feed, sway);
  const photos = shots.map((src, index) => {
    const photo = new Image();
    photo.onload = () => {
      printPhoto(texture, photo, index);
      if (feed === 1) paint();
    };
    photo.onerror = () => {
      photo.onerror = null;
      photo.src = fallback;
    };
    photo.src = src;
    return photo;
  });
  function advance(now) {
    started ??= now;
    const seconds = (now - started) / 1000;
    const progress = Math.min(1, seconds / 1.18);
    feed = reduced.matches ? 1 : 1 - (1 - progress) ** 1.55;
    const elapsed = Math.max(0, seconds - 0.85);
    sway = reduced.matches ? 0 : 0.055 * Math.sin(11 * elapsed) * Math.exp(-4.8 * elapsed);
    if (!reduced.matches && seconds < 1.95) frame = requestAnimationFrame(advance);
    else sway = 0;
    paint();
  }
  frame = requestAnimationFrame(advance);
  return () => {
    cancelAnimationFrame(frame);
    for (const photo of photos) photo.onload = photo.onerror = null;
  };
}
