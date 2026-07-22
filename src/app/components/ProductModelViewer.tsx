import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import { publicAsset } from '../lib/publicAsset';

const MODEL_URL = publicAsset('/models/espresso_machine_interactive_meshopt.glb');

type ProductModelViewerProps = {
  finish?: 'black' | 'transparent';
  mobileLift?: number;
};

function getObjectByBlenderName(root: THREE.Object3D, name: string) {
  const fallbackName = name.replaceAll(' ', '_');
  const directMatch = root.getObjectByName(name) ?? root.getObjectByName(fallbackName);
  if (directMatch) return directMatch;

  let suffixedMatch: THREE.Object3D | undefined;
  root.traverse((object) => {
    if (suffixedMatch) return;
    const baseName = object.name.replace(/\.\d{3}$/, '');
    if (baseName === name || baseName === fallbackName) suffixedMatch = object;
  });
  return suffixedMatch;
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
  const materialBaseName = material.name.toLowerCase().replace(/\.\d{3}$/, '');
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
  const isMetal = /steam wand|portafilter|drip tray cover|screw|rivet|nut|washer|bolt|stud|fitting|barb|shower|bayonet|tube|spring/.test(meshPath);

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

function applyHeroMatcap(mesh: THREE.Mesh, matcap: THREE.Texture) {
  const sourceMaterials = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
  const materials = sourceMaterials.map((sourceMaterial) => {
    const material = new THREE.MeshMatcapMaterial({
      color: fallbackColorForMesh(mesh, sourceMaterial),
      matcap,
      side: THREE.FrontSide,
    });
    material.name = sourceMaterial.name;
    return material;
  });
  mesh.material = Array.isArray(mesh.material) ? materials : materials[0];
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
        float fixedBottomPhase = 0.625;
        float pressureProfile = uProfileProgress * 0.22;
        pressureProfile += sin(uProfileProgress * PI * 2.0 + uVariation * PI) * 0.018;
        pressureProfile += sin(uProfileProgress * PI * 6.0 + uVariation) * 0.009;
        float pressurePhase = fixedBottomPhase + pressureProfile;
        float flowPhase = pressurePhase + 0.11;
        flowPhase += sin(uProfileProgress * PI * 4.0 + uVariation * 2.0) * 0.01;

        float purple = arcGlow(angle, fixedBottomPhase, 0.25) * purpleMix;
        float pressure = arcGlow(angle, pressurePhase, 0.15) * metricsMix;
        float flow = arcGlow(angle, flowPhase, 0.15) * metricsMix;
        float finished = arcGlow(angle, fixedBottomPhase, 0.25) * finishedMix;
        vec3 glowColor = uPurpleColor * purple + uPressureColor * pressure + uFlowColor * flow + uFinishedColor * finished;
        float glow = clamp(purple + pressure + flow + finished, 0.0, 1.0);
        vec3 color = mix(uBaseColor, glowColor * 1.7, glow);
        gl_FragColor = vec4(color, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `,
  });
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

export function ProductModelViewer({ finish = 'black', mobileLift = 0.08 }: ProductModelViewerProps) {
  const mountRef = useRef<HTMLDivElement>(null);
  const coverMaterialsRef = useRef<THREE.MeshMatcapMaterial[]>([]);
  const controlsRef = useRef<OrbitControls | null>(null);
  const modelHeightRef = useRef(0);
  const renderSceneRef = useRef<() => void>(() => undefined);
  const [isReady, setIsReady] = useState(false);
  const [loadError, setLoadError] = useState(false);

  useEffect(() => {
    const mount = mountRef.current;
    if (!mount) return;

    const scene = new THREE.Scene();
    const backgroundTexture = createStudioGradient();
    scene.background = backgroundTexture ?? new THREE.Color('#f7f7f4');
    scene.fog = new THREE.Fog('#eef0ec', 12, 34);

    const camera = new THREE.PerspectiveCamera(
      34,
      Math.max(mount.clientWidth, 1) / Math.max(mount.clientHeight, 1),
      0.01,
      1000,
    );

    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false, preserveDrawingBuffer: true });
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.12;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFShadowMap;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setSize(mount.clientWidth, mount.clientHeight, false);
    renderer.domElement.setAttribute('aria-label', 'Draggable 3D model of the DE1 Pro');
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    renderer.domElement.style.touchAction = 'none';
    mount.appendChild(renderer.domElement);

    const preventContextMenu = (event: MouseEvent) => event.preventDefault();
    renderer.domElement.addEventListener('contextmenu', preventContextMenu);

    const environmentGenerator = new THREE.PMREMGenerator(renderer);
    scene.environment = environmentGenerator.fromScene(new RoomEnvironment(), 0.04).texture;
    environmentGenerator.dispose();

    scene.add(new THREE.HemisphereLight(0xffffff, 0xc9c9c4, 1.65));
    const keyLight = new THREE.DirectionalLight(0xffffff, 2.7);
    keyLight.position.set(4, 7, 5);
    keyLight.castShadow = true;
    keyLight.shadow.mapSize.set(2048, 2048);
    keyLight.shadow.bias = -0.0001;
    scene.add(keyLight);
    const fillLight = new THREE.DirectionalLight(0xe7ebec, 1.25);
    fillLight.position.set(-5, 3, 2);
    scene.add(fillLight);

    const controls = new OrbitControls(camera, renderer.domElement);
    controlsRef.current = controls;
    controls.enableDamping = false;
    controls.enableRotate = true;
    controls.enableZoom = true;
    controls.enablePan = false;
    controls.screenSpacePanning = false;
    controls.touches.TWO = THREE.TOUCH.DOLLY_ROTATE;
    mount.dataset.controls = 'rotate-zoom';
    mount.dataset.panEnabled = 'false';
    controls.minPolarAngle = 0.18;
    controls.maxPolarAngle = Math.PI * 0.92;

    let disposed = false;
    let animationFrameId = 0;
    let studioMatcapTexture: THREE.Texture | null = null;
    let ledSweepMaterial: THREE.ShaderMaterial | null = null;
    let ledObject: THREE.Object3D | null = null;
    let ledLight: THREE.PointLight | null = null;
    const render = () => renderer.render(scene, camera);
    renderSceneRef.current = render;
    controls.addEventListener('change', render);

    const modelLoader = new GLTFLoader();
    MeshoptDecoder.useWorkers(Math.min(4, Math.max(2, Math.floor((navigator.hardwareConcurrency || 4) / 2))));
    modelLoader.setMeshoptDecoder(MeshoptDecoder);
    modelLoader.load(
      MODEL_URL,
      (gltf) => {
        if (disposed) return;
        const root = gltf.scene;

        root.traverse((object) => {
          if (object instanceof THREE.Light || object instanceof THREE.Camera) object.visible = false;
          if (!(object instanceof THREE.Mesh)) return;
          object.castShadow = true;
          object.receiveShadow = true;
          object.material = Array.isArray(object.material)
            ? object.material.map((material) => material.clone())
            : object.material.clone();
        });

        studioMatcapTexture = createStudioMatcapTexture();
        root.traverse((object) => {
          if (object instanceof THREE.Mesh && studioMatcapTexture) applyHeroMatcap(object, studioMatcapTexture);
        });

        coverMaterialsRef.current = [];
        ['73527 DE1 Main Cover', '73556 DE1 Group Head External Cover'].forEach((coverName) => {
          getObjectByBlenderName(root, coverName)?.traverse((object) => {
            if (!(object instanceof THREE.Mesh)) return;
            const materials = Array.isArray(object.material) ? object.material : [object.material];
            materials.forEach((material) => {
              if (material instanceof THREE.MeshMatcapMaterial) coverMaterialsRef.current.push(material);
            });
          });
        });

        ledObject = getObjectByBlenderName(root, 'LED_GroupHead_Ring') ?? null;
        if (ledObject instanceof THREE.Mesh) {
          ledSweepMaterial = createLedSweepMaterial();
          ledObject.material = ledSweepMaterial;
          ledLight = new THREE.PointLight(0xa855f7, 0.32, 2.4);
          scene.add(ledLight);
        }

        const bounds = new THREE.Box3().setFromObject(root);
        const center = bounds.getCenter(new THREE.Vector3());
        const size = bounds.getSize(new THREE.Vector3());
        modelHeightRef.current = size.y;
        root.position.sub(center);
        scene.add(root);

        const largestSide = Math.max(size.x, size.y, size.z);
        const shadowRange = largestSide * 2.2;
        keyLight.shadow.camera.left = -shadowRange;
        keyLight.shadow.camera.right = shadowRange;
        keyLight.shadow.camera.top = shadowRange;
        keyLight.shadow.camera.bottom = -shadowRange;
        keyLight.shadow.camera.near = 0.1;
        keyLight.shadow.camera.far = largestSide * 12;
        keyLight.shadow.camera.updateProjectionMatrix();

        const isMobile = window.matchMedia('(max-width: 639px)').matches;
        const distance = largestSide * (isMobile ? 2.18 : 1.75);
        camera.position.set(distance * 0.72, distance * 0.42, distance);
        camera.near = Math.max(distance / 1000, 0.01);
        camera.far = distance * 20;
        camera.updateProjectionMatrix();
        controls.target.set(
          isMobile ? size.x * 0.04 : 0,
          isMobile ? -size.y * mobileLift : size.y * 0.02,
          0,
        );
        controls.minDistance = largestSide * 0.72;
        controls.maxDistance = largestSide * 3.2;
        controls.update();
        render();
        mount.dataset.viewerMode = 'orbit';
        setIsReady(true);

        const ledCycleStart = window.performance.now();
        const animate = (time: number) => {
          if (disposed) return;
          if (ledSweepMaterial) {
            const cycle = ((time - ledCycleStart) % 10000) / 10000;
            const metricProgress = THREE.MathUtils.clamp((cycle - 0.18) / 0.58, 0, 1);
            const finishProgress = THREE.MathUtils.smoothstep(cycle, 0.78, 0.98);
            const stageProgress = cycle < 0.18
              ? THREE.MathUtils.lerp(0, 0.18, cycle / 0.18)
              : THREE.MathUtils.lerp(0.3, 0.7, metricProgress);

            ledSweepMaterial.uniforms.uProgress.value = stageProgress;
            ledSweepMaterial.uniforms.uProfileProgress.value = metricProgress;
            ledSweepMaterial.uniforms.uFinishProgress.value = finishProgress;
            if (ledLight && ledObject) {
              ledObject.getWorldPosition(ledLight.position);
              if (cycle < 0.18) ledLight.color.set('#a855f7');
              else if (cycle < 0.78) ledLight.color.set('#41bfa8');
              else ledLight.color.set('#ef4444');
              ledLight.intensity = 0.32;
            }
          }
          render();
          animationFrameId = window.requestAnimationFrame(animate);
        };
        animationFrameId = window.requestAnimationFrame(animate);
      },
      undefined,
      () => {
        if (!disposed) setLoadError(true);
      },
    );

    render();

    const resizeObserver = new ResizeObserver(() => {
      const width = Math.max(mount.clientWidth, 1);
      const height = Math.max(mount.clientHeight, 1);
      renderer.setSize(width, height, false);
      camera.aspect = width / height;
      camera.updateProjectionMatrix();
      render();
    });
    resizeObserver.observe(mount);

    return () => {
      disposed = true;
      window.cancelAnimationFrame(animationFrameId);
      resizeObserver.disconnect();
      controls.removeEventListener('change', render);
      renderer.domElement.removeEventListener('contextmenu', preventContextMenu);
      renderSceneRef.current = () => undefined;
      controls.dispose();
      controlsRef.current = null;
      modelHeightRef.current = 0;
      coverMaterialsRef.current = [];
      scene.traverse((object) => {
        if (!(object instanceof THREE.Mesh)) return;
        object.geometry.dispose();
        const materials = Array.isArray(object.material) ? object.material : [object.material];
        materials.forEach((material) => material.dispose());
      });
      renderer.dispose();
      backgroundTexture?.dispose();
      studioMatcapTexture?.dispose();
      scene.environment?.dispose();
      renderer.domElement.remove();
    };
  }, []);

  useEffect(() => {
    const controls = controlsRef.current;
    const modelHeight = modelHeightRef.current;
    if (!controls || !modelHeight || !window.matchMedia('(max-width: 639px)').matches) return;
    controls.target.y = -modelHeight * mobileLift;
    controls.update();
    renderSceneRef.current();
  }, [mobileLift]);

  useEffect(() => {
    coverMaterialsRef.current.forEach((material) => {
      material.color.set(finish === 'transparent' ? '#c1c6c5' : '#343331');
      material.transparent = finish === 'transparent';
      material.opacity = finish === 'transparent' ? 0.52 : 1;
      material.depthWrite = finish !== 'transparent';
      material.needsUpdate = true;
    });
    renderSceneRef.current();
  }, [finish]);

  return (
    <div className="product-model-viewer" aria-label="DE1 Pro 3D viewer">
      <div ref={mountRef} className="product-model-canvas" />

      {!isReady && !loadError && (
        <div className="product-model-loading" role="status" aria-live="polite">
          <span>Loading</span>
          <span className="product-loading-dots" aria-hidden="true"><i /><i /><i /></span>
        </div>
      )}

      {loadError && <div className="product-model-loading" role="alert">The 3D model could not be loaded.</div>}
    </div>
  );
}
