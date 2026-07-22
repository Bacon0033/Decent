import { readFile, writeFile } from 'node:fs/promises';

const JSON_CHUNK_TYPE = 0x4e4f534a;

const [inputPath, outputPath] = process.argv.slice(2);
if (!inputPath || !outputPath) {
  throw new Error('Usage: node scripts/strip-glb-to-default-scene.mjs <input.glb> <output.glb>');
}

const source = await readFile(inputPath);
if (source.toString('ascii', 0, 4) !== 'glTF' || source.readUInt32LE(4) !== 2) {
  throw new Error('Input must be a glTF 2.0 binary file.');
}

const chunks = [];
for (let offset = 12; offset < source.length;) {
  const length = source.readUInt32LE(offset);
  const type = source.readUInt32LE(offset + 4);
  chunks.push({ type, data: source.subarray(offset + 8, offset + 8 + length) });
  offset += 8 + length;
}

const jsonChunk = chunks.find((chunk) => chunk.type === JSON_CHUNK_TYPE);
if (!jsonChunk) throw new Error('GLB does not contain a JSON chunk.');

const document = JSON.parse(jsonChunk.data.toString('utf8').trimEnd());
const defaultSceneIndex = Number.isInteger(document.scene) ? document.scene : 0;
const defaultScene = document.scenes?.[defaultSceneIndex];
if (!defaultScene) throw new Error('GLB does not define a valid default scene.');

const baseName = (name = '') => name.replace(/\.\d{3}$/, '');
const activeNodeIndices = new Set();
const visitNode = (nodeIndex) => {
  if (activeNodeIndices.has(nodeIndex)) return;
  activeNodeIndices.add(nodeIndex);
  for (const childIndex of document.nodes[nodeIndex]?.children ?? []) visitNode(childIndex);
};
for (const rootNodeIndex of defaultScene.nodes ?? []) visitNode(rootNodeIndex);

const activeHasLed = [...activeNodeIndices].some(
  (nodeIndex) => baseName(document.nodes[nodeIndex]?.name) === 'LED_GroupHead_Ring',
);
if (!activeHasLed) {
  const activeControllerIndex = [...activeNodeIndices].find(
    (nodeIndex) => baseName(document.nodes[nodeIndex]?.name) === '14020 ASSY Group Head Controller',
  );
  const ledNodeIndex = document.nodes.findIndex(
    (node) => baseName(node?.name) === 'LED_GroupHead_Ring',
  );

  if (activeControllerIndex !== undefined && ledNodeIndex >= 0) {
    for (const node of document.nodes) {
      if (!node.children?.includes(ledNodeIndex)) continue;
      node.children = node.children.filter((childIndex) => childIndex !== ledNodeIndex);
    }
    document.nodes[activeControllerIndex].children ??= [];
    document.nodes[activeControllerIndex].children.push(ledNodeIndex);
    console.log('Moved LED_GroupHead_Ring onto the active group-head controller.');
  }
}

document.scenes = [defaultScene];
document.scene = 0;

const jsonBytes = Buffer.from(JSON.stringify(document), 'utf8');
const paddedJsonLength = Math.ceil(jsonBytes.length / 4) * 4;
const paddedJson = Buffer.alloc(paddedJsonLength, 0x20);
jsonBytes.copy(paddedJson);
jsonChunk.data = paddedJson;

const totalLength = 12 + chunks.reduce((total, chunk) => total + 8 + chunk.data.length, 0);
const output = Buffer.allocUnsafe(totalLength);
output.write('glTF', 0, 'ascii');
output.writeUInt32LE(2, 4);
output.writeUInt32LE(totalLength, 8);

let outputOffset = 12;
for (const chunk of chunks) {
  output.writeUInt32LE(chunk.data.length, outputOffset);
  output.writeUInt32LE(chunk.type, outputOffset + 4);
  chunk.data.copy(output, outputOffset + 8);
  outputOffset += 8 + chunk.data.length;
}

await writeFile(outputPath, output);
console.log(`Kept default scene "${defaultScene.name ?? 'Scene'}" in ${outputPath}`);
