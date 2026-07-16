import { useEffect, useRef, useState, type WheelEvent as ReactWheelEvent } from 'react';
import { X } from 'lucide-react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { de1FeatureShowcaseItems } from '../data/de1FeatureShowcase';

interface MachineExplorer3DProps {
  onClose?: () => void;
  isClosing?: boolean;
  mode?: 'overlay' | 'hero';
}

type LoadState = 'loading' | 'ready' | 'error';
type InteractionId = 'groupHead' | 'steamwand' | 'portafilter' | 'tablet' | 'tank' | 'dripTray' | 'wholeMachine';
type RenderQualityTier = 'low' | 'medium' | 'high' | 'ultra';

interface BrowserNavigatorHints extends Navigator {
  connection?: {
    effectiveType?: string;
    saveData?: boolean;
  };
  deviceMemory?: number;
}

interface RenderQualityProfile {
  tier: RenderQualityTier;
  pixelRatio: number;
  maxPixelRatio: number;
  antialias: boolean;
  powerPreference: WebGLPowerPreference;
  targetFrameMs: number;
}

interface TooltipConfig {
  id: InteractionId;
  anchorName: string;
  title: string;
  copy: string;
  offset: { x: number; y: number };
}

interface ProjectedTooltip extends TooltipConfig {
  anchorX: number;
  anchorY: number;
  boxX: number;
  boxY: number;
  boxWidth: number;
  visible: boolean;
}

interface TooltipHold {
  start: number;
  end: number;
  anchors: string[];
  autoSteam?: boolean;
}

interface TourChapter {
  id: string;
  label: string;
  detail: string;
  frame: number;
}

type CompassDestination =
  | { id: string; label: string; kind: 'tour'; frame: number }
  | { id: string; label: string; kind: 'feature'; progress: number };

const MODEL_URL = '/models/espresso_machine_interactive.glb';

function createStudioGradient() {
  const canvas = document.createElement('canvas');
  canvas.width = 32;
  canvas.height = 512;
  const context = canvas.getContext('2d');
  if (!context) return null;
  const gradient = context.createLinearGradient(0, 0, 0, canvas.height);
  gradient.addColorStop(0, '#ffffff');
  gradient.addColorStop(0.52, '#f7f7f4');
  gradient.addColorStop(1, '#e7e8e4');
  context.fillStyle = gradient;
  context.fillRect(0, 0, canvas.width, canvas.height);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.generateMipmaps = false;
  texture.minFilter = THREE.LinearFilter;
  texture.magFilter = THREE.LinearFilter;
  return texture;
}

const tooltipFrameCues = [
  { startFrame: 35, endFrame: 50, anchors: ['Group head tooltip'] },
  { startFrame: 85, endFrame: 100, anchors: ['Steamwand tooltip'] },
  { startFrame: 120, endFrame: 135, anchors: ['Steamwand output tooltip'], autoSteam: true },
  { startFrame: 170, endFrame: 185, anchors: ['Portafilter tooltip'] },
  { startFrame: 220, endFrame: 235, anchors: ['Driptray tooltip'] },
  { startFrame: 270, endFrame: 285, anchors: ['Water tank tooltip'] },
  { startFrame: 325, endFrame: 340, anchors: ['Tablet tooltip'] },
] as const;

const HERO_SCROLL_HEIGHT_VH = 2200;
const ANIMATION_SCROLL_END = 13 / 22;
const INTRO_SCROLL_FRACTION = ANIMATION_SCROLL_END * 0.08;
const TRANSITION_SCROLL_WEIGHT = 2;
const FEATURE_SCROLL_WEIGHT = 6;
const tourChapters: TourChapter[] = [
  { id: 'machine', label: 'The machine', detail: 'Full form', frame: 0 },
  { id: 'group-head', label: 'Group head', detail: 'Heat & pressure', frame: 36 },
  { id: 'steam', label: 'Steam system', detail: 'Dry steam', frame: 86 },
  { id: 'extraction', label: 'Extraction', detail: 'Flow path', frame: 171 },
  { id: 'drip-tray', label: 'Drip tray', detail: 'Service access', frame: 221 },
  { id: 'water', label: 'Water system', detail: 'Tank & supply', frame: 271 },
  { id: 'tablet', label: 'Interface', detail: 'Live control', frame: 326 },
];
const featureChapters = [
  { id: 'other-features', label: 'Other features', progress: 0 },
];
const compassDestinations: CompassDestination[] = [
  ...tourChapters.map(({ id, label, frame }) => ({ id, label, frame, kind: 'tour' as const })),
  ...featureChapters.map(({ id, label, progress }) => ({ id, label, progress, kind: 'feature' as const })),
];
const featureShowcaseColumns = [
  de1FeatureShowcaseItems.filter((_, index) => index % 2 === 0),
  de1FeatureShowcaseItems.filter((_, index) => index % 2 === 1),
];
let cachedFrameWeightCount = -1;
let cachedFrameWeights: number[] = [];
let cachedTotalFrameWeight = 0;

function mapTimelineProgressToFrame(progress: number, lastFrame: number) {
  if (lastFrame <= 0) return 0;

  if (cachedFrameWeightCount !== lastFrame) {
    cachedFrameWeightCount = lastFrame;
    cachedFrameWeights = Array.from({ length: lastFrame }, (_, frame) => {
      const isFeatureHold = tooltipFrameCues.some(
        (cue) => frame >= cue.startFrame && frame < cue.endFrame,
      );
      return isFeatureHold ? FEATURE_SCROLL_WEIGHT : TRANSITION_SCROLL_WEIGHT;
    });
    cachedTotalFrameWeight = cachedFrameWeights.reduce((total, weight) => total + weight, 0);
  }

  let remainingWeight = clamp(progress, 0, 1) * cachedTotalFrameWeight;

  for (let frame = 0; frame < cachedFrameWeights.length; frame += 1) {
    const weight = cachedFrameWeights[frame];
    if (remainingWeight <= weight) return frame + remainingWeight / weight;
    remainingWeight -= weight;
  }

  return lastFrame;
}

function mapFrameToTimelineProgress(frame: number, lastFrame: number) {
  mapTimelineProgressToFrame(0, lastFrame);
  if (!cachedTotalFrameWeight) return 0;

  const clampedFrame = clamp(frame, 0, lastFrame);
  const wholeFrames = Math.floor(clampedFrame);
  const partialFrame = clampedFrame - wholeFrames;
  let elapsedWeight = 0;
  for (let index = 0; index < wholeFrames; index += 1) {
    elapsedWeight += cachedFrameWeights[index] ?? 0;
  }
  elapsedWeight += (cachedFrameWeights[wholeFrames] ?? 0) * partialFrame;
  return elapsedWeight / cachedTotalFrameWeight;
}

function getTooltipConnectorPath(tooltip: ProjectedTooltip) {
  const boxIsLeft = tooltip.boxX < tooltip.anchorX;
  const boxWidth = Number.isFinite(tooltip.boxWidth) ? tooltip.boxWidth : 320;
  const boxEdgeX = boxIsLeft ? tooltip.boxX + boxWidth : tooltip.boxX;
  const boxEdgeY = tooltip.boxY + 48;
  const elbowX = boxEdgeX + (tooltip.anchorX - boxEdgeX) * 0.55;
  const arrowBaseX = tooltip.anchorX + (boxIsLeft ? -8 : 8);
  return `M ${boxEdgeX} ${boxEdgeY} L ${elbowX} ${boxEdgeY} L ${elbowX} ${tooltip.anchorY} L ${arrowBaseX} ${tooltip.anchorY}`;
}

function findAnimationTrack(
  animations: THREE.AnimationClip[],
  clipName: string,
  objectName: string,
  property: 'position' | 'quaternion',
) {
  const clip = animations.find((animation) => animation.name === clipName);
  return clip?.tracks.find(
    (track) => track.name.replaceAll('_', ' ').includes(objectName) && track.name.endsWith(`.${property}`),
  );
}

function buildTooltipHolds(animations: THREE.AnimationClip[]): TooltipHold[] {
  const positionTrack = findAnimationTrack(animations, 'CameraAction', 'Camera', 'position');
  if (!positionTrack?.times.length) return [];

  const lastFrame = positionTrack.times.length - 1;
  return tooltipFrameCues.map((cue) => ({
    start: Number(positionTrack.times[Math.min(cue.startFrame, lastFrame)]),
    end: Number(positionTrack.times[Math.min(cue.endFrame, lastFrame)]),
    anchors: [...cue.anchors],
    autoSteam: 'autoSteam' in cue ? cue.autoSteam : false,
  }));
}

function getRenderQualityProfile(width: number, height: number): RenderQualityProfile {
  const nav = navigator as BrowserNavigatorHints;
  const dpr = window.devicePixelRatio || 1;
  const memory = nav.deviceMemory ?? 8;
  const cores = nav.hardwareConcurrency ?? 8;
  const connection = nav.connection;
  const viewportPixels = width * height;
  const isCoarsePointer = window.matchMedia('(pointer: coarse)').matches;
  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const isVeryLargeViewport = viewportPixels >= 2560 * 1440;
  const isConstrained =
    prefersReducedMotion ||
    Boolean(connection?.saveData) ||
    connection?.effectiveType === 'slow-2g' ||
    connection?.effectiveType === '2g' ||
    memory <= 4 ||
    cores <= 4;

  if (isConstrained) {
    return {
      tier: 'low',
      pixelRatio: Math.min(dpr, 1),
      maxPixelRatio: Math.min(dpr, 1),
      antialias: false,
      powerPreference: 'default',
      targetFrameMs: 22,
    };
  }

  if (isCoarsePointer || memory <= 6 || cores <= 6) {
    return {
      tier: 'medium',
      pixelRatio: Math.min(dpr, 1.35),
      maxPixelRatio: Math.min(dpr, 1.5),
      antialias: true,
      powerPreference: 'high-performance',
      targetFrameMs: 19,
    };
  }

  if (!isVeryLargeViewport && memory >= 12 && cores >= 8) {
    const ultraPixelRatio = Math.min(Math.max(dpr, 1.5), 2.5);
    return {
      tier: 'ultra',
      pixelRatio: ultraPixelRatio,
      maxPixelRatio: ultraPixelRatio,
      antialias: true,
      powerPreference: 'high-performance',
      targetFrameMs: 17,
    };
  }

  const highPixelRatio = Math.min(Math.max(dpr, isVeryLargeViewport ? 1.15 : 1.35), 2);
  return {
    tier: 'high',
    pixelRatio: highPixelRatio,
    maxPixelRatio: highPixelRatio,
    antialias: true,
    powerPreference: 'high-performance',
    targetFrameMs: 18,
  };
}

const tooltipConfigs: TooltipConfig[] = [
  {
    id: 'groupHead',
    anchorName: 'Group head tooltip',
    title: 'Group Head',
    copy: 'Sensors read brew temperature about 1 mm above the puck in real time. A competition-grade shower screen distributes water evenly across the coffee bed.',
    offset: { x: -510, y: -118 },
  },
  {
    id: 'steamwand',
    anchorName: 'Steamwand tooltip',
    title: 'Steam Wand',
    copy: 'The cool-touch wand stays comfortable to handle and moves freely on a ball joint. The DE1PRO uses a precise 1-hole steam tip.',
    offset: { x: 240, y: -116 },
  },
  {
    id: 'steamwand',
    anchorName: 'Steamwand output tooltip',
    title: 'Steam Output',
    copy: 'Steam is heated to 160 C (320 F) and carries less water than conventional boiler steam, transferring heat with less milk dilution.',
    offset: { x: 240, y: 18 },
  },
  {
    id: 'portafilter',
    anchorName: 'Portafilter tooltip',
    title: 'Portafilter',
    copy: 'The standard 58 mm size works with a wide range of baskets, tampers, funnels, and puck screens. A bottomless portafilter is included.',
    offset: { x: -510, y: 64 },
  },
  {
    id: 'tablet',
    anchorName: 'Tablet tooltip',
    title: 'Tablet Interface',
    copy: 'A preconfigured Android tablet is included; the model and screen size can vary by production version. The open-source app is also available for macOS, Windows, and Linux.',
    offset: { x: 240, y: -128 },
  },
  {
    id: 'tank',
    anchorName: 'Water tank tooltip',
    title: 'Water Tank',
    copy: 'The 2-liter reservoir holds enough water for roughly 20 espressos. Its food-grade glazed porcelain body keeps stored water out of a plastic tank.',
    offset: { x: 240, y: 58 },
  },
  {
    id: 'dripTray',
    anchorName: 'Driptray tooltip',
    title: 'Drip Tray',
    copy: 'The standard tray is made from glazed porcelain. An optional drainable tray can connect directly to a drain for higher-volume use.',
    offset: { x: -510, y: 46 },
  },
];

const interactionObjects: Record<InteractionId, string[]> = {
  groupHead: [
    'Group Head',
    '13022_ASSY_DE1_Group_Head_13022_-_110V_Grouphead_Assembly',
    '14020_ASSY_Group_Head_Controller',
    'LED_GroupHead_Ring',
  ],
  steamwand: [
    'Steamwand',
    'Steamwand steamshowcase',
    '13028_ASSY_DE1_Steam_Wand_Defult',
    '72057_ASSY_DE1_Assembled_Steam_Wand',
    'Steam Emitter',
  ],
  portafilter: ['Portafilter', '13042_Bottomless_Portafilter'],
  tablet: ['Tablet', '13041_ASSY_DE1_Android_Tablet'],
  tank: ['Tank', '73741_DE1_Water_Tank'],
  dripTray: ['Drip tray', '13058_ASSY_DE1_Drip_Tray_', '73529_DE1_Drip_Tray_Cover', '73743_DE1_Drip_Tray'],
  wholeMachine: ['Whole Machine'],
};

function clamp(value: number, min: number, max: number) {
  return Math.min(Math.max(value, min), max);
}

function blenderNameFallback(name: string) {
  return name.replaceAll(' ', '_');
}

function getObjectByBlenderName(scene: THREE.Object3D, name: string) {
  return scene.getObjectByName(name) ?? scene.getObjectByName(blenderNameFallback(name));
}

function objectWorldPosition(object: THREE.Object3D, target = new THREE.Vector3()) {
  return object.getWorldPosition(target);
}

function projectToScreen(
  object: THREE.Object3D,
  camera: THREE.Camera,
  width: number,
  height: number,
) {
  const projected = objectWorldPosition(object).project(camera);
  return {
    x: (projected.x * 0.5 + 0.5) * width,
    y: (-projected.y * 0.5 + 0.5) * height,
    visible: projected.z > -1 && projected.z < 1,
  };
}

function createSteamTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const context = canvas.getContext('2d');
  if (!context) return new THREE.Texture();

  const gradient = context.createRadialGradient(64, 64, 8, 64, 64, 64);
  gradient.addColorStop(0, 'rgba(255,255,255,0.65)');
  gradient.addColorStop(0.4, 'rgba(255,255,255,0.28)');
  gradient.addColorStop(1, 'rgba(255,255,255,0)');
  context.fillStyle = gradient;
  context.fillRect(0, 0, 128, 128);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.needsUpdate = true;
  return texture;
}

function createLedSweepMaterial() {
  return new THREE.ShaderMaterial({
    uniforms: {
      uProgress: { value: 0 },
      uProfileProgress: { value: 0 },
      uFinishProgress: { value: 0 },
      uVariation: { value: Math.random() },
      uBaseColor: { value: new THREE.Color('#242229') },
      uPurpleColor: { value: new THREE.Color('#a855f7') },
      uPressureColor: { value: new THREE.Color('#22c55e') },
      uFlowColor: { value: new THREE.Color('#3b82f6') },
      uFinishedColor: { value: new THREE.Color('#ef4444') },
    },
    vertexShader: `
      varying vec3 vLocalPosition;

      void main() {
        vLocalPosition = position;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform float uProgress;
      uniform float uProfileProgress;
      uniform float uFinishProgress;
      uniform float uVariation;
      uniform vec3 uBaseColor;
      uniform vec3 uPurpleColor;
      uniform vec3 uPressureColor;
      uniform vec3 uFlowColor;
      uniform vec3 uFinishedColor;
      varying vec3 vLocalPosition;

      const float PI = 3.141592653589793;

      float arcGlow(float angle, float phase, float width) {
        float arc = fract(angle - phase);
        float leadingEdge = smoothstep(0.0, 0.018, arc);
        float trailingEdge = 1.0 - smoothstep(width - 0.06, width, arc);
        return leadingEdge * trailingEdge;
      }

      void main() {
        float angle = fract(atan(vLocalPosition.z, vLocalPosition.x) / (2.0 * PI) + 0.5);
        float purpleMix = 1.0 - smoothstep(0.18, 0.28, uProgress);
        float metricsMix = smoothstep(0.2, 0.3, uProgress) * (1.0 - smoothstep(0.0, 0.5, uFinishProgress));
        float finishedMix = smoothstep(0.54, 1.0, uFinishProgress);

        // The quarter arc starts an eighth-turn before the front marker so its
        // brightest midpoint stays centered on the teacup icon.
        float fixedBottomPhase = 0.625;
        float purplePhase = fixedBottomPhase;
        float pressureProfile = uProfileProgress * 0.22;
        pressureProfile += sin(uProfileProgress * PI * 2.0 + uVariation * PI) * 0.018;
        pressureProfile += sin(uProfileProgress * PI * 6.0 + uVariation) * 0.009;
        float pressurePhase = fixedBottomPhase + pressureProfile;
        float flowPhase = pressurePhase + 0.11;
        flowPhase += sin(uProfileProgress * PI * 4.0 + uVariation * 2.0) * 0.01;
        float finishedPhase = fixedBottomPhase;

        float purple = arcGlow(angle, purplePhase, 0.25) * purpleMix;
        float pressure = arcGlow(angle, pressurePhase, 0.15) * metricsMix;
        float flow = arcGlow(angle, flowPhase, 0.15) * metricsMix;
        float finished = arcGlow(angle, finishedPhase, 0.25) * finishedMix;

        vec3 glowColor = uPurpleColor * purple;
        glowColor += uPressureColor * pressure;
        glowColor += uFlowColor * flow;
        glowColor += uFinishedColor * finished;
        float glow = clamp(purple + pressure + flow + finished, 0.0, 1.0);
        vec3 color = mix(uBaseColor, glowColor * 1.7, glow);
        gl_FragColor = vec4(color, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `,
  });
}

function createStudioMatcapTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const context = canvas.getContext('2d');
  if (!context) return new THREE.Texture();

  const base = context.createRadialGradient(92, 62, 8, 122, 124, 176);
  base.addColorStop(0, '#ffffff');
  base.addColorStop(0.22, '#e7eaeb');
  base.addColorStop(0.52, '#c2c2bf');
  base.addColorStop(0.78, '#9a9995');
  base.addColorStop(1, '#74726e');
  context.fillStyle = base;
  context.fillRect(0, 0, 256, 256);

  const rim = context.createRadialGradient(205, 42, 4, 180, 74, 118);
  rim.addColorStop(0, 'rgba(255,255,255,0.86)');
  rim.addColorStop(0.34, 'rgba(255,255,255,0.24)');
  rim.addColorStop(1, 'rgba(255,255,255,0)');
  context.fillStyle = rim;
  context.fillRect(0, 0, 256, 256);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

function fallbackColorForMesh(mesh: THREE.Mesh, material: THREE.Material) {
  const pathNames: string[] = [];
  let current: THREE.Object3D | null = mesh;
  while (current) {
    if (current.name) pathNames.push(current.name);
    current = current.parent;
  }

  const meshPath = pathNames.join(' ').toLowerCase().replaceAll('_', ' ');
  const color = material instanceof THREE.MeshStandardMaterial || material instanceof THREE.MeshPhysicalMaterial
    ? material.color.clone()
    : new THREE.Color('#d8d2c8');
  const materialName = material.name.toLowerCase();
  const hexColor = color.getHexString();
  const isPlaceholder = materialName === 'mat_0' || materialName === 'mat_14' || hexColor === '00ff00' || hexColor === 'ff00ff';
  const isDark = color.r < 0.18 && color.g < 0.18 && color.b < 0.18;
  const isLight = color.r > 0.72 && color.g > 0.72 && color.b > 0.68;
  const isMainCover = meshPath.includes('73527 de1 main cover') || meshPath.includes('13059 assy de1 main cover');
  const isFrontFace = meshPath.includes('73576 front face plate');
  const isFrontFaceDetail = isFrontFace && (isDark || mesh.name.endsWith('_2'));
  const isGroupHeadCover = meshPath.includes('73556 de1 group head external cover');
  const isDripTrayCover = meshPath.includes('73529 de1 drip tray cover');
  const isDripTrayBase = meshPath.includes('73743 de1 drip tray');
  const isLegBase = meshPath.includes('73526 de1 leg base');
  const isRubberFoot = meshPath.includes('73773 rubber feet');
  const isFootInsert = meshPath.includes('73631 rubber feet insert');
  const isSteamWand = meshPath.includes('steam wand');
  const isPortafilter = meshPath.includes('13042 bottomless portafilter');
  const isTablet = meshPath.includes('tablet') || meshPath.includes('android');
  const isTabletScreen = isTablet && materialName === 'mat_17';
  const isRubber = /rubber|gasket|grommet|sleeve|feet|foot|handle/.test(meshPath);
  const isMetal =
    /steam wand|portafilter|drip tray cover|screw|rivet|nut|washer|bolt|stud|fitting|barb|shower|bayonet|tube|spring/.test(
      meshPath,
    );

  if (isTabletScreen) return new THREE.Color('#050505');
  if (isTablet) return new THREE.Color('#62615f');
  if (isMainCover) return new THREE.Color('#63615e');
  if (isFrontFaceDetail) return new THREE.Color('#111315');
  if (isFrontFace) return new THREE.Color('#b7bdc0');
  if (isGroupHeadCover) return new THREE.Color('#e8eae7');
  if (isDripTrayCover) return new THREE.Color('#c4c9cb');
  if (isDripTrayBase) return new THREE.Color('#444b4f');
  if (isLegBase) return new THREE.Color('#65635f');
  if (isRubberFoot) return new THREE.Color('#3d4346');
  if (isFootInsert) return new THREE.Color('#aeb5b8');
  if (isSteamWand && !isRubber) return new THREE.Color('#bcc2c5');
  if (isPortafilter && !isDark) return new THREE.Color('#b8bec1');
  if (isRubber || isDark) return new THREE.Color('#131516');
  if (isMetal) return new THREE.Color(isLight ? '#c0c5c7' : '#a9afb1');
  if (isPlaceholder || isLight) return new THREE.Color('#eceeeb');
  return color.lerp(new THREE.Color('#cfd3d3'), 0.3);
}

function applyFallbackMatcap(mesh: THREE.Mesh, matcap: THREE.Texture) {
  const materials = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
  const fallbackMaterials = materials.map((sourceMaterial) => {
    const material = new THREE.MeshMatcapMaterial({
      color: fallbackColorForMesh(mesh, sourceMaterial),
      matcap,
      side: THREE.FrontSide,
    });
    material.name = sourceMaterial.name;
    return material;
  });

  mesh.material = Array.isArray(mesh.material) ? fallbackMaterials : fallbackMaterials[0];
}

function prepareImportedMesh(mesh: THREE.Mesh) {
  const materials = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
  const pathNames: string[] = [];
  let current: THREE.Object3D | null = mesh;
  while (current) {
    if (current.name) pathNames.push(current.name);
    current = current.parent;
  }
  const meshPath = pathNames.join(' ').toLowerCase().replaceAll('_', ' ');
  const isTablet = meshPath.includes('60017 tablet k811');
  const preparedMaterials = materials.map((sourceMaterial) => {
    const material = isTablet ? sourceMaterial.clone() : sourceMaterial;
    if (material instanceof THREE.MeshStandardMaterial || material instanceof THREE.MeshPhysicalMaterial) {
      if (isTablet && material.name === 'mat_17') {
        material.color.set('#050607');
        material.emissive.set('#000000');
        material.emissiveIntensity = 0;
        material.metalness = 0;
        material.roughness = 0.32;
      }
      material.flatShading = false;
      material.envMapIntensity = 0.8;
      material.needsUpdate = true;
    }
    return material;
  });
  mesh.material = Array.isArray(mesh.material) ? preparedMaterials : preparedMaterials[0];
}

export function MachineExplorer3D({ onClose, isClosing = false, mode = 'overlay' }: MachineExplorer3DProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const loaderAreaRef = useRef<HTMLDivElement | null>(null);
  const scrollRef = useRef<HTMLDivElement | null>(null);
  const introPanelRef = useRef<HTMLDivElement | null>(null);
  const compassRef = useRef<HTMLDivElement | null>(null);
  const featureOverlayRef = useRef<HTMLDivElement | null>(null);
  const featureLeftColumnRef = useRef<HTMLDivElement | null>(null);
  const featureRightColumnRef = useRef<HTMLDivElement | null>(null);
  const featureManyMoreRef = useRef<HTMLDivElement | null>(null);
  const featureProgressRef = useRef(0);
  const featureScrollFrameRef = useRef<number | null>(null);
  const featureScrollTargetRef = useRef<number | null>(null);
  const featureScrollDirectionRef = useRef(0);
  const chapterScrollFrameRef = useRef<number | null>(null);
  const lastCompassWheelAtRef = useRef(0);
  const compassStopsRef = useRef<number[]>([]);
  const compassPositionRef = useRef(0);
  const displayedCompassIndexRef = useRef(0);
  const lastCompassMeasureRef = useRef(0);
  const scrollProgressRef = useRef(0);
  const animationDurationRef = useRef(0);
  const animationLastFrameRef = useRef(390);
  const smoothedAnimationTimeRef = useRef(0);
  const smoothedIntroProgressRef = useRef(0);
  const tooltipHoldsRef = useRef<TooltipHold[]>([]);
  const activeTooltipAnchorsRef = useRef<Set<string>>(new Set());
  const activeTooltipKeyRef = useRef('');
  const sceneRootRef = useRef<THREE.Object3D | null>(null);
  const cameraRef = useRef<THREE.Camera | null>(null);
  const cameraDriverRef = useRef<THREE.Object3D | null>(null);
  const lookTargetRef = useRef<THREE.Object3D | null>(null);
  const rendererRef = useRef<THREE.WebGLRenderer | null>(null);
  const raycasterRef = useRef(new THREE.Raycaster());
  const clickableMeshesRef = useRef<THREE.Object3D[]>([]);
  const clickableRootsRef = useRef<Array<{ id: InteractionId; object: THREE.Object3D }>>([]);
  const ledObjectRef = useRef<THREE.Object3D | null>(null);
  const ledOriginalMaterialRef = useRef<THREE.Material | THREE.Material[] | null>(null);
  const ledSweepMaterialRef = useRef<THREE.ShaderMaterial | null>(null);
  const ledLightRef = useRef<THREE.PointLight | null>(null);
  const steamEmitterRef = useRef<THREE.Object3D | null>(null);
  const steamGroupRef = useRef<THREE.Group | null>(null);
  const steamParticlesRef = useRef<Array<{ sprite: THREE.Sprite; velocity: THREE.Vector3; life: number; seed: number }>>([]);
  const steamEnvelopeRef = useRef(0);
  const [loadState, setLoadState] = useState<LoadState>('loading');
  const [loaderPhase, setLoaderPhase] = useState<'visible' | 'exiting' | 'hidden'>('visible');
  const loaderStartedAtRef = useRef(Date.now());
  const [tooltips, setTooltips] = useState<ProjectedTooltip[]>([]);
  const [steamOn, setSteamOn] = useState(false);

  const showTooltips = true;

  const ledOnRef = useRef(true);
  const steamOnRef = useRef(steamOn);
  const steamCueActiveRef = useRef(false);
  const activeChapterRef = useRef('machine');
  const [activeChapterId, setActiveChapterId] = useState('machine');
  const [compassPosition, setCompassPosition] = useState(0);
  const [compassLayout, setCompassLayout] = useState({ radius: 2, step: 48, height: 260 });

  useEffect(() => {
    steamOnRef.current = steamOn;
  }, [steamOn]);

  useEffect(() => {
    if (loadState !== 'ready') return;

    const minimumVisibleTime = 250;
    const dissolveTime = 450;
    const exitDelay = Math.max(minimumVisibleTime - (Date.now() - loaderStartedAtRef.current), 0);
    const exitTimer = window.setTimeout(() => setLoaderPhase('exiting'), exitDelay);
    const hideTimer = window.setTimeout(() => setLoaderPhase('hidden'), exitDelay + dissolveTime);

    return () => {
      window.clearTimeout(exitTimer);
      window.clearTimeout(hideTimer);
    };
  }, [loadState]);

  useEffect(() => {
    const updateCompassLayout = () => {
      const isPhone = window.innerWidth < 640;
      const step = isPhone ? clamp(window.innerHeight * 0.052, 40, 46) : clamp(window.innerHeight * 0.055, 44, 64);
      const responsiveRadius = isPhone
        ? 2
        : window.innerHeight >= 1100
        ? 5
        : window.innerHeight >= 900
          ? 4
          : window.innerHeight >= 760
            ? 3
            : 2;
      const maxCenteredRadius = Math.max(0, Math.floor((compassDestinations.length - 1) / 2));
      const radius = Math.min(responsiveRadius, maxCenteredRadius);
      setCompassLayout({
        radius,
        step,
        height: (radius * 2 + 1) * step + 20,
      });
    };

    updateCompassLayout();
    window.addEventListener('resize', updateCompassLayout, { passive: true });
    return () => window.removeEventListener('resize', updateCompassLayout);
  }, []);

  const glideToScrollPosition = (targetY: number) => {
    if (chapterScrollFrameRef.current !== null) {
      window.cancelAnimationFrame(chapterScrollFrameRef.current);
    }

    const startY = window.scrollY;
    const distance = targetY - startY;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      window.scrollTo(0, targetY);
      return;
    }

    const duration = clamp(1000 + Math.abs(distance) * 0.16, 1000, 4800);
    const startedAt = performance.now();
    const controlledEase = (progress: number) => {
      const smoothStep = progress * progress * (3 - 2 * progress);
      return progress * 0.4 + smoothStep * 0.6;
    };

    const step = (now: number) => {
      const progress = clamp((now - startedAt) / duration, 0, 1);
      window.scrollTo(0, startY + distance * controlledEase(progress));
      if (progress < 1) {
        chapterScrollFrameRef.current = window.requestAnimationFrame(step);
      } else {
        chapterScrollFrameRef.current = null;
      }
    };

    chapterScrollFrameRef.current = window.requestAnimationFrame(step);
  };

  const getDestinationScrollY = (destination: CompassDestination) => {
    const maxScroll = Math.max(document.documentElement.scrollHeight - window.innerHeight, 0);

    if (destination.kind === 'tour') {
      const hero = scrollRef.current;
      if (!hero) return window.scrollY;
      const timelineProgress = mapFrameToTimelineProgress(destination.frame, animationLastFrameRef.current);
      const rawProgress = destination.frame === 0
        ? 0
        : INTRO_SCROLL_FRACTION + timelineProgress * (ANIMATION_SCROLL_END - INTRO_SCROLL_FRACTION);
      return clamp(
        hero.offsetTop + rawProgress * Math.max(hero.offsetHeight - window.innerHeight, 1),
        0,
        maxScroll,
      );
    }

    const hero = scrollRef.current;
    if (!hero) return window.scrollY;
    const rawProgress = ANIMATION_SCROLL_END + destination.progress * (1 - ANIMATION_SCROLL_END);
    return clamp(
      hero.offsetTop + rawProgress * Math.max(hero.offsetHeight - window.innerHeight, 1),
      0,
      maxScroll,
    );
  };

  const measureCompassStops = () => {
    compassStopsRef.current = compassDestinations.map(getDestinationScrollY);
  };

  const getCompassPositionAtScroll = (scrollY: number) => {
    const stops = compassStopsRef.current;
    if (stops.length !== compassDestinations.length) return 0;
    if (scrollY <= stops[0]) return 0;

    for (let index = 0; index < stops.length - 1; index += 1) {
      const start = stops[index];
      const end = stops[index + 1];
      if (scrollY <= end) {
        return index + clamp((scrollY - start) / Math.max(end - start, 1), 0, 1);
      }
    }

    return stops.length - 1;
  };

  const syncCompassToScroll = (scrollY: number) => {
    const nextCompassPosition = getCompassPositionAtScroll(scrollY);
    if (Math.abs(nextCompassPosition - compassPositionRef.current) > 0.006) {
      compassPositionRef.current = nextCompassPosition;
      setCompassPosition(nextCompassPosition);
    }

    let displayedIndex = displayedCompassIndexRef.current;
    while (nextCompassPosition - displayedIndex >= 0.64) displayedIndex += 1;
    while (displayedIndex - nextCompassPosition >= 0.64) displayedIndex -= 1;
    displayedIndex = clamp(displayedIndex, 0, compassDestinations.length - 1);
    const displayedDestination = compassDestinations[displayedIndex];
    if (displayedDestination && displayedDestination.id !== activeChapterRef.current) {
      displayedCompassIndexRef.current = displayedIndex;
      activeChapterRef.current = displayedDestination.id;
      setActiveChapterId(displayedDestination.id);
    }
  };

  const syncFeatureShowcase = (rawProgress: number) => {
    const featureProgress = clamp(
      (rawProgress - ANIMATION_SCROLL_END) / (1 - ANIMATION_SCROLL_END),
      0,
      1,
    );
    featureProgressRef.current = featureProgress;

    const reveal = THREE.MathUtils.smoothstep(featureProgress, 0, 0.055);
    if (featureOverlayRef.current) {
      featureOverlayRef.current.style.opacity = String(reveal);
      featureOverlayRef.current.style.visibility = featureProgress > 0.001 ? 'visible' : 'hidden';
    }

    const startY = window.innerHeight * 0.58;
    const leftColumn = featureLeftColumnRef.current;
    const rightColumn = featureRightColumnRef.current;
    const sharedTravel = Math.max(leftColumn?.scrollHeight ?? 0, rightColumn?.scrollHeight ?? 0)
      + window.innerHeight * 0.28;
    const columnY = startY - featureProgress * sharedTravel;
    if (leftColumn) leftColumn.style.transform = `translate3d(0, ${columnY}px, 0)`;
    if (rightColumn) rightColumn.style.transform = `translate3d(0, ${columnY}px, 0)`;

    if (featureManyMoreRef.current) {
      const manyMoreReveal = THREE.MathUtils.smoothstep(featureProgress, 0, 0.028);
      featureManyMoreRef.current.style.opacity = String(manyMoreReveal);
      featureManyMoreRef.current.style.visibility = manyMoreReveal > 0.01 ? 'visible' : 'hidden';
      featureManyMoreRef.current.style.transform = `translate3d(-50%, ${(1 - manyMoreReveal) * -14}px, 0) scale(${0.96 + manyMoreReveal * 0.04})`;
    }
  };

  const handleTourChapterClick = (chapter: TourChapter) => {
    const hero = scrollRef.current;
    if (!hero) return;
    glideToScrollPosition(getDestinationScrollY({
      id: chapter.id,
      label: chapter.label,
      frame: chapter.frame,
      kind: 'tour',
    }));
  };

  const handleCompassDestination = (destination: CompassDestination) => {
    if (destination.kind === 'tour') {
      handleTourChapterClick({
        id: destination.id,
        label: destination.label,
        detail: '',
        frame: destination.frame,
      });
    } else {
      glideToScrollPosition(getDestinationScrollY(destination));
    }
  };

  const handleCompassWheel = (event: ReactWheelEvent<HTMLDivElement>) => {
    event.preventDefault();
    event.stopPropagation();
    const now = Date.now();
    if (now - lastCompassWheelAtRef.current < 420 || Math.abs(event.deltaY) < 4) return;
    lastCompassWheelAtRef.current = now;
    const currentIndex = displayedCompassIndexRef.current;
    const nextIndex = clamp(
      currentIndex + (event.deltaY > 0 ? 1 : -1),
      0,
      compassDestinations.length - 1,
    );
    if (nextIndex === currentIndex) return;
    handleCompassDestination(compassDestinations[nextIndex]);
  };

  useEffect(() => {
    const scrollElement = scrollRef.current;
    if (!scrollElement) return;

    let frame = 0;
    const updateProgress = () => {
      if (frame) return;
      frame = window.requestAnimationFrame(() => {
        frame = 0;
        const progress = mode === 'hero'
          ? clamp(-scrollElement.getBoundingClientRect().top / Math.max(scrollElement.offsetHeight - window.innerHeight, 1), 0, 1)
          : clamp(scrollElement.scrollTop / Math.max(scrollElement.scrollHeight - scrollElement.clientHeight, 1), 0, 1);
        scrollProgressRef.current = progress;
        if (mode === 'hero') {
          if (compassStopsRef.current.length === 0) measureCompassStops();
          syncCompassToScroll(window.scrollY);
          syncFeatureShowcase(progress);
        }
      });
    };

    updateProgress();
    const scrollTarget: Window | HTMLDivElement = mode === 'hero' ? window : scrollElement;
    scrollTarget.addEventListener('scroll', updateProgress, { passive: true });
    window.addEventListener('resize', updateProgress, { passive: true });

    return () => {
      window.cancelAnimationFrame(frame);
      scrollTarget.removeEventListener('scroll', updateProgress);
      window.removeEventListener('resize', updateProgress);
    };
  }, [mode]);

  useEffect(() => {
    if (mode !== 'hero') return;

    let lastScrollTick = performance.now();
    const animateFeatureScroll = (now: number) => {
      const target = featureScrollTargetRef.current;
      if (target === null) {
        featureScrollFrameRef.current = null;
        return;
      }

      const current = window.scrollY;
      const deltaSeconds = Math.min((now - lastScrollTick) / 1000, 0.05);
      lastScrollTick = now;
      const easedAmount = 1 - Math.exp(-7.5 * deltaSeconds);
      const next = current + (target - current) * easedAmount;
      if (Math.abs(target - current) < 0.5) {
        window.scrollTo(0, target);
        featureScrollFrameRef.current = null;
        return;
      }

      window.scrollTo(0, next);
      featureScrollFrameRef.current = window.requestAnimationFrame(animateFeatureScroll);
    };

    const handleFeatureWheel = (event: WheelEvent) => {
      const hero = scrollRef.current;
      if (!hero || Math.abs(event.deltaY) < 1) return;
      const heroScrollDistance = Math.max(hero.offsetHeight - window.innerHeight, 1);
      const featureStartY = hero.offsetTop + heroScrollDistance * ANIMATION_SCROLL_END;
      const featureEndY = hero.offsetTop + heroScrollDistance;
      const handoffEndY = featureEndY + clamp(window.innerHeight * 0.3, 160, 260);

      const stopFeatureScroll = () => {
        if (featureScrollFrameRef.current !== null) {
          window.cancelAnimationFrame(featureScrollFrameRef.current);
          featureScrollFrameRef.current = null;
        }
        featureScrollTargetRef.current = null;
        featureScrollDirectionRef.current = 0;
      };

      if (window.scrollY < featureStartY - 2) {
        if (event.deltaY < 0) stopFeatureScroll();
        if (event.deltaY < 0 && chapterScrollFrameRef.current !== null) {
          window.cancelAnimationFrame(chapterScrollFrameRef.current);
          chapterScrollFrameRef.current = null;
        }
        return;
      }
      if (window.scrollY >= handoffEndY - 12 || (window.scrollY >= featureEndY && event.deltaY < 0)) {
        stopFeatureScroll();
        return;
      }

      event.preventDefault();
      if (chapterScrollFrameRef.current !== null) {
        window.cancelAnimationFrame(chapterScrollFrameRef.current);
        chapterScrollFrameRef.current = null;
      }

      const direction = Math.sign(event.deltaY);
      if (direction !== featureScrollDirectionRef.current) {
        featureScrollDirectionRef.current = direction;
        featureScrollTargetRef.current = window.scrollY;
      }
      const distanceToFeatureEnd = Math.max(featureEndY - window.scrollY, 0);
      const handoffBlend = clamp(distanceToFeatureEnd / Math.max(window.innerHeight, 1), 0, 1);
      const multiplier = event.deltaY > 0 ? THREE.MathUtils.lerp(1, 2.1, handoffBlend) : 3;
      const currentTarget = featureScrollTargetRef.current ?? window.scrollY;
      featureScrollTargetRef.current = clamp(
        currentTarget + event.deltaY * multiplier,
        hero.offsetTop,
        handoffEndY,
      );

      if (featureScrollFrameRef.current === null) {
        lastScrollTick = performance.now();
        featureScrollFrameRef.current = window.requestAnimationFrame(animateFeatureScroll);
      }
    };

    window.addEventListener('wheel', handleFeatureWheel, { passive: false });
    return () => {
      window.removeEventListener('wheel', handleFeatureWheel);
      if (featureScrollFrameRef.current !== null) {
        window.cancelAnimationFrame(featureScrollFrameRef.current);
        featureScrollFrameRef.current = null;
      }
    };
  }, [mode]);

  useEffect(() => {
    const mount = mountRef.current;
    if (!mount) return;

    const scene = new THREE.Scene();
    const backgroundTexture = createStudioGradient();
    scene.background = backgroundTexture ?? new THREE.Color(0xf7f7f4);
    scene.fog = new THREE.Fog(0xeef0ec, 14, 32);

    const fallbackCamera = new THREE.PerspectiveCamera(38, mount.clientWidth / mount.clientHeight, 0.05, 1000);
    fallbackCamera.position.set(5.5, 3, 6.5);
    fallbackCamera.lookAt(0, 1, 0);
    const showcaseCamera = new THREE.PerspectiveCamera(38, mount.clientWidth / mount.clientHeight, 0.05, 1000);
    let animationCamera: THREE.Camera = fallbackCamera;
    cameraRef.current = fallbackCamera;

    let renderQuality = getRenderQualityProfile(mount.clientWidth, mount.clientHeight);
    const renderer = new THREE.WebGLRenderer({
      antialias: renderQuality.antialias,
      alpha: false,
      powerPreference: renderQuality.powerPreference,
    });
    renderer.setPixelRatio(renderQuality.pixelRatio);
    renderer.setSize(mount.clientWidth, mount.clientHeight);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.NeutralToneMapping;
    renderer.toneMappingExposure = 1.08;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    mount.appendChild(renderer.domElement);
    mount.style.opacity = '0';
    mount.style.transition = 'opacity 220ms ease-out';
    rendererRef.current = renderer;

    const fallbackLighting = new THREE.Group();
    fallbackLighting.name = 'Fallback studio lighting';

    const ambient = new THREE.HemisphereLight(0xffffff, 0xc8c8c2, 1.1);
    fallbackLighting.add(ambient);

    const key = new THREE.DirectionalLight(0xffffff, 1.75);
    key.position.set(4.5, 5.2, 5.8);
    key.castShadow = true;
    key.shadow.mapSize.set(renderQuality.tier === 'ultra' ? 4096 : 2048, renderQuality.tier === 'ultra' ? 4096 : 2048);
    fallbackLighting.add(key);

    const fill = new THREE.DirectionalLight(0xe7ebec, 0.48);
    fill.position.set(-4, 2.2, 3);
    fallbackLighting.add(fill);

    const rim = new THREE.DirectionalLight(0xe7e3dc, 0.72);
    rim.position.set(-4, 4, -5);
    fallbackLighting.add(rim);

    const loader = new GLTFLoader();
    const mouse = new THREE.Vector2();
    let frame = 0;
    let mixer: THREE.AnimationMixer | null = null;
    let lastOverlayUpdate = 0;
    let lastFrameTime = performance.now();
    let disposed = false;
    let hasExportedCamera = false;
    let modelCenter = new THREE.Vector3();
    let modelSize = 1;
    let frameSampleCount = 0;
    let frameSampleTotal = 0;
    let lastQualityAdjust = performance.now();
    let pmremGenerator: THREE.PMREMGenerator | null = null;
    let roomEnvironment: RoomEnvironment | null = null;
    let environmentRenderTarget: THREE.WebGLRenderTarget | null = null;
    let studioMatcapTexture: THREE.Texture | null = null;
    const currentCameraPosition = new THREE.Vector3();
    const currentLookTarget = new THREE.Vector3();
    const fallbackCameraOffset = new THREE.Vector3();
    const featureEntryPosition = new THREE.Vector3();
    const featureEntryQuaternion = new THREE.Quaternion();
    const animationWorldPosition = new THREE.Vector3();
    const animationWorldQuaternion = new THREE.Quaternion();
    const featureTargetCenter = new THREE.Vector3();
    const featureTarget = new THREE.Vector3();
    const featureOrbitOffset = new THREE.Vector3();
    const featureDesiredPosition = new THREE.Vector3();
    const featureDesiredQuaternion = new THREE.Quaternion();
    const featureLookHelper = new THREE.PerspectiveCamera();
    let featureCameraInitialized = false;
    let featureCameraBlend = 0;
    let featureModeActive = false;
    let featureEntryFov = 42;
    let featureOrbitStartedAt = 0;
    let hasFallbackCameraOffset = false;

    const setRendererPixelRatio = (pixelRatio: number) => {
      renderQuality = {
        ...renderQuality,
        pixelRatio: clamp(pixelRatio, 1, renderQuality.maxPixelRatio),
      };
      renderer.setPixelRatio(renderQuality.pixelRatio);
      renderer.setSize(mount.clientWidth, mount.clientHeight);
    };

    const updateAdaptiveRenderQuality = (delta: number, now: number) => {
      frameSampleCount += 1;
      frameSampleTotal += delta * 1000;

      if (frameSampleCount < 90 || now - lastQualityAdjust < 2400) return;

      const averageFrameMs = frameSampleTotal / frameSampleCount;
      frameSampleCount = 0;
      frameSampleTotal = 0;
      lastQualityAdjust = now;

      if (averageFrameMs > renderQuality.targetFrameMs * 1.35 && renderQuality.pixelRatio > 1) {
        setRendererPixelRatio(renderQuality.pixelRatio - 0.25);
      } else if (
        averageFrameMs < renderQuality.targetFrameMs * 0.72 &&
        renderQuality.pixelRatio < renderQuality.maxPixelRatio
      ) {
        setRendererPixelRatio(renderQuality.pixelRatio + 0.25);
      }
    };

    const fitFallbackCamera = (root: THREE.Object3D) => {
      const camera = cameraRef.current;
      if (!(camera instanceof THREE.PerspectiveCamera)) return;

      const box = new THREE.Box3().setFromObject(root);
      const size = new THREE.Vector3();
      const center = new THREE.Vector3();
      box.getSize(size);
      box.getCenter(center);

      const maxDimension = Math.max(size.x, size.y, size.z) || 1;
      modelCenter = center.clone();
      modelSize = maxDimension;
      camera.near = maxDimension / 1000;
      camera.far = maxDimension * 20;
      camera.position.set(
        center.x + maxDimension * 0.88,
        center.y + maxDimension * 0.42,
        center.z + maxDimension * 1.05,
      );

      const lookTarget = getObjectByBlenderName(root, 'Look Target');
      const target = lookTarget ? objectWorldPosition(lookTarget) : center;
      camera.lookAt(target);
      currentCameraPosition.copy(camera.position);
      currentLookTarget.copy(target);
      fallbackCameraOffset.copy(camera.position).sub(target);
      hasFallbackCameraOffset = true;
      camera.updateProjectionMatrix();
    };

    const updateCameraFromBlenderAnimation = () => {
      const camera = cameraRef.current;
      const driver = cameraDriverRef.current;
      const targetObject = lookTargetRef.current;
      if (!(camera instanceof THREE.PerspectiveCamera) || hasExportedCamera || !targetObject) return;

      const wantedTarget = objectWorldPosition(targetObject);
      const wantedPosition = new THREE.Vector3();

      if (driver) {
        objectWorldPosition(driver, wantedPosition);
        if (wantedPosition.distanceToSquared(wantedTarget) < 0.0001 && hasFallbackCameraOffset) {
          wantedPosition.copy(wantedTarget).add(fallbackCameraOffset);
        }
      } else if (hasFallbackCameraOffset) {
        wantedPosition.copy(wantedTarget).add(fallbackCameraOffset);
      } else {
        return;
      }

      currentCameraPosition.copy(wantedPosition);
      currentLookTarget.copy(wantedTarget);
      camera.position.copy(currentCameraPosition);
      camera.lookAt(currentLookTarget);
      camera.updateProjectionMatrix();
    };

    const collectClickableMeshes = (root: THREE.Object3D) => {
      const roots: Array<{ id: InteractionId; object: THREE.Object3D }> = [];
      const meshes: THREE.Object3D[] = [];

      (Object.entries(interactionObjects) as Array<[InteractionId, string[]]>).forEach(([id, names]) => {
        if (id === 'groupHead' || id === 'steamwand') return;
        names.forEach((name) => {
          const object = getObjectByBlenderName(root, name);
          if (!object || roots.some((entry) => entry.object === object)) return;

          roots.push({ id, object });
          object.traverse((child) => {
            if (child instanceof THREE.Mesh) {
              child.userData.interactionId = id;
              meshes.push(child);
            }
          });
        });
      });

      clickableRootsRef.current = roots;
      clickableMeshesRef.current = meshes;
    };

    const makeSteam = (emitter: THREE.Object3D) => {
      const texture = createSteamTexture();
      const group = new THREE.Group();
      scene.add(group);
      steamGroupRef.current = group;
      steamParticlesRef.current = Array.from({ length: 58 }, (_, index) => {
        const material = new THREE.SpriteMaterial({
          map: texture,
          transparent: true,
          opacity: 0,
          depthWrite: false,
          color: 0xffffff,
        });
        const sprite = new THREE.Sprite(material);
        const life = Math.random();
        sprite.position.set((Math.random() - 0.5) * 0.045, -life * 0.55, (Math.random() - 0.5) * 0.045);
        sprite.scale.setScalar(0.05 + Math.random() * 0.055);
        group.add(sprite);
        return {
          sprite,
          velocity: new THREE.Vector3((Math.random() - 0.5) * 0.05, -0.52 - Math.random() * 0.34, (Math.random() - 0.5) * 0.05),
          life,
          seed: index * 0.37,
        };
      });

      objectWorldPosition(emitter, group.position);
    };

    const updateSteam = (delta: number) => {
      const group = steamGroupRef.current;
      const emitter = steamEmitterRef.current;
      if (!group || !emitter) return;

      objectWorldPosition(emitter, group.position);
      const envelopeDirection = steamOnRef.current ? 1 / 0.65 : -1 / 0.82;
      steamEnvelopeRef.current = clamp(steamEnvelopeRef.current + delta * envelopeDirection, 0, 1);
      const steamStrength = THREE.MathUtils.smoothstep(steamEnvelopeRef.current, 0, 1);
      group.visible = steamStrength > 0.002;

      steamParticlesRef.current.forEach((particle) => {
        const material = particle.sprite.material as THREE.SpriteMaterial;
        if (steamStrength <= 0.002) {
          material.opacity = 0;
          return;
        }

        particle.life += delta * (0.58 + (particle.seed % 1) * 0.12) * (0.4 + steamStrength * 0.6);
        if (particle.life > 1) {
          particle.life = 0;
          particle.sprite.position.set((Math.random() - 0.5) * 0.045, 0, (Math.random() - 0.5) * 0.045);
          particle.velocity.set((Math.random() - 0.5) * 0.05, -0.52 - Math.random() * 0.34, (Math.random() - 0.5) * 0.05);
          particle.sprite.scale.setScalar(0.05 + Math.random() * 0.055);
        }

        particle.sprite.position.addScaledVector(particle.velocity, delta);
        particle.sprite.position.x += Math.sin(performance.now() * 0.0025 + particle.seed) * delta * 0.022;
        particle.sprite.scale.multiplyScalar(1 + delta * 0.18);
        material.opacity = Math.sin(particle.life * Math.PI) * 0.58 * steamStrength;
      });
    };

    const metricLightColor = new THREE.Color('#41bfa8');
    const finishedLightColor = new THREE.Color('#ef4444');
    const updateLed = (progress: number, profileProgress: number, finishProgress: number) => {
      const ledObject = ledObjectRef.current;
      const sweepMaterial = ledSweepMaterialRef.current;
      if (!ledObject || !sweepMaterial) return;

      if (ledOnRef.current) {
        sweepMaterial.uniforms.uProgress.value = progress;
        sweepMaterial.uniforms.uProfileProgress.value = profileProgress;
        sweepMaterial.uniforms.uFinishProgress.value = finishProgress;
        if (ledLightRef.current) {
          objectWorldPosition(ledObject, ledLightRef.current.position);
          if (progress < 0.22) {
            ledLightRef.current.color.set('#a855f7');
          } else {
            const finishColorMix = THREE.MathUtils.smoothstep(finishProgress, 0.45, 1);
            ledLightRef.current.color.copy(metricLightColor).lerp(finishedLightColor, finishColorMix);
          }
          ledLightRef.current.intensity = 0.45;
        }
      }
    };

    const updateProjectedUi = () => {
      const root = sceneRootRef.current;
      const camera = cameraRef.current;
      if (!root || !camera || !mount.clientWidth || !mount.clientHeight) return;

      const width = mount.clientWidth;
      const height = mount.clientHeight;

      if (showTooltips) {
        const activeAnchors = activeTooltipAnchorsRef.current;
        const nextTooltips = tooltipConfigs
          .filter((config) => activeAnchors.has(config.anchorName))
          .map((config) => {
            const object = getObjectByBlenderName(root, config.anchorName);
            if (!object) return null;

            const point = projectToScreen(object, camera, width, height);
            const boxWidth = width < 640 ? Math.min(280, width - 32) : 320;
            const boxX = clamp(point.x + config.offset.x, width < 640 ? 16 : 20, width - boxWidth - (width < 640 ? 16 : 20));
            const boxY = clamp(point.y + config.offset.y, width < 640 ? 82 : 88, height - (width < 640 ? 230 : 190));

            return {
              ...config,
              anchorX: point.x,
              anchorY: point.y,
              boxX,
              boxY,
              boxWidth,
              visible: point.visible,
            };
          })
          .filter((tooltip): tooltip is ProjectedTooltip => Boolean(tooltip));

        setTooltips(nextTooltips);
      } else {
        setTooltips([]);
      }
    };

    const findClickedInteraction = (target: THREE.Object3D) => {
      let current: THREE.Object3D | null = target;
      while (current) {
        const directId = current.userData.interactionId as InteractionId | undefined;
        if (directId) return directId;

        const root = clickableRootsRef.current.find((entry) => entry.object === current);
        if (root) return root.id;
        current = current.parent;
      }
      return null;
    };

    const triggerInteraction = (id: InteractionId) => {
      if (id === 'groupHead' || id === 'steamwand') return;
    };

    const handlePointerMove = (event: PointerEvent) => {
      const camera = cameraRef.current;
      if (!camera) return;

      const rect = renderer.domElement.getBoundingClientRect();
      mouse.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
      mouse.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;

      raycasterRef.current.setFromCamera(mouse, camera);
      const hit = raycasterRef.current.intersectObjects(clickableMeshesRef.current, true)[0];
      renderer.domElement.style.cursor = hit && findClickedInteraction(hit.object) ? 'pointer' : 'default';
    };

    const handlePointerDown = (event: PointerEvent) => {
      const camera = cameraRef.current;
      if (!camera) return;

      const rect = renderer.domElement.getBoundingClientRect();
      mouse.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
      mouse.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;

      raycasterRef.current.setFromCamera(mouse, camera);
      const hit = raycasterRef.current.intersectObjects(clickableMeshesRef.current, true)[0];
      if (!hit) return;

      const interaction = findClickedInteraction(hit.object);
      if (interaction) triggerInteraction(interaction);
    };

    const handleResize = () => {
      if (!mount.clientWidth || !mount.clientHeight) return;

      [animationCamera, showcaseCamera].forEach((camera) => {
        if (camera instanceof THREE.PerspectiveCamera) {
          camera.aspect = mount.clientWidth / mount.clientHeight;
          camera.updateProjectionMatrix();
        }
      });

      const nextQuality = getRenderQualityProfile(mount.clientWidth, mount.clientHeight);
      renderQuality = {
        ...nextQuality,
        pixelRatio: Math.min(renderQuality.pixelRatio, nextQuality.maxPixelRatio),
      };
      renderer.setPixelRatio(renderQuality.pixelRatio);
      renderer.setSize(mount.clientWidth, mount.clientHeight);
      updateProjectedUi();
    };

    renderer.domElement.addEventListener('pointermove', handlePointerMove);
    renderer.domElement.addEventListener('pointerdown', handlePointerDown);

    loader.load(
      MODEL_URL,
      (gltf) => {
        if (disposed) return;

        const root = gltf.scene;
        sceneRootRef.current = root;
        scene.add(root);

        const modelBounds = new THREE.Box3().setFromObject(root);
        const modelDimensions = new THREE.Vector3();
        modelBounds.getCenter(modelCenter);
        modelBounds.getSize(modelDimensions);
        modelSize = Math.max(modelDimensions.x, modelDimensions.y, modelDimensions.z) || 1;
        featureTargetCenter.copy(modelCenter);

        const blenderCameraObject = getObjectByBlenderName(root, 'Camera');
        const exportedCamera = (blenderCameraObject?.isCamera ? blenderCameraObject : gltf.cameras[0]) as THREE.Camera | undefined;
        const cameraDriver = blenderCameraObject && !blenderCameraObject.isCamera ? blenderCameraObject : undefined;
        const lookTarget = getObjectByBlenderName(root, 'Look Target');
        cameraDriverRef.current = cameraDriver ?? null;
        lookTargetRef.current = lookTarget ?? null;

        if (exportedCamera?.isCamera) {
          animationCamera = exportedCamera;
          cameraRef.current = exportedCamera;
          hasExportedCamera = true;
          if (exportedCamera instanceof THREE.PerspectiveCamera) {
            exportedCamera.aspect = mount.clientWidth / mount.clientHeight;
            exportedCamera.updateProjectionMatrix();
          }
        } else if (!cameraDriver || !lookTarget) {
          animationCamera = fallbackCamera;
          fitFallbackCamera(root);
        }

        if (gltf.animations.length) {
          animationDurationRef.current = Math.max(...gltf.animations.map((clip) => clip.duration));
          tooltipHoldsRef.current = buildTooltipHolds(gltf.animations);
          animationLastFrameRef.current = Math.max(
            (findAnimationTrack(gltf.animations, 'CameraAction', 'Camera', 'position')?.times.length ?? 391) - 1,
            1,
          );
          mixer = new THREE.AnimationMixer(root);
          gltf.animations.forEach((clip) => {
            const action = mixer?.clipAction(clip);
            action?.reset().play();
          });
          mixer.setTime(0);
        }

        updateCameraFromBlenderAnimation();

        const importedLights: THREE.Light[] = [];
        let hasSurfaceTextures = false;
        root.traverse((object) => {
          if (object instanceof THREE.Light) importedLights.push(object);
          if (object instanceof THREE.Mesh) {
            const materials = Array.isArray(object.material) ? object.material : [object.material];
            hasSurfaceTextures ||= materials.some(
              (material) =>
                material instanceof THREE.MeshStandardMaterial &&
                Boolean(material.map || material.normalMap || material.roughnessMap || material.metalnessMap),
            );
          }
        });
        mount.dataset.materialMode = hasSurfaceTextures ? 'blender-textures' : 'studio-fallback';
        mount.dataset.importedLightCount = String(importedLights.length);

        pmremGenerator = new THREE.PMREMGenerator(renderer);
        roomEnvironment = new RoomEnvironment();
        environmentRenderTarget = pmremGenerator.fromScene(roomEnvironment, 0.04);
        scene.environment = environmentRenderTarget.texture;
        scene.environmentIntensity = 0.5;

        if (importedLights.length) {
          const importedSceneFill = new THREE.HemisphereLight(0xfffdf8, 0x24211e, 0.62);
          importedSceneFill.name = 'Neutral imported-scene fill';
          scene.add(importedSceneFill);
          let shadowLightCount = 0;
          importedLights.forEach((light) => {
            if ((light instanceof THREE.DirectionalLight || light instanceof THREE.SpotLight) && shadowLightCount < 2) {
              light.castShadow = true;
              light.shadow.mapSize.set(
                renderQuality.tier === 'ultra' ? 4096 : 2048,
                renderQuality.tier === 'ultra' ? 4096 : 2048,
              );
              shadowLightCount += 1;
            }
          });
        } else {
          scene.add(fallbackLighting);
        }

        if (!hasSurfaceTextures) {
          studioMatcapTexture = createStudioMatcapTexture();
        }

        root.traverse((object) => {
          if (object instanceof THREE.Mesh) {
            object.castShadow = true;
            object.receiveShadow = true;
            if (studioMatcapTexture) {
              applyFallbackMatcap(object, studioMatcapTexture);
            } else {
              prepareImportedMesh(object);
            }
          }
        });

        collectClickableMeshes(root);

        const ledObject = getObjectByBlenderName(root, 'LED_GroupHead_Ring');
        ledObjectRef.current = ledObject ?? null;
        if (ledObject instanceof THREE.Mesh) {
          ledOriginalMaterialRef.current = ledObject.material;
          ledSweepMaterialRef.current = createLedSweepMaterial();
        }

        const ledLight = new THREE.PointLight(0xa855f7, 0, 2.4);
        scene.add(ledLight);
        ledLightRef.current = ledLight;

        const steamEmitter = getObjectByBlenderName(root, 'Steam Emitter');
        steamEmitterRef.current = steamEmitter ?? null;
        if (steamEmitter) {
          makeSteam(steamEmitter);
        }

        const restoredProgress = scrollProgressRef.current;
        const restoredTimelineProgress = mode === 'hero'
          ? clamp(
              (restoredProgress - INTRO_SCROLL_FRACTION) / (ANIMATION_SCROLL_END - INTRO_SCROLL_FRACTION),
              0,
              1,
            )
          : restoredProgress;
        const restoredFrame = mapTimelineProgressToFrame(restoredTimelineProgress, animationLastFrameRef.current);
        const restoredAnimationTime = animationDurationRef.current * (restoredFrame / animationLastFrameRef.current);
        smoothedAnimationTimeRef.current = restoredAnimationTime;
        mixer?.setTime(restoredAnimationTime);
        const restoredFeatureProgress = mode === 'hero'
          ? clamp((restoredProgress - ANIMATION_SCROLL_END) / (1 - ANIMATION_SCROLL_END), 0, 1)
          : 0;
        featureModeActive = restoredFeatureProgress > 0.004;
        featureCameraBlend = featureModeActive ? 1 : 0;

        updateProjectedUi();
        setLoadState('ready');
        window.requestAnimationFrame(() => {
          if (!disposed) mount.style.opacity = '1';
        });
      },
      undefined,
      () => setLoadState('error'),
    );

    const animate = () => {
      frame = window.requestAnimationFrame(animate);
      const now = performance.now();
      const delta = Math.min((now - lastFrameTime) / 1000, 0.05);
      lastFrameTime = now;
      updateAdaptiveRenderQuality(delta, now);

      const rawScrollProgress = scrollProgressRef.current;
      const featureProgress = mode === 'hero'
        ? clamp((rawScrollProgress - ANIMATION_SCROLL_END) / (1 - ANIMATION_SCROLL_END), 0, 1)
        : 0;
      if (!featureModeActive && featureProgress > 0.004) featureModeActive = true;
      if (featureModeActive && featureProgress < 0.001) featureModeActive = false;
      featureCameraBlend = THREE.MathUtils.damp(
        featureCameraBlend,
        featureModeActive ? 1 : 0,
        4.5,
        delta,
      );
      if (mode === 'hero') syncFeatureShowcase(rawScrollProgress);
      const introTarget = mode === 'hero'
        ? clamp(rawScrollProgress / INTRO_SCROLL_FRACTION, 0, 1)
        : 1;
      smoothedIntroProgressRef.current = THREE.MathUtils.damp(
        smoothedIntroProgressRef.current,
        introTarget,
        12,
        delta,
      );
      if (introPanelRef.current) {
        introPanelRef.current.style.transform = `translate3d(${-102 * smoothedIntroProgressRef.current}%, 0, 0)`;
      }
      if (compassRef.current) {
        const exitProgress = THREE.MathUtils.smoothstep(
          rawScrollProgress,
          ANIMATION_SCROLL_END,
          ANIMATION_SCROLL_END + 0.025,
        );
        compassRef.current.style.transform = `translate3d(${-112 * exitProgress}%, -50%, 0)`;
      }
      if (mountRef.current) {
        const remainingPanelWidth = (introPanelRef.current?.offsetWidth ?? 0) * (1 - smoothedIntroProgressRef.current);
        const visibleHeaderHeight = Number.parseFloat(
          document.documentElement.style.getPropertyValue('--site-header-height'),
        ) || 0;
        const stageTransform = `translate3d(${remainingPanelWidth / 2}px, ${visibleHeaderHeight}px, 0)`;
        mountRef.current.style.transform = stageTransform;
        if (loaderAreaRef.current) loaderAreaRef.current.style.transform = stageTransform;
      }

      const introIsComplete = mode !== 'hero' || smoothedIntroProgressRef.current >= 0.995;
      const timelineProgress = mode === 'hero' && introIsComplete
        ? clamp(
            (rawScrollProgress - INTRO_SCROLL_FRACTION) / (ANIMATION_SCROLL_END - INTRO_SCROLL_FRACTION),
            0,
            1,
          )
        : mode === 'overlay'
          ? rawScrollProgress
          : 0;
      const targetFrame = mapTimelineProgressToFrame(timelineProgress, animationLastFrameRef.current);

      if (mode === 'hero') {
        if (now - lastCompassMeasureRef.current > 500 || compassStopsRef.current.length === 0) {
          measureCompassStops();
          lastCompassMeasureRef.current = now;
        }
        syncCompassToScroll(window.scrollY);
      }
      const targetAnimationTime = animationDurationRef.current * (targetFrame / animationLastFrameRef.current);
      smoothedAnimationTimeRef.current = THREE.MathUtils.damp(
        smoothedAnimationTimeRef.current,
        targetAnimationTime,
        9,
        delta,
      );
      const animationTime = smoothedAnimationTimeRef.current;
      if (mixer && animationDurationRef.current > 0) {
        mixer.setTime(animationTime);
      }
      cameraRef.current = animationCamera;
      updateCameraFromBlenderAnimation();

      let renderCamera = animationCamera;
      if (
        mode === 'hero' &&
        (featureProgress > 0 || featureCameraBlend > 0.001) &&
        animationCamera instanceof THREE.PerspectiveCamera
      ) {
        animationCamera.updateWorldMatrix(true, false);
        animationCamera.getWorldPosition(animationWorldPosition);
        animationCamera.getWorldQuaternion(animationWorldQuaternion);
        if (!featureCameraInitialized) {
          featureEntryPosition.copy(animationWorldPosition);
          featureEntryQuaternion.copy(animationWorldQuaternion);
          featureEntryFov = animationCamera.fov;
          featureTarget.copy(featureTargetCenter);
          featureOrbitOffset.copy(featureEntryPosition).sub(featureTarget);
          if (featureOrbitOffset.lengthSq() < 0.0001) {
            featureOrbitOffset.set(modelSize, modelSize * 0.35, modelSize);
          }
          const showcaseDistance = mount.clientWidth / mount.clientHeight < 0.75 ? 3.25 : 2.45;
          featureOrbitOffset.setLength(modelSize * showcaseDistance);
          featureOrbitStartedAt = now;
          featureCameraInitialized = true;
        }

        const orbitAngle = (now - featureOrbitStartedAt) * 0.00006;
        featureDesiredPosition
          .copy(featureOrbitOffset)
          .applyAxisAngle(THREE.Object3D.DEFAULT_UP, orbitAngle)
          .add(featureTarget);
        featureLookHelper.position.copy(featureDesiredPosition);
        featureLookHelper.lookAt(featureTarget);
        featureDesiredQuaternion.copy(featureLookHelper.quaternion);

        const settle = THREE.MathUtils.smoothstep(featureCameraBlend, 0, 1);
        const blendSourcePosition = featureModeActive ? featureEntryPosition : animationWorldPosition;
        const blendSourceQuaternion = featureModeActive ? featureEntryQuaternion : animationWorldQuaternion;
        const blendSourceFov = featureModeActive ? featureEntryFov : animationCamera.fov;
        showcaseCamera.position.lerpVectors(blendSourcePosition, featureDesiredPosition, settle);
        showcaseCamera.quaternion.slerpQuaternions(blendSourceQuaternion, featureDesiredQuaternion, settle);
        showcaseCamera.fov = THREE.MathUtils.lerp(blendSourceFov, 42, settle);
        showcaseCamera.near = Math.max(modelSize / 1000, 0.01);
        showcaseCamera.far = Math.max(modelSize * 24, 100);
        showcaseCamera.updateProjectionMatrix();
        cameraRef.current = showcaseCamera;
        renderCamera = showcaseCamera;
      } else if (featureCameraBlend <= 0.001) {
        featureCameraInitialized = false;
      }

      const activeHold = tooltipHoldsRef.current.find(
        (hold) => animationTime > hold.start && animationTime < hold.end,
      );
      const activeTooltipKey = activeHold?.anchors.join('|') ?? '';
      if (activeTooltipKey !== activeTooltipKeyRef.current) {
        activeTooltipKeyRef.current = activeTooltipKey;
        activeTooltipAnchorsRef.current = new Set(activeHold?.anchors ?? []);
        updateProjectedUi();
      }
      const shouldAutoSteam = Boolean(activeHold?.autoSteam);
      if (shouldAutoSteam !== steamCueActiveRef.current) {
        steamCueActiveRef.current = shouldAutoSteam;
        steamOnRef.current = shouldAutoSteam;
        setSteamOn(shouldAutoSteam);
      }
      updateSteam(delta);
      const ledStageProgress = Math.min(timelineProgress, 0.7);
      const ledProfileProgress = featureProgress > 0
        ? 0.35 + featureProgress * 0.65
        : timelineProgress * 0.35;
      const ledFinishProgress = THREE.MathUtils.smoothstep(featureProgress, 0.84, 0.985);
      updateLed(ledStageProgress, ledProfileProgress, ledFinishProgress);

      if (ledLightRef.current) {
        ledLightRef.current.intensity = ledOnRef.current ? ledLightRef.current.intensity : 0;
      }

      const ledObject = ledObjectRef.current;
      if (ledObject instanceof THREE.Mesh) {
        const sweepMaterial = ledSweepMaterialRef.current;
        if (ledOnRef.current && sweepMaterial && ledObject.material !== sweepMaterial) {
          ledObject.material = sweepMaterial;
        } else if (!ledOnRef.current && ledOriginalMaterialRef.current && ledObject.material !== ledOriginalMaterialRef.current) {
          ledObject.material = ledOriginalMaterialRef.current;
        }
      }

      if (performance.now() - lastOverlayUpdate > 90) {
        lastOverlayUpdate = performance.now();
        updateProjectedUi();
      }

      renderer.render(scene, renderCamera);
    };

    const resizeObserver = new ResizeObserver(handleResize);
    resizeObserver.observe(mount);
    animate();

    return () => {
      disposed = true;
      window.cancelAnimationFrame(frame);
      if (chapterScrollFrameRef.current !== null) {
        window.cancelAnimationFrame(chapterScrollFrameRef.current);
      }
      resizeObserver.disconnect();
      renderer.domElement.removeEventListener('pointermove', handlePointerMove);
      renderer.domElement.removeEventListener('pointerdown', handlePointerDown);
      renderer.domElement.remove();
      renderer.dispose();
      backgroundTexture?.dispose();
      environmentRenderTarget?.dispose();
      roomEnvironment?.dispose();
      pmremGenerator?.dispose();
      studioMatcapTexture?.dispose();
      ledSweepMaterialRef.current?.dispose();
      scene.traverse((object) => {
        if (object instanceof THREE.Mesh) {
          object.geometry?.dispose();
          const materials = Array.isArray(object.material) ? object.material : [object.material];
          materials.forEach((material) => material?.dispose());
        }
      });
    };
  }, []);

  const activeCompassIndex = Math.max(
    compassDestinations.findIndex((destination) => destination.id === activeChapterId),
    0,
  );
  const compassCapacity = Math.min(compassDestinations.length, compassLayout.radius * 2 + 1);
  const compassWindowStart = clamp(
    activeCompassIndex - compassLayout.radius,
    0,
    Math.max(compassDestinations.length - compassCapacity, 0),
  );
  const compassWindow = Array.from({ length: compassCapacity }, (_, index) => {
    const destinationIndex = compassWindowStart + index;
    return {
      offset: destinationIndex - activeCompassIndex,
      destinationIndex,
      destination: compassDestinations[destinationIndex],
    };
  });
  const visibleCompassLines = compassWindow.map(({ destination, destinationIndex }) => ({ destination, destinationIndex }));
  const compassWindowEnd = compassWindowStart + compassCapacity - 1;
  const visibleCompassTicks = Array.from(
    { length: compassDestinations.length - 1 },
    (_, index) => index + 0.5,
  ).filter((tickPosition) => tickPosition >= compassWindowStart && tickPosition <= compassWindowEnd);

  return (
    <div
      ref={scrollRef}
      data-machine-explorer={mode}
      className={`${mode === 'overlay'
        ? 'fixed inset-0 z-50 overflow-y-auto overscroll-contain'
        : 'relative z-0'} bg-[#0f0e0d] text-white transition-opacity duration-300 ${
        isClosing ? 'opacity-0' : 'opacity-100'
      }`}
      style={mode === 'hero' ? { height: `${HERO_SCROLL_HEIGHT_VH}vh` } : undefined}
    >
      <div className={mode === 'overlay' ? 'relative h-[560vh]' : 'contents'}>
        <div className="sticky top-0 h-screen overflow-hidden">
      <div ref={mountRef} className="absolute inset-0 will-change-transform" />
      <div className="pointer-events-none absolute inset-0 bg-[linear-gradient(180deg,rgba(10,9,8,0.08),rgba(10,9,8,0.34))]" />

      {mode === 'hero' ? (
        <div
          ref={introPanelRef}
          className="absolute inset-y-0 left-0 z-30 w-[58%] border-r border-[#d8d3c8] bg-[#f4f2ed] text-[#1c1a18] shadow-[18px_0_45px_rgba(0,0,0,0.14)] will-change-transform sm:w-[25%] sm:shadow-[24px_0_60px_rgba(0,0,0,0.2)]"
        >
          <div className="h-full px-5 pb-6 pt-24 sm:px-8 sm:pb-8 sm:pt-28 lg:px-10">
            <header>
              <p className="text-[10px] uppercase tracking-[0.22em] text-[#595550] sm:text-xs sm:tracking-[0.28em]">Decent Espresso</p>
              <h1 className="mt-2 text-3xl font-semibold text-[#171514] sm:text-4xl lg:text-5xl">DE1PRO</h1>
              <p className="mt-3 max-w-sm text-xs leading-5 text-[#5f5a54] sm:text-sm sm:leading-6 lg:text-base">
                Precision espresso, shaped by pressure, temperature, and flow.
              </p>
            </header>
          </div>
        </div>
      ) : (
        <div className="pointer-events-none absolute left-6 top-6 z-20 max-w-md">
          <p className="text-xs uppercase tracking-[0.42em] text-white/[0.46]">Decent Espresso</p>
          <h1 className="mt-3 text-4xl font-semibold text-white sm:text-6xl">DE1PRO</h1>
        </div>
      )}

      {mode === 'hero' && (
        <section
          ref={featureOverlayRef}
          className="pointer-events-none invisible absolute inset-0 z-10 overflow-hidden text-white opacity-0 [mix-blend-mode:difference]"
          aria-label="DE1PRO capabilities"
        >
          <div
            ref={featureManyMoreRef}
            className="invisible absolute left-1/2 top-14 z-10 whitespace-nowrap opacity-0 will-change-[transform,opacity]"
          >
            <p className="text-[10px] font-semibold uppercase tracking-[0.22em] text-white/75 sm:text-xs">
              and many more features...
            </p>
          </div>

          <div
            ref={featureLeftColumnRef}
            className="absolute left-[3vw] top-0 w-[31vw] max-w-[390px] will-change-transform sm:left-[5vw] sm:w-[27vw] lg:left-[7vw] lg:w-[24vw]"
          >
            {featureShowcaseColumns[0].map((feature, index) => (
              <article
                key={`${feature.title}-${index}`}
                className="border-t border-white/25 py-3.5 sm:py-4"
              >
                <h3 className="text-[11px] font-semibold uppercase leading-4 tracking-[0.12em] text-white sm:text-xs">
                  {feature.title}
                </h3>
                {feature.copy && (
                  <p className="mt-1.5 hidden text-[10px] leading-4 text-white/56 sm:block sm:text-[11px] sm:leading-[1.55]">
                    {feature.copy}
                  </p>
                )}
              </article>
            ))}
          </div>

          <div
            ref={featureRightColumnRef}
            className="absolute right-[3vw] top-0 w-[31vw] max-w-[390px] will-change-transform sm:right-[5vw] sm:w-[27vw] lg:right-[7vw] lg:w-[24vw]"
          >
            {featureShowcaseColumns[1].map((feature, index) => (
              <article
                key={`${feature.title}-${index}`}
                className="border-t border-white/25 py-3.5 sm:py-4"
              >
                <h3 className="text-[11px] font-semibold uppercase leading-4 tracking-[0.12em] text-white sm:text-xs">
                  {feature.title}
                </h3>
                {feature.copy && (
                  <p className="mt-1.5 hidden text-[10px] leading-4 text-white/56 sm:block sm:text-[11px] sm:leading-[1.55]">
                    {feature.copy}
                  </p>
                )}
              </article>
            ))}
          </div>
        </section>
      )}

      {mode === 'hero' && (
        <div
          ref={compassRef}
          onWheel={handleCompassWheel}
          className={`absolute left-0 top-1/2 z-40 w-[58vw] overscroll-contain pr-2 text-white transition-opacity duration-300 will-change-transform [mix-blend-mode:difference] sm:w-[min(76vw,280px)] sm:pr-4 xl:w-[320px] 2xl:w-[360px] ${
            tooltips.some((tooltip) => tooltip.visible) ? 'pointer-events-none opacity-0 sm:pointer-events-auto sm:opacity-100' : ''
          }`}
          style={{ height: compassLayout.height }}
          aria-label="Site navigation compass"
        >
          <nav className="relative h-full" aria-label="Machine tour and feature destinations">
            {visibleCompassTicks.map((tickPosition) => {
              const distance = Math.abs(tickPosition - compassPosition);
              return (
                <span
                  key={tickPosition}
                  className="pointer-events-none absolute left-0 top-1/2 block h-px bg-current will-change-transform"
                  style={{
                    width: distance > 1 ? 20 : 31,
                    opacity: distance > 1.5 ? 0.14 : distance > 0.7 ? 0.2 : 0.27,
                    transform: `translateY(calc(-50% + ${(tickPosition - compassPosition) * compassLayout.step}px))`,
                  }}
                  aria-hidden="true"
                />
              );
            })}

            {visibleCompassLines.map(({ destination, destinationIndex }) => {
              const progressDistance = Math.min(Math.abs(destinationIndex - compassPosition), compassLayout.radius + 0.7);
              const fillWidth = progressDistance <= 1
                ? 64 - progressDistance * 20
                : Math.max(18, 44 - (progressDistance - 1) * 19);
              const lineOpacity = progressDistance <= 1
                ? 1 - progressDistance * 0.38
                : Math.max(0.18, 0.62 - (progressDistance - 1) * 0.3);
              return (
                <span
                  key={`${destination.id}-line`}
                  className="pointer-events-none absolute left-0 top-1/2 block h-px bg-current will-change-[transform,width,opacity]"
                  style={{
                    width: fillWidth,
                    opacity: lineOpacity,
                    transform: `translateY(calc(-50% + ${(destinationIndex - compassPosition) * compassLayout.step}px))`,
                  }}
                  aria-hidden="true"
                />
              );
            })}

            {compassWindow.map(({ destination, destinationIndex, offset }) => {
              const progressDistance = Math.min(Math.abs(destinationIndex - compassPosition), compassLayout.radius);
              const itemOpacity = THREE.MathUtils.lerp(
                1,
                0.46,
                clamp(progressDistance / Math.max(compassLayout.radius, 1), 0, 1),
              );
              const isActive = offset === 0;
              return (
                <button
                  key={destination.id}
                  type="button"
                  onClick={() => handleCompassDestination(destination)}
                  aria-current={isActive ? 'location' : undefined}
                  className="group absolute left-0 top-1/2 flex h-8 w-full items-center pl-[66px] text-left transition-[transform,opacity] duration-500 ease-[cubic-bezier(0.22,1.45,0.36,1)] focus:outline-none sm:pl-[76px] 2xl:pl-[84px]"
                  style={{
                    opacity: itemOpacity,
                    transform: `translateY(calc(-50% + ${offset * compassLayout.step}px))`,
                  }}
                >
                  <span
                    key={isActive ? `${destination.id}-active` : `${destination.id}-idle`}
                    className={`truncate text-[10px] transition-[transform,opacity] duration-500 sm:text-xs 2xl:text-sm ${
                      isActive ? 'compass-label-rubber-band font-semibold' : 'group-hover:translate-x-1 group-hover:opacity-100'
                    }`}
                  >
                    {destination.label}
                  </span>
                </button>
              );
            })}
          </nav>
        </div>
      )}

      {mode === 'overlay' && onClose && (
        <button
          onClick={onClose}
          className="absolute right-5 top-5 z-40 grid h-11 w-11 place-items-center rounded-full border border-white/[0.15] bg-white/10 text-white backdrop-blur-md transition hover:bg-white/[0.18]"
          aria-label="Close 3D machine explorer"
        >
          <X className="h-5 w-5" />
        </button>
      )}

      {loadState !== 'error' && loaderPhase !== 'hidden' && (
        <div
          ref={loaderAreaRef}
          className={`simple-loader ${mode === 'hero' ? 'model-loader-stage' : ''} pointer-events-none absolute inset-0 z-20 grid place-items-center bg-[#0f0e0d] will-change-transform ${
            loaderPhase === 'exiting' ? 'is-exiting' : ''
          }`}
          role="status"
          aria-live="polite"
          aria-label="Loading interactive espresso machine"
        >
          <p className="simple-loading-copy text-sm font-medium tracking-[0.04em] text-white/85">
            Loading
            <span className="simple-loading-dots" aria-hidden="true">
              <span>.</span>
              <span>.</span>
              <span>.</span>
            </span>
          </p>
        </div>
      )}

      {loadState === 'error' && (
        <div
          className="absolute inset-0 z-50 grid place-items-center bg-[#0f0e0d] px-6 text-center"
          role="alert"
        >
          <div>
            <p className="text-sm font-medium text-white/90">The 3D machine could not be loaded.</p>
            <p className="mt-2 text-xs text-white/45">Check that {MODEL_URL} is available, then refresh the page.</p>
          </div>
        </div>
      )}

      {showTooltips && (
        <>
          <svg className="pointer-events-none absolute inset-0 z-20 h-full w-full" aria-hidden="true">
            {tooltips
              .filter((tooltip) => tooltip.visible)
              .map((tooltip) => {
                const arrowRotation = tooltip.boxX < tooltip.anchorX ? 0 : 180;
                return (
                  <g key={`${tooltip.anchorName}-connector`}>
                    <path
                      d={getTooltipConnectorPath(tooltip)}
                      pathLength={1}
                      stroke="#ffffff"
                      strokeWidth="1.5"
                      strokeLinecap="butt"
                      strokeLinejoin="miter"
                      className="tooltip-connector"
                      fill="none"
                    />
                    <path
                      d="M -9 -5 L 0 0 L -9 5 Z"
                      transform={`translate(${tooltip.anchorX} ${tooltip.anchorY}) rotate(${arrowRotation})`}
                      className="tooltip-arrowhead"
                      fill="#ffffff"
                    />
                  </g>
                );
              })}
          </svg>

          <div className="pointer-events-none absolute inset-0 z-30">
            {tooltips
              .filter((tooltip) => tooltip.visible)
              .map((tooltip) => (
                <div
                  key={tooltip.anchorName}
                  className="tooltip-panel pointer-events-auto absolute w-[min(320px,calc(100vw-32px))] border border-white bg-[#12110f]/90 px-4 pb-4 pt-7 text-white shadow-[0_20px_70px_rgba(0,0,0,0.38)] backdrop-blur-xl sm:px-5 sm:pb-5"
                  style={{
                    left: tooltip.boxX,
                    top: tooltip.boxY,
                    width: Number.isFinite(tooltip.boxWidth) ? tooltip.boxWidth : 320,
                  }}
                >
                  <h3 className="absolute left-4 top-0 -translate-y-1/2 border border-white bg-black px-3 py-1.5 text-xs font-semibold uppercase tracking-[0.18em] text-white">
                    {tooltip.title}
                  </h3>
                  <p className="text-xs leading-5 text-white/75 sm:text-sm sm:leading-6">{tooltip.copy}</p>
                </div>
              ))}
          </div>
        </>
      )}

      <style>{`
        .tooltip-connector {
          stroke-dasharray: 1;
          stroke-dashoffset: 1;
          animation: tooltip-line-draw 560ms cubic-bezier(0.22, 1, 0.36, 1) forwards;
        }
        .tooltip-arrowhead {
          opacity: 0;
          animation: tooltip-arrowhead-in 140ms ease-out 560ms forwards;
        }
        .tooltip-panel {
          opacity: 0;
          transform: translateY(10px);
          animation: tooltip-panel-in 460ms cubic-bezier(0.22, 1, 0.36, 1) 150ms forwards;
        }
        @keyframes tooltip-line-draw {
          to { stroke-dashoffset: 0; }
        }
        @keyframes tooltip-arrowhead-in {
          to { opacity: 1; }
        }
        @keyframes tooltip-panel-in {
          to { opacity: 1; transform: translateY(0); }
        }
        @media (prefers-reduced-motion: reduce) {
          .tooltip-connector,
          .tooltip-arrowhead,
          .tooltip-panel {
            animation-duration: 1ms;
            animation-delay: 0ms;
          }
        }
      `}</style>
        </div>
      </div>
    </div>
  );
}
