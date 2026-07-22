import { readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';

const [, , inputPath, outputPath] = process.argv;

if (!inputPath || !outputPath) {
  throw new Error('Usage: node scripts/extract-camera-animation.mjs <input.glb> <output.json>');
}

const bytes = await readFile(inputPath);
const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);

if (view.getUint32(0, true) !== 0x46546c67 || view.getUint32(4, true) !== 2) {
  throw new Error(`${inputPath} is not a glTF 2.0 binary file.`);
}

const jsonLength = view.getUint32(12, true);
const json = JSON.parse(bytes.subarray(20, 20 + jsonLength).toString('utf8').replace(/[\0 ]+$/u, ''));
const binaryChunkOffset = 20 + jsonLength + 8;

const componentReaders = {
  5120: { bytes: 1, read: (data, offset) => data.getInt8(offset) },
  5121: { bytes: 1, read: (data, offset) => data.getUint8(offset) },
  5122: { bytes: 2, read: (data, offset) => data.getInt16(offset, true) },
  5123: { bytes: 2, read: (data, offset) => data.getUint16(offset, true) },
  5125: { bytes: 4, read: (data, offset) => data.getUint32(offset, true) },
  5126: { bytes: 4, read: (data, offset) => data.getFloat32(offset, true) },
};

const componentCounts = {
  SCALAR: 1,
  VEC2: 2,
  VEC3: 3,
  VEC4: 4,
  MAT2: 4,
  MAT3: 9,
  MAT4: 16,
};

function readAccessor(index) {
  const accessor = json.accessors[index];
  const bufferView = json.bufferViews[accessor.bufferView];
  const component = componentReaders[accessor.componentType];
  const componentCount = componentCounts[accessor.type];
  const packedStride = component.bytes * componentCount;
  const stride = bufferView.byteStride ?? packedStride;
  const start = binaryChunkOffset + (bufferView.byteOffset ?? 0) + (accessor.byteOffset ?? 0);
  const values = [];

  for (let item = 0; item < accessor.count; item += 1) {
    const itemOffset = start + item * stride;
    for (let value = 0; value < componentCount; value += 1) {
      values.push(component.read(view, itemOffset + value * component.bytes));
    }
  }

  return values;
}

const animation = json.animations?.find(({ name }) => name === 'CameraAction');
if (!animation) throw new Error(`CameraAction was not found in ${inputPath}.`);

const cameraNodeIndex = json.nodes.findIndex(({ name }) => name === 'Camera');
const cameraNode = json.nodes[cameraNodeIndex];
if (cameraNodeIndex < 0 || cameraNode.camera === undefined) {
  throw new Error(`Camera node was not found in ${inputPath}.`);
}

const tracks = {};
for (const channel of animation.channels) {
  if (channel.target.node !== cameraNodeIndex) continue;
  const sampler = animation.samplers[channel.sampler];
  tracks[channel.target.path] = {
    interpolation: sampler.interpolation ?? 'LINEAR',
    times: readAccessor(sampler.input),
    values: readAccessor(sampler.output),
  };
}

if (!tracks.translation || !tracks.rotation) {
  throw new Error(`CameraAction in ${inputPath} is missing translation or rotation tracks.`);
}

const anchorNames = [
  'Driptray tooltip',
  'Group head tooltip',
  'Steamwand tooltip',
  'Steamwand output tooltip',
  'Portafilter tooltip',
  'Water tank tooltip',
  'Tablet tooltip',
  'Steam Emitter',
];
const anchors = Object.fromEntries(anchorNames.map((name) => {
  const node = json.nodes.find((candidate) => candidate.name === name);
  if (!node) throw new Error(`${name} was not found in ${inputPath}.`);
  return [name, node.translation ?? [0, 0, 0]];
}));

const camera = json.cameras[cameraNode.camera];
const duration = Math.max(...tracks.translation.times, ...tracks.rotation.times);
const output = {
  source: path.basename(inputPath),
  duration,
  camera,
  tracks,
  anchors,
};

await writeFile(outputPath, `${JSON.stringify(output)}\n`);
console.log(`Extracted ${tracks.translation.times.length} camera keyframes to ${outputPath}.`);
