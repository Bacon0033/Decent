import {
  useEffect,
  useRef,
  useState,
  type PointerEvent as ReactPointerEvent,
  type WheelEvent as ReactWheelEvent,
} from 'react';
import { X } from 'lucide-react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { GLTFLoader, type GLTF } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import { de1FeatureShowcaseItems } from '../data/de1FeatureShowcase';
import { productGallery } from '../data/productGallery';
import { publicAsset } from '../lib/publicAsset';

interface MachineExplorer3DProps {
  onClose?: () => void;
  isClosing?: boolean;
  mode?: 'overlay' | 'hero';
}

type LoadState = 'loading' | 'ready' | 'error';
type ExplorerSourceMode = 1 | 2 | 3 | 4 | 5;
type SidebarLayoutMode = 1 | 2 | 3 | 5;
type TimelineWeightProfile = 'cinematic' | 'responsive';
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

interface CameraAnimationTrack {
  interpolation: string;
  times: number[];
  values: number[];
}

interface CameraAnimationData {
  duration: number;
  camera: {
    type: 'perspective';
    perspective: {
      aspectRatio?: number;
      yfov: number;
      zfar?: number;
      znear: number;
    };
  };
  tracks: {
    translation: CameraAnimationTrack;
    rotation: CameraAnimationTrack;
  };
  anchors: Record<string, [number, number, number]>;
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
}

interface MobileFocusPlan {
  fromAnchor: string | null;
  toAnchor: string | null;
  mix: number;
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

const MODEL_URL = publicAsset('/models/espresso_machine_interactive_meshopt.glb');
const CAMERA_ANIMATION_URL = publicAsset('/models/decent_camera_animation.json');
const FALLBACK_MODEL_URL = publicAsset('/models/decent_scroll_animation_working_optimized.glb');
const ENVIRONMENT_MODEL_URL = publicAsset('/models/decent_scroll_environment_optimized.glb');
const COUNTERTOP_MODEL_URL = publicAsset('/models/decent_scroll_animation_working_optimized.glb');
const ANNOTATED_VIDEO_URL = publicAsset('/videos/de1-scroll-annotated-scrub.mp4');
const ANNOTATED_VIDEO_TOTAL_FRAMES = 510;
const ANNOTATED_VIDEO_FEATURE_START_FRAME = 350;

function getModelUrl(sourceMode: ExplorerSourceMode) {
  if (sourceMode === 3) return ENVIRONMENT_MODEL_URL;
  if (sourceMode === 4) return COUNTERTOP_MODEL_URL;
  return MODEL_URL;
}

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
  { startFrame: 120, endFrame: 135, anchors: ['Steamwand output tooltip'] },
  { startFrame: 170, endFrame: 185, anchors: ['Portafilter tooltip'] },
  { startFrame: 220, endFrame: 235, anchors: ['Driptray tooltip'] },
  { startFrame: 270, endFrame: 285, anchors: ['Water tank tooltip'] },
  { startFrame: 325, endFrame: 340, anchors: ['Tablet tooltip'] },
] as const;

const HERO_SCROLL_HEIGHT_VH = 2700;
const DESKTOP_SCROLL_PACING_REFERENCE_HEIGHT = 1200;

function getHeroScrollHeightVh() {
  if (typeof window === 'undefined' || window.innerWidth < 640) return HERO_SCROLL_HEIGHT_VH;

  const laptopAdjustment = clamp(
    (DESKTOP_SCROLL_PACING_REFERENCE_HEIGHT - window.innerHeight) / 500,
    0,
    1,
  );
  return Math.round(HERO_SCROLL_HEIGHT_VH * (1 + laptopAdjustment * 0.18));
}

const ANIMATION_SCROLL_END = 13 / 22;
const INTRO_SCROLL_FRACTION = ANIMATION_SCROLL_END * 0.08;
const TRANSITION_SCROLL_WEIGHT = 2.6;
const TOOLTIP_REVEAL_SCROLL_WEIGHT = 3.2;
const TOOLTIP_SETTLED_SCROLL_WEIGHT = 13;
const TOOLTIP_RELEASE_SCROLL_WEIGHT = 4;
const timelineWeightProfiles: Record<TimelineWeightProfile, {
  transition: number;
  reveal: number;
  settled: number;
  release: number;
}> = {
  cinematic: {
    transition: TRANSITION_SCROLL_WEIGHT,
    reveal: TOOLTIP_REVEAL_SCROLL_WEIGHT,
    settled: TOOLTIP_SETTLED_SCROLL_WEIGHT,
    release: TOOLTIP_RELEASE_SCROLL_WEIGHT,
  },
  responsive: {
    transition: 3,
    reveal: 3.5,
    settled: 6,
    release: 3.8,
  },
};
const TOOLTIP_REVEAL_FRAMES = 5;
const TOOLTIP_RELEASE_FRAMES = 3;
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
const frameWeightCache = new Map<string, { weights: number[]; total: number }>();

function getFrameWeights(lastFrame: number, profile: TimelineWeightProfile) {
  const cacheKey = `${profile}:${lastFrame}`;
  const cached = frameWeightCache.get(cacheKey);
  if (cached) return cached;

  const profileWeights = timelineWeightProfiles[profile];
  const weights = Array.from({ length: lastFrame }, (_, frame) => {
    const tooltipCue = tooltipFrameCues.find(
      (cue) => frame >= cue.startFrame && frame < cue.endFrame,
    );
    if (!tooltipCue) return profileWeights.transition;
    if (frame < tooltipCue.startFrame + TOOLTIP_REVEAL_FRAMES) return profileWeights.reveal;
    if (frame >= tooltipCue.endFrame - TOOLTIP_RELEASE_FRAMES) return profileWeights.release;
    return profileWeights.settled;
  });
  const result = { weights, total: weights.reduce((total, weight) => total + weight, 0) };
  frameWeightCache.set(cacheKey, result);
  return result;
}

function mapTimelineProgressToFrame(
  progress: number,
  lastFrame: number,
  profile: TimelineWeightProfile = 'cinematic',
) {
  if (lastFrame <= 0) return 0;

  const { weights, total } = getFrameWeights(lastFrame, profile);
  let remainingWeight = clamp(progress, 0, 1) * total;

  for (let frame = 0; frame < weights.length; frame += 1) {
    const weight = weights[frame];
    if (remainingWeight <= weight) return frame + remainingWeight / weight;
    remainingWeight -= weight;
  }

  return lastFrame;
}

function mapFrameToTimelineProgress(
  frame: number,
  lastFrame: number,
  profile: TimelineWeightProfile = 'cinematic',
) {
  const { weights, total } = getFrameWeights(lastFrame, profile);
  if (!total) return 0;

  const clampedFrame = clamp(frame, 0, lastFrame);
  const wholeFrames = Math.floor(clampedFrame);
  const partialFrame = clampedFrame - wholeFrames;
  let elapsedWeight = 0;
  for (let index = 0; index < wholeFrames; index += 1) {
    elapsedWeight += weights[index] ?? 0;
  }
  elapsedWeight += (weights[wholeFrames] ?? 0) * partialFrame;
  return elapsedWeight / total;
}

function mapHeroProgressToVideoFrame(rawProgress: number) {
  if (rawProgress <= ANIMATION_SCROLL_END) {
    const tourProgress = clamp(
      (rawProgress - INTRO_SCROLL_FRACTION) / (ANIMATION_SCROLL_END - INTRO_SCROLL_FRACTION),
      0,
      1,
    );
    return mapTimelineProgressToFrame(tourProgress, ANNOTATED_VIDEO_FEATURE_START_FRAME);
  }

  const featureProgress = clamp(
    (rawProgress - ANIMATION_SCROLL_END) / (1 - ANIMATION_SCROLL_END),
    0,
    1,
  );
  return THREE.MathUtils.lerp(
    ANNOTATED_VIDEO_FEATURE_START_FRAME,
    ANNOTATED_VIDEO_TOTAL_FRAMES,
    featureProgress,
  );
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

function animationClipTargetsScene(clip: THREE.AnimationClip, root: THREE.Object3D) {
  return clip.tracks.some((track) => {
    const propertySeparator = track.name.lastIndexOf('.');
    if (propertySeparator <= 0) return false;
    const targetName = track.name.slice(0, propertySeparator);
    return Boolean(
      root.getObjectByName(targetName) ||
      root.getObjectByName(targetName.replaceAll('_', ' ')),
    );
  });
}

function createCameraDriver(data: CameraAnimationData, aspect: number) {
  const perspective = data.camera.perspective;
  const camera = new THREE.PerspectiveCamera(
    THREE.MathUtils.radToDeg(perspective.yfov),
    aspect,
    perspective.znear,
    perspective.zfar ?? 1000,
  );
  camera.name = 'Camera';

  const clip = new THREE.AnimationClip('CameraAction', data.duration, [
    new THREE.VectorKeyframeTrack(
      'Camera.position',
      data.tracks.translation.times,
      data.tracks.translation.values,
    ),
    new THREE.QuaternionKeyframeTrack(
      'Camera.quaternion',
      data.tracks.rotation.times,
      data.tracks.rotation.values,
    ),
  ]);

  return { camera, clip };
}

function buildTooltipHolds(animations: THREE.AnimationClip[]): TooltipHold[] {
  const positionTrack = findAnimationTrack(animations, 'CameraAction', 'Camera', 'position');
  if (!positionTrack?.times.length) return [];

  const lastFrame = positionTrack.times.length - 1;
  return tooltipFrameCues.map((cue) => ({
    start: Number(positionTrack.times[Math.min(cue.startFrame, lastFrame)]),
    end: Number(positionTrack.times[Math.min(cue.endFrame, lastFrame)]),
    anchors: [...cue.anchors],
  }));
}

function getMobileFocusPlan(holds: TooltipHold[], animationTime: number): MobileFocusPlan | null {
  if (!holds.length) return null;

  const firstHold = holds[0];
  const firstAnchor = firstHold.anchors[0] ?? null;
  if (animationTime < firstHold.start) {
    const leadStart = Math.max(0, firstHold.start - 0.9);
    if (animationTime <= leadStart) return null;
    return {
      fromAnchor: null,
      toAnchor: firstAnchor,
      mix: THREE.MathUtils.smoothstep(animationTime, leadStart, firstHold.start),
    };
  }

  for (let index = 0; index < holds.length; index += 1) {
    const hold = holds[index];
    const anchor = hold.anchors[0] ?? null;
    if (animationTime <= hold.end) {
      return { fromAnchor: anchor, toAnchor: anchor, mix: 0 };
    }

    const nextHold = holds[index + 1];
    if (nextHold && animationTime < nextHold.start) {
      return {
        fromAnchor: anchor,
        toAnchor: nextHold.anchors[0] ?? null,
        mix: THREE.MathUtils.smoothstep(animationTime, hold.end, nextHold.start),
      };
    }
  }

  const finalHold = holds[holds.length - 1];
  const releaseEnd = finalHold.end + 0.65;
  if (animationTime < releaseEnd) {
    return {
      fromAnchor: finalHold.anchors[0] ?? null,
      toAnchor: null,
      mix: THREE.MathUtils.smoothstep(animationTime, finalHold.end, releaseEnd),
    };
  }

  return null;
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

function getSourceRenderQualityProfile(
  width: number,
  height: number,
  sourceMode: ExplorerSourceMode,
): RenderQualityProfile {
  const profile = getRenderQualityProfile(width, height);
  if (sourceMode !== 3) return profile;

  return {
    ...profile,
    pixelRatio: Math.min(profile.pixelRatio, 1.35),
    maxPixelRatio: Math.min(profile.maxPixelRatio, 1.5),
    targetFrameMs: Math.max(profile.targetFrameMs, 18),
  };
}

const tooltipConfigs: TooltipConfig[] = [
  {
    id: 'groupHead',
    anchorName: 'Group head tooltip',
    title: 'Group Head Controller',
    copy: 'The glass touch pad puts five controls directly on the machine for espresso, steam, hot water, flushing, and stopping an active function, so the DE1 can be operated without the tablet.',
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
  const fallbackName = blenderNameFallback(name);
  const directMatch = scene.getObjectByName(name) ?? scene.getObjectByName(fallbackName);
  if (directMatch) return directMatch;

  let suffixedMatch: THREE.Object3D | undefined;
  scene.traverse((object) => {
    if (suffixedMatch) return;
    const baseName = object.name.replace(/\.\d{3}$/, '');
    if (baseName === name || baseName === fallbackName) suffixedMatch = object;
  });
  return suffixedMatch;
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
  const materialBaseName = materialName.replace(/\.\d{3}$/, '');
  const meshBaseName = mesh.name.replace(/\.\d{3}$/, '');
  const hexColor = color.getHexString();
  const isPlaceholder = materialBaseName === 'mat_0' || materialBaseName === 'mat_14' || hexColor === '00ff00' || hexColor === 'ff00ff';
  const isDark = color.r < 0.18 && color.g < 0.18 && color.b < 0.18;
  const isLight = color.r > 0.72 && color.g > 0.72 && color.b > 0.68;
  const isMainCover = meshPath.includes('73527 de1 main cover') || meshPath.includes('13059 assy de1 main cover');
  const isFrontFace = meshPath.includes('73576 front face plate');
  const isFrontFaceDetail = isFrontFace && (isDark || meshBaseName.endsWith('_2'));
  const isGroupHeadCover = meshPath.includes('73556 de1 group head external cover');
  const isDripTrayCover = meshPath.includes('73529 de1 drip tray cover');
  const isDripTrayBase = meshPath.includes('73743 de1 drip tray');
  const isLegBase = meshPath.includes('73526 de1 leg base');
  const isRubberFoot = meshPath.includes('73773 rubber feet');
  const isFootInsert = meshPath.includes('73631 rubber feet insert');
  const isSteamWand = meshPath.includes('steam wand');
  const isPortafilter = meshPath.includes('13042 bottomless portafilter');
  const isTablet = meshPath.includes('tablet') || meshPath.includes('android');
  const isTabletScreen = isTablet && materialBaseName === 'mat_17';
  const isRubber = /rubber|gasket|grommet|sleeve|feet|foot|handle/.test(meshPath);
  const isMetal =
    /steam wand|portafilter|drip tray cover|screw|rivet|nut|washer|bolt|stud|fitting|barb|shower|bayonet|tube|spring/.test(
      meshPath,
    );

  if (isTabletScreen) return new THREE.Color('#050505');
  if (isTablet) return new THREE.Color('#62615f');
  if (isMainCover) return new THREE.Color('#343331');
  if (isFrontFaceDetail) return new THREE.Color('#111315');
  if (isFrontFace) return new THREE.Color('#b7bdc0');
  if (isGroupHeadCover) return new THREE.Color('#343331');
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

function isMatteEnvironmentMesh(mesh: THREE.Mesh, sourceMode: ExplorerSourceMode) {
  let current: THREE.Object3D | null = mesh;
  while (current) {
    const normalizedName = current.name.toLowerCase().trim();
    if (
      sourceMode === 3 &&
      (normalizedName === 'circle' || normalizedName === 'minimal modern side table')
    ) {
      return true;
    }
    if (sourceMode === 4 && normalizedName === 'kitchen modern') return true;
    current = current.parent;
  }
  return false;
}

function prepareImportedMesh(mesh: THREE.Mesh, makeMatte = false) {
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
    const material = isTablet || makeMatte ? sourceMaterial.clone() : sourceMaterial;
    if (material instanceof THREE.MeshStandardMaterial || material instanceof THREE.MeshPhysicalMaterial) {
      if (isTablet && material.name === 'mat_17') {
        material.color.set('#050607');
        material.emissive.set('#000000');
        material.emissiveIntensity = 0;
        material.metalness = 0;
        material.roughness = 0.32;
      }
      if (makeMatte) {
        material.metalness = 0;
        material.roughness = 1;
        material.envMapIntensity = 0.02;
        if (material instanceof THREE.MeshPhysicalMaterial) {
          material.clearcoat = 0;
          material.clearcoatRoughness = 1;
          material.sheen = 0;
          material.specularIntensity = 0.08;
        }
      }
      material.flatShading = false;
      if (!makeMatte) material.envMapIntensity = 0.8;
      material.needsUpdate = true;
    }
    return material;
  });
  mesh.material = Array.isArray(mesh.material) ? preparedMaterials : preparedMaterials[0];
}

function isMachineMesh(mesh: THREE.Mesh) {
  let current: THREE.Object3D | null = mesh;
  while (current) {
    const normalizedName = current.name.toLowerCase().replaceAll('_', ' ');
    if (normalizedName.startsWith('10000 assy de1 - shell')) return true;
    current = current.parent;
  }
  return false;
}

function findMachineRoot(root: THREE.Object3D) {
  let machineRoot: THREE.Object3D | null = null;
  root.traverse((object) => {
    if (machineRoot) return;
    const normalizedName = object.name.toLowerCase().replaceAll('_', ' ');
    if (normalizedName.startsWith('10000 assy de1 - shell')) machineRoot = object;
  });
  return machineRoot;
}

export function MachineExplorer3D({ onClose, isClosing = false, mode = 'overlay' }: MachineExplorer3DProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const videoStageRef = useRef<HTMLDivElement | null>(null);
  const loaderAreaRef = useRef<HTMLDivElement | null>(null);
  const scrollRef = useRef<HTMLDivElement | null>(null);
  const introPanelRef = useRef<HTMLDivElement | null>(null);
  const mobileHeroCopyRef = useRef<HTMLDivElement | null>(null);
  const sidebarGalleryScrollRef = useRef<HTMLDivElement | null>(null);
  const sidebarGalleryCloseTimerRef = useRef<number | null>(null);
  const immersiveTitleRef = useRef<HTMLDivElement | null>(null);
  const compassRef = useRef<HTMLDivElement | null>(null);
  const animationScrollThumbRef = useRef<HTMLButtonElement | null>(null);
  const featureOverlayRef = useRef<HTMLDivElement | null>(null);
  const featureColumnsTrackRef = useRef<HTMLDivElement | null>(null);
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
  const smoothedVideoFrameRef = useRef(0);
  const lastVideoFrameRef = useRef(-1);
  const smoothedIntroProgressRef = useRef(0);
  const sidebarLayoutModeRef = useRef<SidebarLayoutMode>(1);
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
  const [loadState, setLoadState] = useState<LoadState>('loading');
  const [loaderPhase, setLoaderPhase] = useState<'visible' | 'exiting' | 'hidden'>('visible');
  const loaderStartedAtRef = useRef(Date.now());
  const [tooltips, setTooltips] = useState<ProjectedTooltip[]>([]);
  const [visualizationMode, setVisualizationMode] = useState<ExplorerSourceMode>(1);
  const [sidebarLayoutMode, setSidebarLayoutMode] = useState<SidebarLayoutMode>(1);
  const [sidebarGalleryVisibleCount, setSidebarGalleryVisibleCount] = useState(6);
  const [sidebarGalleryAtEnd, setSidebarGalleryAtEnd] = useState(false);
  const [selectedSidebarGalleryImage, setSelectedSidebarGalleryImage] = useState<(typeof productGallery)[number] | null>(null);
  const [sidebarGalleryLightboxClosing, setSidebarGalleryLightboxClosing] = useState(false);

  const showTooltips = visualizationMode !== 2;

  const ledOnRef = useRef(true);
  const activeChapterRef = useRef('machine');
  const [activeChapterId, setActiveChapterId] = useState('machine');
  const [compassPosition, setCompassPosition] = useState(0);
  const [compassLayout, setCompassLayout] = useState({ radius: 2, step: 48, height: 260 });
  const [introSidebarCleared, setIntroSidebarCleared] = useState(false);
  const introSidebarClearedRef = useRef(false);
  const [isPhoneLayout, setIsPhoneLayout] = useState(false);
  const isPhoneLayoutRef = useRef(false);
  const [heroScrollHeightVh, setHeroScrollHeightVh] = useState(getHeroScrollHeightVh);

  useEffect(() => {
    sidebarLayoutModeRef.current = sidebarLayoutMode;
  }, [sidebarLayoutMode]);

  const closeSidebarGalleryLightbox = () => {
    if (!selectedSidebarGalleryImage || sidebarGalleryLightboxClosing) return;
    setSidebarGalleryLightboxClosing(true);
    if (sidebarGalleryCloseTimerRef.current !== null) {
      window.clearTimeout(sidebarGalleryCloseTimerRef.current);
    }
    sidebarGalleryCloseTimerRef.current = window.setTimeout(() => {
      setSelectedSidebarGalleryImage(null);
      setSidebarGalleryLightboxClosing(false);
      sidebarGalleryCloseTimerRef.current = null;
    }, 300);
  };

  useEffect(() => {
    if (!selectedSidebarGalleryImage) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') closeSidebarGalleryLightbox();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [selectedSidebarGalleryImage, sidebarGalleryLightboxClosing]);

  useEffect(() => () => {
    if (sidebarGalleryCloseTimerRef.current !== null) {
      window.clearTimeout(sidebarGalleryCloseTimerRef.current);
    }
  }, []);

  const selectVisualizationMode = (nextMode: ExplorerSourceMode) => {
    if (nextMode === 5) {
      setSidebarLayoutMode(5);
    } else if (sidebarLayoutModeRef.current === 5) {
      setSidebarLayoutMode(1);
    }
    if (nextMode === visualizationMode) return;
    loaderStartedAtRef.current = Date.now();
    setLoaderPhase('visible');
    setLoadState('loading');
    setTooltips([]);
    activeTooltipKeyRef.current = '';
    activeTooltipAnchorsRef.current = new Set();
    setVisualizationMode(nextMode);
  };

  const selectSidebarLayoutMode = (nextMode: SidebarLayoutMode) => {
    setSidebarLayoutMode(nextMode);
    if (nextMode === 5) {
      selectVisualizationMode(5);
    } else if (visualizationMode === 5) {
      selectVisualizationMode(1);
    }
  };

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
      isPhoneLayoutRef.current = isPhone;
      setIsPhoneLayout(isPhone);
      setHeroScrollHeightVh(getHeroScrollHeightVh());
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
      const timelineEndFrame = visualizationMode === 2
        ? ANNOTATED_VIDEO_FEATURE_START_FRAME
        : animationLastFrameRef.current;
      const timelineProgress = mapFrameToTimelineProgress(
        destination.frame,
        timelineEndFrame,
        visualizationMode === 3 ? 'responsive' : 'cinematic',
      );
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
    const columnsTrack = featureColumnsTrackRef.current;
    const sharedTravel = Math.max(
      featureLeftColumnRef.current?.scrollHeight ?? 0,
      featureRightColumnRef.current?.scrollHeight ?? 0,
    )
      + window.innerHeight * 0.28;
    const columnY = startY - featureProgress * sharedTravel;
    if (columnsTrack) columnsTrack.style.transform = `translate3d(0, ${columnY}px, 0)`;

    if (featureManyMoreRef.current) {
      const manyMoreReveal = THREE.MathUtils.smoothstep(featureProgress, 0, 0.028);
      featureManyMoreRef.current.style.opacity = String(manyMoreReveal);
      featureManyMoreRef.current.style.visibility = manyMoreReveal > 0.01 ? 'visible' : 'hidden';
      featureManyMoreRef.current.style.transform = `translate3d(-50%, ${(1 - manyMoreReveal) * -14}px, 0) scale(${0.96 + manyMoreReveal * 0.04})`;
    }
  };

  const syncAnimationScrollbar = (rawProgress: number) => {
    const thumb = animationScrollThumbRef.current;
    if (!thumb || mode !== 'hero') return;

    const animationProgress = clamp(rawProgress, 0, 1);
    const headerHeight = Number.parseFloat(
      document.documentElement.style.getPropertyValue('--site-header-height'),
    ) || 0;
    const thumbHeight = thumb.offsetHeight || 56;
    const topInset = headerHeight + 12;
    const travel = Math.max(window.innerHeight - topInset - thumbHeight - 12, 0);
    const isVisible = rawProgress < 0.9995;

    thumb.style.opacity = isVisible ? '1' : '0';
    thumb.style.pointerEvents = isVisible ? 'auto' : 'none';
    thumb.style.transform = `translate3d(0, ${topInset + animationProgress * travel}px, 0)`;
  };

  const stopProgrammaticHeroScroll = () => {
    if (featureScrollFrameRef.current !== null) {
      window.cancelAnimationFrame(featureScrollFrameRef.current);
      featureScrollFrameRef.current = null;
    }
    featureScrollTargetRef.current = null;
    featureScrollDirectionRef.current = 0;

    if (chapterScrollFrameRef.current !== null) {
      window.cancelAnimationFrame(chapterScrollFrameRef.current);
      chapterScrollFrameRef.current = null;
    }
  };

  const seekAnimationFromPointer = (clientY: number) => {
    const hero = scrollRef.current;
    const thumb = animationScrollThumbRef.current;
    if (!hero || !thumb) return;

    const headerHeight = Number.parseFloat(
      document.documentElement.style.getPropertyValue('--site-header-height'),
    ) || 0;
    const thumbHeight = thumb.offsetHeight || 56;
    const topInset = headerHeight + 12;
    const travel = Math.max(window.innerHeight - topInset - thumbHeight - 12, 1);
    const animationProgress = clamp((clientY - topInset - thumbHeight / 2) / travel, 0, 1);
    const heroScrollDistance = Math.max(hero.offsetHeight - window.innerHeight, 1);
    window.scrollTo(0, hero.offsetTop + animationProgress * heroScrollDistance);
  };

  const handleAnimationThumbPointerDown = (event: ReactPointerEvent<HTMLButtonElement>) => {
    event.preventDefault();
    stopProgrammaticHeroScroll();
    event.currentTarget.setPointerCapture(event.pointerId);
    seekAnimationFromPointer(event.clientY);
  };

  const handleAnimationThumbPointerMove = (event: ReactPointerEvent<HTMLButtonElement>) => {
    if (!event.currentTarget.hasPointerCapture(event.pointerId)) return;
    stopProgrammaticHeroScroll();
    seekAnimationFromPointer(event.clientY);
  };

  const handleAnimationThumbPointerUp = (event: ReactPointerEvent<HTMLButtonElement>) => {
    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId);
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
          syncAnimationScrollbar(progress);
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
      const multiplier = visualizationMode === 3
        ? event.deltaY > 0
          ? THREE.MathUtils.lerp(0.95, 1.7, handoffBlend)
          : 2.6
        : event.deltaY > 0
          ? THREE.MathUtils.lerp(0.65, 1.35, handoffBlend)
          : 2.35;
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
  }, [mode, visualizationMode]);

  useEffect(() => {
    if (visualizationMode === 2) return;
    const mount = mountRef.current;
    if (!mount) return;

    const activeModelUrl = getModelUrl(visualizationMode);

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

    let renderQuality = getSourceRenderQualityProfile(
      mount.clientWidth,
      mount.clientHeight,
      visualizationMode,
    );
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
    renderer.shadowMap.type = THREE.PCFShadowMap;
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
    MeshoptDecoder.useWorkers(Math.min(4, Math.max(2, Math.floor((navigator.hardwareConcurrency || 4) / 2))));
    loader.setMeshoptDecoder(MeshoptDecoder);
    const mouse = new THREE.Vector2();
    let frame = 0;
    let mixer: THREE.AnimationMixer | null = null;
    let cameraMixer: THREE.AnimationMixer | null = null;
    let cameraDriverClip: THREE.AnimationClip | null = null;
    let cameraDriverData: CameraAnimationData | null = null;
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
    let mobileFocusShiftX = 0;
    let mobileFocusShiftY = 0;
    const mobileFocusFromNdc = new THREE.Vector2();
    const mobileFocusToNdc = new THREE.Vector2();
    const mobileFocusNdc = new THREE.Vector2();
    const mobileFocusWorldPosition = new THREE.Vector3();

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
          ledLightRef.current.intensity = visualizationMode === 3 || visualizationMode === 4 ? 0 : 0.45;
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

      const nextQuality = getSourceRenderQualityProfile(
        mount.clientWidth,
        mount.clientHeight,
        visualizationMode,
      );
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

    const handleModelLoaded = (gltf: GLTF) => {
        if (disposed) return;

        const root = gltf.scene;
        sceneRootRef.current = root;
        scene.add(root);
        if (cameraDriverData) {
          Object.entries(cameraDriverData.anchors).forEach(([name, position]) => {
            if (getObjectByBlenderName(root, name)) return;
            const anchor = new THREE.Object3D();
            anchor.name = name;
            anchor.position.fromArray(position);
            root.add(anchor);
          });
        }

        const modelBounds = new THREE.Box3().setFromObject(findMachineRoot(root) ?? root);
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

        if (!hasExportedCamera && exportedCamera?.isCamera) {
          animationCamera = exportedCamera;
          cameraRef.current = exportedCamera;
          hasExportedCamera = true;
          if (exportedCamera instanceof THREE.PerspectiveCamera) {
            exportedCamera.aspect = mount.clientWidth / mount.clientHeight;
            exportedCamera.updateProjectionMatrix();
          }
        } else if (!hasExportedCamera && (!cameraDriver || !lookTarget)) {
          animationCamera = fallbackCamera;
          fitFallbackCamera(root);
        }

        const playableAnimations = gltf.animations.filter((clip) => animationClipTargetsScene(clip, root));
        const timelineAnimations = cameraDriverClip
          ? [cameraDriverClip, ...playableAnimations]
          : playableAnimations;

        if (timelineAnimations.length) {
          animationDurationRef.current = Math.max(...timelineAnimations.map((clip) => clip.duration));
          tooltipHoldsRef.current = buildTooltipHolds(timelineAnimations);
          animationLastFrameRef.current = Math.max(
            (findAnimationTrack(timelineAnimations, 'CameraAction', 'Camera', 'position')?.times.length ?? 391) - 1,
            1,
          );
        }

        if (playableAnimations.length) {
          mixer = new THREE.AnimationMixer(root);
          playableAnimations.forEach((clip) => {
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
            if (light instanceof THREE.PointLight) {
              light.intensity = Math.min(light.intensity, 1800);
            }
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

        studioMatcapTexture = createStudioMatcapTexture();

        root.traverse((object) => {
          if (object instanceof THREE.Mesh) {
            object.castShadow = true;
            object.receiveShadow = true;
            if (isMachineMesh(object) && studioMatcapTexture) {
              applyFallbackMatcap(object, studioMatcapTexture);
            } else {
              prepareImportedMesh(
                object,
                isMatteEnvironmentMesh(object, visualizationMode),
              );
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

        const restoredProgress = scrollProgressRef.current;
        const restoredTimelineProgress = mode === 'hero'
          ? clamp(
              (restoredProgress - INTRO_SCROLL_FRACTION) / (ANIMATION_SCROLL_END - INTRO_SCROLL_FRACTION),
              0,
              1,
            )
          : restoredProgress;
        const restoredFrame = mapTimelineProgressToFrame(
          restoredTimelineProgress,
          animationLastFrameRef.current,
          visualizationMode === 3 ? 'responsive' : 'cinematic',
        );
        const restoredAnimationTime = animationDurationRef.current * (restoredFrame / animationLastFrameRef.current);
        smoothedAnimationTimeRef.current = restoredAnimationTime;
        mixer?.setTime(restoredAnimationTime);
        cameraMixer?.setTime(restoredAnimationTime);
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
    };

    const handleModelError = () => {
      if (!disposed) setLoadState('error');
    };

    const installCameraDriver = (data: CameraAnimationData) => {
      cameraDriverData = data;
      const driver = createCameraDriver(data, mount.clientWidth / mount.clientHeight);
      animationCamera = driver.camera;
      cameraRef.current = driver.camera;
      cameraDriverClip = driver.clip;
      hasExportedCamera = true;
      scene.add(driver.camera);
      cameraMixer = new THREE.AnimationMixer(driver.camera);
      cameraMixer.clipAction(driver.clip).reset().play();
      cameraMixer.setTime(0);
    };

    const loadPrimaryModel = async () => {
      try {
        const [gltf, cameraResponse] = await Promise.all([
          loader.loadAsync(activeModelUrl),
          fetch(CAMERA_ANIMATION_URL),
        ]);
        if (!cameraResponse.ok) throw new Error('Camera animation could not be loaded.');
        const cameraData = await cameraResponse.json() as CameraAnimationData;
        if (disposed) return;
        installCameraDriver(cameraData);
        handleModelLoaded(gltf);
      } catch {
        const fallbackUrl = activeModelUrl === FALLBACK_MODEL_URL ? MODEL_URL : FALLBACK_MODEL_URL;
        loader.load(fallbackUrl, handleModelLoaded, undefined, handleModelError);
      }
    };

    void loadPrimaryModel();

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
      const sidebarIsCleared = smoothedIntroProgressRef.current >= 0.995;
      if (sidebarIsCleared !== introSidebarClearedRef.current) {
        introSidebarClearedRef.current = sidebarIsCleared;
        setIntroSidebarCleared(sidebarIsCleared);
      }
      if (introPanelRef.current) {
        introPanelRef.current.style.transform = `translate3d(${-102 * smoothedIntroProgressRef.current}%, 0, 0)`;
      }
      if (mobileHeroCopyRef.current) {
        const copyExit = THREE.MathUtils.smoothstep(smoothedIntroProgressRef.current, 0.08, 0.88);
        mobileHeroCopyRef.current.style.opacity = String(1 - copyExit);
        mobileHeroCopyRef.current.style.transform = `translate3d(0, ${-12 * copyExit}px, 0)`;
        mobileHeroCopyRef.current.style.visibility = copyExit > 0.995 ? 'hidden' : 'visible';
      }
      if (immersiveTitleRef.current) {
        const titleExit = THREE.MathUtils.smoothstep(smoothedIntroProgressRef.current, 0.04, 0.88);
        immersiveTitleRef.current.style.opacity = String(1 - titleExit);
        immersiveTitleRef.current.style.transform = `translate3d(0, ${-18 * titleExit}px, 0) scale(${1 + titleExit * 0.018})`;
        immersiveTitleRef.current.style.filter = `blur(${titleExit * 5}px)`;
        immersiveTitleRef.current.style.visibility = titleExit > 0.995 ? 'hidden' : 'visible';
      }
      if (compassRef.current) {
        const exitProgress = THREE.MathUtils.smoothstep(
          rawScrollProgress,
          ANIMATION_SCROLL_END,
          ANIMATION_SCROLL_END + 0.025,
        );
        const compassIsDocked = sidebarLayoutModeRef.current === 3 && !sidebarIsCleared;
        const mobileCompassTop = sidebarIsCleared ? '16%' : '28%';
        compassRef.current.style.top = compassIsDocked ? '62%' : isPhoneLayoutRef.current ? mobileCompassTop : '50%';
        compassRef.current.style.transform = compassIsDocked
          ? `translate3d(${-112 * exitProgress}%, 0, 0)`
          : `translate3d(${-112 * exitProgress}%, -50%, 0)`;
      }
      if (mountRef.current) {
        const remainingPanelWidth = (introPanelRef.current?.offsetWidth ?? 0) * (1 - smoothedIntroProgressRef.current);
        const visibleHeaderHeight = Number.parseFloat(
          document.documentElement.style.getPropertyValue('--site-header-height'),
        ) || 0;
        const stageTopOffset = sidebarLayoutModeRef.current === 5 ? 0 : visibleHeaderHeight;
        const stageTransform = `translate3d(${remainingPanelWidth / 2}px, ${stageTopOffset}px, 0)`;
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
      const targetFrame = mapTimelineProgressToFrame(
        timelineProgress,
        animationLastFrameRef.current,
        visualizationMode === 3 ? 'responsive' : 'cinematic',
      );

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
        visualizationMode === 3 ? 14 : 9,
        delta,
      );
      const animationTime = smoothedAnimationTimeRef.current;
      if (mixer && animationDurationRef.current > 0) {
        mixer.setTime(animationTime);
      }
      if (cameraMixer && animationDurationRef.current > 0) {
        cameraMixer.setTime(animationTime);
      }
      cameraRef.current = animationCamera;
      updateCameraFromBlenderAnimation();

      let renderCamera = animationCamera;
      if (
        mode === 'hero' &&
        (visualizationMode === 1 || visualizationMode === 5) &&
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
      }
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

      if (renderCamera instanceof THREE.PerspectiveCamera) {
        renderCamera.updateProjectionMatrix();
        const immersiveHeaderOffset = Number.parseFloat(
          document.documentElement.style.getPropertyValue('--site-header-height'),
        ) || 0;
        const immersiveCameraOffset = mode === 'hero' && sidebarLayoutModeRef.current === 5
          ? (immersiveHeaderOffset + clamp(mount.clientHeight * 0.07, 50, 86)) * (1 - smoothedIntroProgressRef.current)
          : 0;
        if (immersiveCameraOffset > 0.01) {
          renderCamera.projectionMatrix.elements[9] += (immersiveCameraOffset * 2) / Math.max(mount.clientHeight, 1);
          renderCamera.projectionMatrixInverse.copy(renderCamera.projectionMatrix).invert();
        }

        let targetFocusShiftX = 0;
        let targetFocusShiftY = 0;
        const focusPlan = mode === 'hero' && isPhoneLayoutRef.current && featureProgress < 0.001
          ? getMobileFocusPlan(tooltipHoldsRef.current, animationTime)
          : null;
        if (focusPlan) {
          scene.updateMatrixWorld(true);
          renderCamera.updateMatrixWorld(true);

          const projectAnchorToNdc = (anchorName: string | null, target: THREE.Vector2) => {
            target.set(0, 0);
            if (!anchorName) return;

            const anchor = getObjectByBlenderName(sceneRootRef.current ?? scene, anchorName);
            if (!anchor) return;

            objectWorldPosition(anchor, mobileFocusWorldPosition).project(renderCamera);
            target.set(mobileFocusWorldPosition.x, mobileFocusWorldPosition.y - 0.08);
          };

          projectAnchorToNdc(focusPlan.fromAnchor, mobileFocusFromNdc);
          projectAnchorToNdc(focusPlan.toAnchor, mobileFocusToNdc);
          mobileFocusNdc.lerpVectors(mobileFocusFromNdc, mobileFocusToNdc, focusPlan.mix);
          targetFocusShiftX = clamp(mobileFocusNdc.x, -0.82, 0.82);
          targetFocusShiftY = clamp(mobileFocusNdc.y, -0.72, 0.72);
        }
        mobileFocusShiftX = THREE.MathUtils.damp(mobileFocusShiftX, targetFocusShiftX, 10.5, delta);
        mobileFocusShiftY = THREE.MathUtils.damp(mobileFocusShiftY, targetFocusShiftY, 10.5, delta);
        if (Math.abs(mobileFocusShiftX) > 0.0001 || Math.abs(mobileFocusShiftY) > 0.0001) {
          renderCamera.projectionMatrix.elements[8] += mobileFocusShiftX;
          renderCamera.projectionMatrix.elements[9] += mobileFocusShiftY;
          renderCamera.projectionMatrixInverse.copy(renderCamera.projectionMatrix).invert();
        }
      }

      if (performance.now() - lastOverlayUpdate > 70) {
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
      mixer?.stopAllAction();
      cameraMixer?.stopAllAction();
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
  }, [visualizationMode]);

  useEffect(() => {
    if (visualizationMode !== 2) return;
    const video = videoRef.current;
    const stage = videoStageRef.current;
    if (!video || !stage) return;

    let frame = 0;
    let lastTick = performance.now();
    let lastSeekAt = 0;
    let featureIntervalActive = mode === 'hero'
      && scrollProgressRef.current >= ANIMATION_SCROLL_END;
    const initialFrame = mode === 'hero'
      ? mapHeroProgressToVideoFrame(scrollProgressRef.current)
      : mapTimelineProgressToFrame(scrollProgressRef.current, ANNOTATED_VIDEO_FEATURE_START_FRAME);
    smoothedVideoFrameRef.current = initialFrame;
    lastVideoFrameRef.current = -1;
    video.pause();

    const animateVideo = (now: number) => {
      frame = window.requestAnimationFrame(animateVideo);
      const delta = Math.min((now - lastTick) / 1000, 0.05);
      lastTick = now;
      const rawScrollProgress = scrollProgressRef.current;
      const introTarget = mode === 'hero'
        ? clamp(rawScrollProgress / INTRO_SCROLL_FRACTION, 0, 1)
        : 1;
      smoothedIntroProgressRef.current = THREE.MathUtils.damp(
        smoothedIntroProgressRef.current,
        introTarget,
        12,
        delta,
      );

      const sidebarIsCleared = smoothedIntroProgressRef.current >= 0.995;
      if (sidebarIsCleared !== introSidebarClearedRef.current) {
        introSidebarClearedRef.current = sidebarIsCleared;
        setIntroSidebarCleared(sidebarIsCleared);
      }

      if (introPanelRef.current) {
        introPanelRef.current.style.transform = `translate3d(${-102 * smoothedIntroProgressRef.current}%, 0, 0)`;
      }
      if (mobileHeroCopyRef.current) {
        const copyExit = THREE.MathUtils.smoothstep(smoothedIntroProgressRef.current, 0.08, 0.88);
        mobileHeroCopyRef.current.style.opacity = String(1 - copyExit);
        mobileHeroCopyRef.current.style.transform = `translate3d(0, ${-12 * copyExit}px, 0)`;
        mobileHeroCopyRef.current.style.visibility = copyExit > 0.995 ? 'hidden' : 'visible';
      }
      if (compassRef.current) {
        const exitProgress = THREE.MathUtils.smoothstep(
          rawScrollProgress,
          ANIMATION_SCROLL_END,
          ANIMATION_SCROLL_END + 0.025,
        );
        const compassIsDocked = sidebarLayoutModeRef.current === 3 && !sidebarIsCleared;
        const mobileCompassTop = sidebarIsCleared ? '16%' : '28%';
        compassRef.current.style.top = compassIsDocked ? '62%' : isPhoneLayoutRef.current ? mobileCompassTop : '50%';
        compassRef.current.style.transform = compassIsDocked
          ? `translate3d(${-112 * exitProgress}%, 0, 0)`
          : `translate3d(${-112 * exitProgress}%, -50%, 0)`;
      }

      const remainingPanelWidth = (introPanelRef.current?.offsetWidth ?? 0)
        * (1 - smoothedIntroProgressRef.current);
      const visibleHeaderHeight = Number.parseFloat(
        document.documentElement.style.getPropertyValue('--site-header-height'),
      ) || 0;
      const stageTransform = `translate3d(${remainingPanelWidth / 2}px, ${visibleHeaderHeight}px, 0)`;
      stage.style.transform = stageTransform;
      if (loaderAreaRef.current) loaderAreaRef.current.style.transform = stageTransform;

      const targetFrame = mode === 'hero'
        ? mapHeroProgressToVideoFrame(rawScrollProgress)
        : mapTimelineProgressToFrame(rawScrollProgress, ANNOTATED_VIDEO_FEATURE_START_FRAME);
      const nextFeatureIntervalActive = mode === 'hero'
        && rawScrollProgress >= ANIMATION_SCROLL_END;
      const crossedFeatureBoundary = nextFeatureIntervalActive !== featureIntervalActive;
      if (nextFeatureIntervalActive || crossedFeatureBoundary) {
        smoothedVideoFrameRef.current = targetFrame;
      } else {
        smoothedVideoFrameRef.current = THREE.MathUtils.damp(
          smoothedVideoFrameRef.current,
          targetFrame,
          6.5,
          delta,
        );
      }
      featureIntervalActive = nextFeatureIntervalActive;

      if (
        video.readyState >= HTMLMediaElement.HAVE_METADATA
        && video.duration > 0
        && (!video.seeking || crossedFeatureBoundary || rawScrollProgress >= 0.999)
        && now - lastSeekAt >= 40
      ) {
        const nextFrame = Math.round(smoothedVideoFrameRef.current);
        if (nextFrame !== lastVideoFrameRef.current) {
          lastVideoFrameRef.current = nextFrame;
          lastSeekAt = now;
          video.currentTime = Math.min(
            (nextFrame / ANNOTATED_VIDEO_TOTAL_FRAMES) * video.duration,
            Math.max(video.duration - 0.001, 0),
          );
        }
      }
    };

    frame = window.requestAnimationFrame(animateVideo);
    return () => window.cancelAnimationFrame(frame);
  }, [mode, visualizationMode]);

  const activeCompassIndex = Math.max(
    compassDestinations.findIndex((destination) => destination.id === activeChapterId),
    0,
  );
  const sidebarCompassDocked = !isPhoneLayout && sidebarLayoutMode === 3 && !introSidebarCleared;
  const visibleCompassRadius = isPhoneLayout && introSidebarCleared
    ? Math.min(compassLayout.radius, 1)
    : sidebarCompassDocked
    ? Math.min(compassLayout.radius, 2)
    : compassLayout.radius;
  const compassCapacity = Math.min(compassDestinations.length, visibleCompassRadius * 2 + 1);
  const compassWindowStart = clamp(
    activeCompassIndex - visibleCompassRadius,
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
  const sidebarGalleryImages = productGallery.slice(0, sidebarGalleryVisibleCount);
  const sidebarGalleryHasMore = sidebarGalleryVisibleCount < productGallery.length;

  return (
    <div
      ref={scrollRef}
      data-machine-explorer={mode}
      className={`${mode === 'overlay'
        ? 'fixed inset-0 z-50 overflow-y-auto overscroll-contain'
        : 'relative z-0'} bg-[#0f0e0d] text-white transition-opacity duration-300 ${
        isClosing ? 'opacity-0' : 'opacity-100'
      }`}
      style={mode === 'hero' ? { height: `${heroScrollHeightVh}vh` } : undefined}
    >
      <div className={mode === 'overlay' ? 'relative h-[560vh]' : 'contents'}>
        <div className="sticky top-0 h-screen overflow-hidden">
      {visualizationMode !== 2 ? (
        <div ref={mountRef} className="absolute inset-0 will-change-transform" />
      ) : (
        <div ref={videoStageRef} className="absolute inset-0 bg-black will-change-transform">
          <video
            ref={videoRef}
            src={ANNOTATED_VIDEO_URL}
            className="h-full w-full object-cover"
            muted
            playsInline
            preload="auto"
            onLoadedData={(event) => {
              event.currentTarget.pause();
              setLoadState('ready');
            }}
            onError={() => setLoadState('error')}
            aria-label="Annotated DE1PRO machine tour"
          />
        </div>
      )}
      {visualizationMode !== 2 && visualizationMode !== 5 && (
        <div className="pointer-events-none absolute inset-0 bg-[linear-gradient(180deg,rgba(10,9,8,0.08),rgba(10,9,8,0.34))]" />
      )}

      {mode === 'hero' && sidebarLayoutMode !== 5 ? (
        <div
          ref={introPanelRef}
          className="absolute inset-y-0 left-0 z-30 hidden w-[25%] border-r border-[#d8d3c8] bg-[#f4f2ed] text-[#1c1a18] shadow-[24px_0_60px_rgba(0,0,0,0.2)] will-change-transform sm:block"
        >
          <div className="h-full px-5 pb-6 pt-24 sm:px-8 sm:pb-8 sm:pt-28 lg:px-10">
            <header>
              <p className="sr-only">Decent Espresso</p>
              <h1 className="hero-machine-title mt-8 text-[46px] leading-none text-[#171514] sm:text-[58px] lg:text-[70px]">DE1PRO</h1>
              <p className="mt-3 max-w-sm text-xs leading-5 text-[#5f5a54] sm:text-sm sm:leading-6 lg:text-base">
                Precision espresso, shaped by pressure, temperature, and flow.
              </p>
            </header>

            {sidebarLayoutMode !== 1 && (
              <section
                key={sidebarLayoutMode}
                className={`hero-sidebar-gallery absolute left-5 right-5 z-[45] sm:left-8 sm:right-8 lg:left-10 lg:right-10 ${
                  sidebarLayoutMode === 2
                    ? 'bottom-[9%] top-[clamp(250px,28vh,340px)]'
                    : 'bottom-[40%] top-[clamp(250px,28vh,340px)]'
                }`}
                aria-label="DE1PRO gallery preview"
              >
                <div className="hero-sidebar-gallery-viewport relative h-full overflow-hidden">
                  <div
                    ref={sidebarGalleryScrollRef}
                    className={`hero-sidebar-gallery-scroll h-full pr-0.5 [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden ${
                      sidebarGalleryHasMore ? 'overflow-hidden' : 'overflow-y-auto'
                    }`}
                    onScroll={(event) => {
                      const element = event.currentTarget;
                      setSidebarGalleryAtEnd(element.scrollTop + element.clientHeight >= element.scrollHeight - 2);
                    }}
                  >
                    <div className="hero-sidebar-gallery-grid">
                  {sidebarGalleryImages.map((image, index) => (
                    <figure
                      key={image.src}
                      className="overflow-hidden rounded-md bg-black/[0.04] shadow-[0_5px_16px_rgba(25,22,18,0.07)]"
                    >
                      <button
                        type="button"
                        onClick={() => {
                          setSidebarGalleryLightboxClosing(false);
                          setSelectedSidebarGalleryImage(image);
                        }}
                        className="block w-full cursor-zoom-in overflow-hidden rounded-[inherit] text-left focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-black"
                        aria-label={`Open ${image.alt}`}
                      >
                        <img
                          src={image.src}
                          alt={image.alt}
                          className="block h-auto w-full"
                          loading={index < 2 ? 'eager' : 'lazy'}
                        />
                      </button>
                    </figure>
                  ))}
                    </div>
                  </div>
                  <div
                    className={`hero-sidebar-gallery-mist pointer-events-none absolute inset-x-0 bottom-0 min-h-16 transition-opacity duration-300 ${
                      sidebarLayoutMode === 2 ? 'h-[42%]' : 'h-[30%]'
                    } ${
                      !sidebarGalleryHasMore && sidebarGalleryAtEnd ? 'opacity-0' : 'opacity-100'
                    }`}
                    aria-hidden="true"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      if (!sidebarGalleryHasMore) return;
                      setSidebarGalleryVisibleCount(productGallery.length);
                      setSidebarGalleryAtEnd(false);
                    }}
                    disabled={!sidebarGalleryHasMore}
                    className="absolute bottom-2 left-1/2 z-10 h-7 -translate-x-1/2 whitespace-nowrap rounded-full border border-black/12 bg-white/92 px-4 text-[10px] font-semibold text-black/58 shadow-sm backdrop-blur-md transition-colors hover:border-black/25 hover:text-black disabled:cursor-default disabled:text-black/36"
                  >
                    {sidebarGalleryHasMore ? 'Load more' : 'All images'}
                  </button>
                </div>
              </section>
            )}

            <div
              className="absolute bottom-4 left-1/2 z-10 flex -translate-x-1/2 items-center gap-px rounded-full border border-black/10 bg-white/78 p-0.5 text-[9px] font-semibold text-black/45 shadow-sm backdrop-blur-md"
            >
              <input
                type="range"
                min="0"
                max="3"
                step="1"
                value={([1, 2, 3, 5] as SidebarLayoutMode[]).indexOf(sidebarLayoutMode)}
                onChange={(event) => selectSidebarLayoutMode(([1, 2, 3, 5] as SidebarLayoutMode[])[Number(event.currentTarget.value)])}
                className="absolute inset-x-0 -inset-y-3 z-10 h-11 w-full cursor-pointer opacity-0"
                aria-label="Hero sidebar layout"
                aria-valuetext={`Layout ${sidebarLayoutMode}`}
              />
              {([1, 2, 3, 5] as SidebarLayoutMode[]).map((layoutMode) => (
                <span
                  key={layoutMode}
                  className={`grid h-5 w-5 place-items-center rounded-full transition-colors duration-200 ${
                    sidebarLayoutMode === layoutMode
                      ? 'bg-black text-white'
                      : ''
                  }`}
                  aria-hidden="true"
                >
                  {layoutMode}
                </span>
              ))}
            </div>
          </div>
        </div>
      ) : mode === 'overlay' ? (
        <div className="pointer-events-none absolute left-6 top-6 z-20 max-w-md">
          <p className="text-xs uppercase tracking-[0.42em] text-white/[0.46]">Decent Espresso</p>
          <h1 className="hero-machine-title mt-3 text-4xl text-white sm:text-6xl">DE1PRO</h1>
        </div>
      ) : null}

      {mode === 'hero' && sidebarLayoutMode !== 5 && (
        <div
          ref={mobileHeroCopyRef}
          className="pointer-events-none absolute left-4 top-[calc(var(--site-header-height,0px)+1rem)] z-30 max-w-[17rem] text-white [mix-blend-mode:difference] sm:hidden"
        >
          <p className="text-[9px] font-semibold uppercase tracking-[0.24em]">Decent Espresso</p>
          <h1 className="hero-machine-title mt-1.5 text-[2.3rem] leading-none">DE1PRO</h1>
          <p className="mt-2 max-w-[15rem] text-[11px] leading-[1.45] text-white/78">
            Precision espresso, shaped by pressure, temperature, and flow.
          </p>
        </div>
      )}

      {mode === 'hero' && sidebarLayoutMode === 5 && (
        <div
          ref={immersiveTitleRef}
          className="pointer-events-none absolute inset-x-0 top-[clamp(66px,5.5vh,88px)] z-[15] h-[clamp(145px,18vh,220px)] origin-top [mix-blend-mode:difference] will-change-[transform,opacity,filter]"
          aria-label="DE1 Pro"
        >
          <svg
            viewBox="0 0 1200 220"
            className="h-full w-full overflow-visible"
            role="img"
            aria-hidden="true"
          >
            <defs>
              <path id="de1-title-arc" d="M 220 108 Q 600 42 980 108" />
            </defs>
            <text
              fill="white"
              fontFamily="TXT Groovy Smooth, Bahnschrift, Helvetica Neue, Arial, sans-serif"
              fontSize="86"
              fontWeight="400"
              letterSpacing="1"
            >
              <textPath href="#de1-title-arc" startOffset="50%" textAnchor="middle">
                de1pro
              </textPath>
            </text>
          </svg>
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
            ref={featureColumnsTrackRef}
            className="absolute inset-x-0 top-0 flex items-start justify-between px-[3vw] will-change-transform sm:px-[5vw] lg:px-[7vw]"
          >
          <div
            ref={featureLeftColumnRef}
            className="w-[31vw] max-w-[390px] sm:w-[27vw] lg:w-[24vw]"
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
            className="w-[31vw] max-w-[390px] sm:w-[27vw] lg:w-[24vw]"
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
          </div>
        </section>
      )}

      {mode === 'hero' && sidebarLayoutMode !== 2 && (
        <div
          ref={compassRef}
          onWheel={handleCompassWheel}
          className={`pointer-events-none absolute left-0 z-40 w-[58vw] overscroll-contain pr-2 transition-[top,transform,opacity] duration-500 will-change-transform sm:w-[min(76vw,280px)] sm:pr-4 xl:w-[320px] 2xl:w-[360px] ${
            !isPhoneLayout && !introSidebarCleared && sidebarLayoutMode !== 5
              ? 'text-[#24211e] [mix-blend-mode:normal]'
              : 'text-white [mix-blend-mode:difference]'
          } ${
            sidebarCompassDocked
              ? 'bottom-[50px] top-[62%] overflow-hidden'
              : isPhoneLayout
                ? introSidebarCleared ? 'top-[16%]' : 'top-[28%]'
                : 'top-1/2'
          } ${
            tooltips.some((tooltip) => tooltip.visible) ? 'pointer-events-none opacity-100 sm:pointer-events-auto' : ''
          }`}
          style={sidebarCompassDocked ? undefined : { height: compassLayout.height }}
          aria-label="Site navigation compass"
        >
          <nav className="relative h-full" aria-label="Machine tour and feature destinations">
            {visibleCompassTicks.map((tickPosition) => {
              const distance = Math.abs(tickPosition - compassPosition);
              return (
                <span
                  key={tickPosition}
                  className={`pointer-events-none absolute left-0 block h-px bg-current will-change-transform ${
                    sidebarCompassDocked ? 'top-0' : 'top-1/2'
                  }`}
                  style={{
                    width: distance > 1 ? 20 : 31,
                    opacity: distance > 1.5 ? 0.14 : distance > 0.7 ? 0.2 : 0.27,
                    transform: sidebarCompassDocked
                      ? `translateY(${4 + (tickPosition - compassPosition) * compassLayout.step}px)`
                      : `translateY(calc(-50% + ${(tickPosition - compassPosition) * compassLayout.step}px))`,
                  }}
                  aria-hidden="true"
                />
              );
            })}

            {visibleCompassLines.map(({ destination, destinationIndex }) => {
              const progressDistance = Math.min(Math.abs(destinationIndex - compassPosition), visibleCompassRadius + 0.7);
              const fillWidth = progressDistance <= 1
                ? 64 - progressDistance * 20
                : Math.max(18, 44 - (progressDistance - 1) * 19);
              const lineOpacity = progressDistance <= 1
                ? 1 - progressDistance * 0.38
                : Math.max(0.18, 0.62 - (progressDistance - 1) * 0.3);
              return (
                <span
                  key={`${destination.id}-line`}
                  className={`pointer-events-none absolute left-0 block h-px bg-current will-change-[transform,width,opacity] ${
                    sidebarCompassDocked ? 'top-0' : 'top-1/2'
                  }`}
                  style={{
                    width: fillWidth,
                    opacity: lineOpacity,
                    transform: sidebarCompassDocked
                      ? `translateY(${4 + (destinationIndex - compassPosition) * compassLayout.step}px)`
                      : `translateY(calc(-50% + ${(destinationIndex - compassPosition) * compassLayout.step}px))`,
                  }}
                  aria-hidden="true"
                />
              );
            })}

            {compassWindow.map(({ destination, destinationIndex, offset }) => {
              const progressDistance = Math.min(Math.abs(destinationIndex - compassPosition), visibleCompassRadius);
              const itemOpacity = THREE.MathUtils.lerp(
                1,
                0.72,
                clamp(progressDistance / Math.max(visibleCompassRadius, 1), 0, 1),
              );
              const isActive = offset === 0;
              return (
                <button
                  key={destination.id}
                  type="button"
                  onClick={() => handleCompassDestination(destination)}
                  aria-current={isActive ? 'location' : undefined}
                  className={`group pointer-events-auto absolute left-0 flex h-8 w-full items-center pl-[66px] text-left transition-[transform,opacity] duration-500 ease-[cubic-bezier(0.22,1.45,0.36,1)] focus:outline-none sm:pl-[76px] 2xl:pl-[84px] ${
                    sidebarCompassDocked ? 'top-0' : 'top-1/2'
                  }`}
                  style={{
                    opacity: itemOpacity,
                    transform: sidebarCompassDocked
                      ? `translateY(${4 + offset * compassLayout.step}px)`
                      : `translateY(calc(-50% + ${offset * compassLayout.step}px))`,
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

      {mode === 'hero' && (
        <button
          ref={animationScrollThumbRef}
          type="button"
          onPointerDown={handleAnimationThumbPointerDown}
          onPointerMove={handleAnimationThumbPointerMove}
          onPointerUp={handleAnimationThumbPointerUp}
          onPointerCancel={handleAnimationThumbPointerUp}
          className="absolute right-1 top-0 z-[55] h-14 w-[5px] touch-none rounded-full bg-white/90 opacity-0 shadow-[0_0_0_1px_rgba(0,0,0,0.12)] transition-[width,opacity] duration-200 hover:w-[7px] focus-visible:w-[7px] focus-visible:outline-none [mix-blend-mode:difference]"
          aria-label="Scrub through the machine animation"
        />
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

      {mode === 'hero' && (
        <div
          className={`absolute z-50 flex items-center gap-px rounded-full border border-white/25 bg-black/55 p-0.5 text-[9px] font-medium text-white/55 shadow-sm backdrop-blur-md ${
            isPhoneLayout
              ? introSidebarCleared
                ? 'bottom-2 right-2'
                : 'right-2 top-1/2 -translate-y-1/2 flex-col'
              : 'bottom-2 left-1/2 -translate-x-1/2'
          }`}
        >
          <input
            type="range"
            min="1"
            max="5"
            step="1"
            value={visualizationMode}
            onChange={(event) => selectVisualizationMode(Number(event.currentTarget.value) as ExplorerSourceMode)}
            className={`absolute z-10 cursor-pointer opacity-0 ${
              isPhoneLayout && !introSidebarCleared
                ? 'inset-y-0 -inset-x-3 h-full w-11 [writing-mode:vertical-lr]'
                : 'inset-x-0 -inset-y-3 h-11 w-full'
            }`}
            aria-label="Machine tour source"
            aria-valuetext={`Version ${visualizationMode}`}
          />
          {([1, 2, 3, 4, 5] as ExplorerSourceMode[]).map((sourceMode) => (
            <span
              key={sourceMode}
              className={`grid h-5 w-5 place-items-center rounded-full transition-colors duration-200 ${
                visualizationMode === sourceMode ? 'bg-white text-black' : ''
              }`}
              aria-hidden="true"
            >
              {sourceMode}
            </span>
          ))}
        </div>
      )}

      {loadState !== 'error' && loaderPhase !== 'hidden' && (
        <div
          ref={loaderAreaRef}
          className={`simple-loader ${mode === 'hero' ? 'model-loader-stage' : ''} pointer-events-none absolute inset-0 z-20 grid place-items-center bg-white will-change-transform ${
            loaderPhase === 'exiting' ? 'is-exiting' : ''
          }`}
          role="status"
          aria-live="polite"
          aria-label="Loading interactive espresso machine"
        >
          <p className="simple-loading-copy text-sm font-medium tracking-[0.04em] text-black/65">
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
            <p className="text-sm font-medium text-white/90">The machine tour could not be loaded.</p>
            <p className="mt-2 text-xs text-white/45">
              Check that {visualizationMode === 2 ? ANNOTATED_VIDEO_URL : getModelUrl(visualizationMode)} is available, then refresh the page.
            </p>
          </div>
        </div>
      )}

      {showTooltips && (
        <>
          <svg className="pointer-events-none absolute inset-0 z-20 hidden h-full w-full sm:block" aria-hidden="true">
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

          <div className="pointer-events-none absolute inset-0 z-30 hidden sm:block">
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

          <div className="pointer-events-none absolute inset-0 z-30 sm:hidden">
            {tooltips
              .filter((tooltip) => tooltip.visible)
              .map((tooltip) => (
                <div
                  key={`${tooltip.anchorName}-mobile-marker`}
                  className="mobile-tooltip-marker absolute grid h-7 w-7 -translate-x-1/2 -translate-y-1/2 rotate-45 place-items-center border border-white bg-black/80 text-white shadow-[0_4px_18px_rgba(0,0,0,0.38)] backdrop-blur-md"
                  style={{
                    left: `clamp(18px, ${tooltip.anchorX}px, calc(100% - 18px))`,
                    top: `clamp(86px, ${tooltip.anchorY}px, calc(100% - 190px))`,
                  }}
                  aria-hidden="true"
                >
                  <span className="-rotate-45 text-[12px] font-bold leading-none">!</span>
                </div>
              ))}

            {tooltips
              .filter((tooltip) => tooltip.visible)
              .map((tooltip) => (
                <article
                  key={`${tooltip.anchorName}-mobile-panel`}
                  className="tooltip-panel pointer-events-auto absolute bottom-[calc(2.75rem+env(safe-area-inset-bottom))] left-3 right-3 rounded-md border border-white/90 bg-[#12110f]/92 px-4 pb-4 pt-6 text-white shadow-[0_18px_55px_rgba(0,0,0,0.46)] backdrop-blur-xl"
                  aria-live="polite"
                >
                  <h3 className="absolute left-3 top-0 -translate-y-1/2 border border-white bg-black px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.16em] text-white">
                    {tooltip.title}
                  </h3>
                  <p className="text-[12px] leading-5 text-white/78">{tooltip.copy}</p>
                </article>
              ))}
          </div>
        </>
      )}

      {selectedSidebarGalleryImage && (
        <div
          className={`product-gallery-lightbox fixed inset-0 z-[120] grid place-items-center bg-black/82 p-4 backdrop-blur-xl sm:p-8 ${
            sidebarGalleryLightboxClosing ? 'is-closing' : ''
          }`}
          role="dialog"
          aria-modal="true"
          aria-label={selectedSidebarGalleryImage.alt}
          onClick={closeSidebarGalleryLightbox}
        >
          <button
            type="button"
            onClick={(event) => {
              event.stopPropagation();
              closeSidebarGalleryLightbox();
            }}
            className="absolute right-4 top-4 z-10 grid h-11 w-11 place-items-center rounded-full border border-white/20 bg-black/35 text-white backdrop-blur-md transition-colors hover:bg-white hover:text-black sm:right-6 sm:top-6"
            aria-label="Close image viewer"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
          <figure
            className="product-gallery-lightbox__figure flex max-h-full max-w-[min(1100px,94vw)] flex-col items-center"
            onClick={(event) => event.stopPropagation()}
          >
            <img
              src={selectedSidebarGalleryImage.src}
              alt={selectedSidebarGalleryImage.alt}
              className="max-h-[82vh] max-w-full rounded-lg object-contain shadow-[0_30px_100px_rgba(0,0,0,0.5)]"
            />
            <figcaption className="mt-3 text-center text-xs text-white/70 sm:text-sm">
              {selectedSidebarGalleryImage.alt}
            </figcaption>
          </figure>
        </div>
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
        .mobile-tooltip-marker {
          opacity: 0;
          animation: mobile-tooltip-marker-in 320ms cubic-bezier(0.22, 1, 0.36, 1) 90ms forwards;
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
        @keyframes mobile-tooltip-marker-in {
          from { opacity: 0; filter: blur(5px); }
          to { opacity: 1; filter: blur(0); }
        }
        @media (prefers-reduced-motion: reduce) {
          .tooltip-connector,
          .tooltip-arrowhead,
          .tooltip-panel,
          .mobile-tooltip-marker {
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
