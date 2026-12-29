import { images } from "../api.js";

export const presets = {
  heritage: images.heritage,
  couple: "/images/banners/banner3.png",
  aodai: images.aodai,
  suit: images.suit,
  wedding: "/images/banners/banner2.png",
  yearbook: "/images/banners/banner1.png",
};

export const defaultFrames = [
  { image: "heritage", zoom: 1, x: 50, y: 50 },
  { image: "couple", zoom: 1.48, x: 52, y: 66 },
  { image: "aodai", zoom: 1, x: 50, y: 50 },
  { image: "suit", zoom: 1, x: 50, y: 50 },
  { image: "wedding", zoom: 1.6, x: 54, y: 53 },
  { image: "suit", zoom: 1.55, x: 55, y: 15 },
];

export function frameSource(frame) {
  return presets[frame.image] ?? frame.image;
}

// The thumbnails and both faces of the film use the same portrait crop.
export function frameCrop(width, height, { zoom, x, y }) {
  const w = Math.min(width, height * 0.8) / zoom;
  const h = w / 0.8;
  return [(width - w) * x / 100, (height - h) * y / 100, w, h];
}

export async function readPhoto(src) {
  const photo = new Image();
  photo.src = src;
  await photo.decode();
  return photo;
}

export async function prepareUpload(file) {
  if (!["image/jpeg", "image/png", "image/webp"].includes(file.type) || file.size > 12 * 1024 ** 2)
    throw new Error("Chọn ảnh JPG, PNG hoặc WebP tối đa 12 MB.");
  const url = URL.createObjectURL(file);
  try {
    const photo = await readPhoto(url);
    const scale = Math.min(1, 960 / Math.max(photo.width, photo.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(photo.width * scale));
    canvas.height = Math.max(1, Math.round(photo.height * scale));
    const ctx = canvas.getContext("2d");
    ctx.fillStyle = "#f8f6f0";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(photo, 0, 0, canvas.width, canvas.height);
    for (const quality of [0.9, 0.77, 0.6]) {
      const data = canvas.toDataURL("image/jpeg", quality);
      if (data.length <= 400000) return data;
    }
    throw new Error("Ảnh quá lớn, vui lòng chọn ảnh khác.");
  } finally {
    URL.revokeObjectURL(url);
  }
}
