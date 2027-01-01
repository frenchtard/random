// One environment per player. No DOM, fonts, lyrics or playback controls here.
"use strict";
importScripts("encore-art.js", "encore.js");

let render, key;
self.onmessage = ({ data }) => {
  if (data.key !== key) {
    key = data.key;
    render = Encore.renderer(key, (w, h) => new OffscreenCanvas(w, h));
  }
  const { plate, tones } = render(data);
  const bitmap = plate.transferToImageBitmap();
  self.postMessage({ bitmap, tones }, [bitmap]);
};
