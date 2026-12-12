import { pipeline, RawImage, env } from '@huggingface/transformers';
import fs from 'fs';
env.cacheDir = './models';
const [inp, out] = process.argv.slice(2);
const img = new RawImage(new Uint8ClampedArray(fs.readFileSync(inp)), 1024, 1024, 3);
const depth = await pipeline('depth-estimation', 'onnx-community/depth-anything-v2-small', { dtype: 'fp32' });
const t0 = Date.now();
const res = await depth(img);
const pd = res.predicted_depth; // tensor [H, W] (relative inverse depth: bigger = nearer)
const [H, W] = pd.dims.slice(-2);
const data = Float32Array.from(pd.data);
fs.writeFileSync(out, Buffer.from(data.buffer));
fs.writeFileSync(out + '.json', JSON.stringify({ W, H }));
console.log('depth', W, H, 'in', Date.now() - t0, 'ms');
