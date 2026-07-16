import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';

const MODEL_URL = '/models/espresso_machine_interactive.glb';

type ProductModelViewerProps = {
  finish?: 'black' | 'transparent';
};

function getObjectByBlenderName(root: THREE.Object3D, name: string) {
  return root.getObjectByName(name) ?? root.getObjectByName(name.replaceAll(' ', '_'));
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

export function ProductModelViewer({ finish = 'black' }: ProductModelViewerProps) {
  const mountRef = useRef<HTMLDivElement>(null);
  const coverMaterialsRef = useRef<THREE.MeshStandardMaterial[]>([]);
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
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setSize(mount.clientWidth, mount.clientHeight, false);
    renderer.domElement.setAttribute('aria-label', 'Draggable 3D model of the DE1 Pro');
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    renderer.domElement.style.touchAction = 'none';
    mount.appendChild(renderer.domElement);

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
    controls.enableDamping = false;
    controls.enableRotate = true;
    controls.enableZoom = true;
    controls.enablePan = true;
    controls.screenSpacePanning = true;
    controls.minPolarAngle = 0.18;
    controls.maxPolarAngle = Math.PI * 0.92;

    let disposed = false;
    const render = () => renderer.render(scene, camera);
    renderSceneRef.current = render;
    controls.addEventListener('change', render);

    new GLTFLoader().load(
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

        coverMaterialsRef.current = [];
        const cover = getObjectByBlenderName(root, '73527 DE1 Main Cover');
        cover?.traverse((object) => {
          if (!(object instanceof THREE.Mesh)) return;
          const materials = Array.isArray(object.material) ? object.material : [object.material];
          materials.forEach((material) => {
            if (!(material instanceof THREE.MeshStandardMaterial)) return;
            material.metalness = Math.min(material.metalness, 0.55);
            material.roughness = Math.max(material.roughness, 0.3);
            coverMaterialsRef.current.push(material);
          });
        });

        const bounds = new THREE.Box3().setFromObject(root);
        const center = bounds.getCenter(new THREE.Vector3());
        const size = bounds.getSize(new THREE.Vector3());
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

        const distance = largestSide * 1.75;
        camera.position.set(distance * 0.72, distance * 0.42, distance);
        camera.near = Math.max(distance / 1000, 0.01);
        camera.far = distance * 20;
        camera.updateProjectionMatrix();
        controls.target.set(0, size.y * 0.02, 0);
        controls.minDistance = largestSide * 0.72;
        controls.maxDistance = largestSide * 3.2;
        controls.update();
        render();
        mount.dataset.viewerMode = 'orbit';
        setIsReady(true);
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
      resizeObserver.disconnect();
      controls.removeEventListener('change', render);
      renderSceneRef.current = () => undefined;
      controls.dispose();
      coverMaterialsRef.current = [];
      scene.traverse((object) => {
        if (!(object instanceof THREE.Mesh)) return;
        object.geometry.dispose();
        const materials = Array.isArray(object.material) ? object.material : [object.material];
        materials.forEach((material) => material.dispose());
      });
      renderer.dispose();
      backgroundTexture?.dispose();
      scene.environment?.dispose();
      renderer.domElement.remove();
    };
  }, []);

  useEffect(() => {
    coverMaterialsRef.current.forEach((material) => {
      material.color.set(finish === 'transparent' ? '#c1c6c5' : '#343534');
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
