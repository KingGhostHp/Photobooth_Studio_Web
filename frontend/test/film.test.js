import { test } from "node:test";
import assert from "node:assert/strict";
import { defaultFrames, frameCrop, frameSource } from "../src/studio/film/frames.js";

test("the default film has six local photos, uploaded photos retain their source", () => {
  assert.equal(defaultFrames.length, 6);
  for (const frame of defaultFrames) assert.match(frameSource(frame), /^\/images\//);
  const image = "data:image/jpeg;base64,/9j/2Q==";
  assert.equal(frameSource({ image }), image);
});

test("film crop respects the chosen focus, stays inside the photo and keeps 4:5", () => {
  assert.deepEqual(frameCrop(1000, 1000, { zoom: 1, x: 50, y: 50 }), [100, 0, 800, 1000]);
  assert.deepEqual(frameCrop(800, 1200, { zoom: 2, x: 100, y: 100 }), [400, 700, 400, 500]);
  for (const [w,h] of [[241,1567], [1280,720], [2048,2048]]) {
    for (const zoom of [1, 1.45, 3]) {
      for (const x of [0,50,100]) {
        const [sx,sy,sw,sh] = frameCrop(w,h,{zoom,x,y:100-x});
        assert(sx >= 0 && sy >= 0 && sx + sw <= w && sy + sh <= h);
        assert(Math.abs(sw/sh - .8) < 1e-10);
      }
    }
  }
});
