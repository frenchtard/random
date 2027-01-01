# Listening models for Big lyrics

Big lyrics downloads these once to hear the words and the beat of your own song files in the browser. This branch holds only these files and is never merged into `main`. `listener.js` on `main` names the exact commit it uses and checks every part's SHA-256, so don't rewrite this branch.

The models are cut into parts of 40 MB. Joined in order, the files are:

| File | What it is | From | Licence |
|---|---|---|---|
| `voice.onnx` | HTDemucs (`955717e8`), which parts the voice from the music. Converted to ONNX, with its spectrograms computed outside the model and its weights stored at half precision. | [Demucs](https://github.com/facebookresearch/demucs), Meta | MIT |
| `letters.onnx` | MMS forced aligner (`MMS_FA` in torchaudio), which hears letters. Converted to ONNX, its large matrices at 8 bits and the rest stored at half precision. | [MMS](https://github.com/facebookresearch/fairseq/tree/main/examples/mms), Meta | [CC BY-NC 4.0](https://creativecommons.org/licenses/by-nc/4.0/): not for commercial use |
| `beats.bin` | The eight networks that find beats (`beats_blstm_1` to `8`, 2015). Only their numbers, at half precision, in the order `foot.js` reads them. | [madmom](https://github.com/CPJKU/madmom) 0.16.1, by Sebastian Böck, Florian Krebs, Gerhard Widmer and others at JKU Linz | [CC BY-NC-SA 4.0](https://creativecommons.org/licenses/by-nc-sa/4.0/): not for commercial use, and adaptations carry the same licence |
| `engine.mjs`, `engine.wasm` | The engine that runs them, from `onnxruntime-web` 1.31.1. | [ONNX Runtime](https://github.com/microsoft/onnxruntime), Microsoft | MIT |
| `latin.js` | Writes other scripts in Latin letters, so the aligner can read them. any-ascii 0.3.3 in one file. | [AnyAscii](https://github.com/anyascii/anyascii) | ISC |
