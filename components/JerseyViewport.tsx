"use client";

import React, {
  forwardRef,
  useCallback,
  useEffect,
  useImperativeHandle,
  useRef,
  useState,
} from "react";
import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { Copy, FlipHorizontal2, Trash2 } from "lucide-react";
import {
  CameraPreset,
  JerseyConfig,
  JerseyImageLayer,
  LightingMode,
} from "@/lib/jerseyConfig";
import {
  createFabricBumpCanvas,
  renderJerseyTexture,
  TEXTURE_SIZE,
} from "@/lib/jerseyTexture";

export interface JerseyViewportHandle {
  captureSnapshot: () => string;
  focusView: (preset: CameraPreset) => void;
}

interface JerseyViewportProps {
  config: JerseyConfig;
  uploadedImages: Record<string, HTMLImageElement>;
  cameraPreset: CameraPreset;
  autoRotate: boolean;
  lightingMode: LightingMode;
  selectedLayerId: string | null;
  placeMode: boolean;
  onSelectLayer: (id: string | null) => void;
  onUpdateLayer: (id: string, patch: Partial<JerseyImageLayer>) => void;
  onDuplicateLayer: (id: string) => void;
  onDeleteLayer: (id: string) => void;
  onDropImageFile: (file: File, uv?: { u: number; v: number }) => void;
  onExitPlaceMode: () => void;
}

const PRESET_SPHERICAL: Record<
  CameraPreset,
  { azimuth: number; polar: number; radius: number }
> = {
  front: { azimuth: 0, polar: Math.PI / 2 - 0.03, radius: 1.56 },
  back: { azimuth: Math.PI, polar: Math.PI / 2 - 0.03, radius: 1.56 },
  left: { azimuth: -Math.PI / 2, polar: Math.PI / 2 - 0.02, radius: 1.48 },
  right: { azimuth: Math.PI / 2, polar: Math.PI / 2 - 0.02, radius: 1.48 },
};

function shortestAngleDelta(from: number, to: number): number {
  let diff = ((to - from + Math.PI) % (Math.PI * 2)) - Math.PI;
  if (diff < -Math.PI) diff += Math.PI * 2;
  return diff;
}

function clamp(val: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, val));
}

function normalizeDeg(deg: number): number {
  let d = ((deg + 180) % 360 + 360) % 360 - 180;
  if (d === -180) d = 180;
  return Math.round(d);
}

interface UvLookup {
  gridSize: number;
  cells: Map<number, number[]>;
  triCount: number;
  getTriData: (
    triIdx: number,
    u: number,
    v: number
  ) => {
    w0: number;
    w1: number;
    w2: number;
    minW: number;
    p0: THREE.Vector3;
    p1: THREE.Vector3;
    p2: THREE.Vector3;
    n0: THREE.Vector3;
    n1: THREE.Vector3;
    n2: THREE.Vector3;
    u0: number;
    v0: number;
    u1: number;
    v1: number;
    u2: number;
    v2: number;
  };
}

function buildUvLookup(geometry: THREE.BufferGeometry): UvLookup | null {
  const pos = geometry.getAttribute("position");
  const uv = geometry.getAttribute("uv");
  const norm = geometry.getAttribute("normal");
  if (!pos || !uv) return null;

  const index = geometry.getIndex();
  const triCount = index ? Math.floor(index.count / 3) : Math.floor(pos.count / 3);
  const gridSize = 16;
  const cells = new Map<number, number[]>();

  const getIdx = (tri: number, corner: number) =>
    index ? index.getX(tri * 3 + corner) : tri * 3 + corner;

  for (let t = 0; t < triCount; t++) {
    const i0 = getIdx(t, 0);
    const i1 = getIdx(t, 1);
    const i2 = getIdx(t, 2);

    const u0 = uv.getX(i0);
    const v0 = uv.getY(i0);
    const u1 = uv.getX(i1);
    const v1 = uv.getY(i1);
    const u2 = uv.getX(i2);
    const v2 = uv.getY(i2);

    const minU = Math.min(u0, u1, u2);
    const maxU = Math.max(u0, u1, u2);
    const minV = Math.min(v0, v1, v2);
    const maxV = Math.max(v0, v1, v2);

    const cx0 = clamp(Math.floor(minU * gridSize), 0, gridSize - 1);
    const cx1 = clamp(Math.floor(maxU * gridSize), 0, gridSize - 1);
    const cy0 = clamp(Math.floor(minV * gridSize), 0, gridSize - 1);
    const cy1 = clamp(Math.floor(maxV * gridSize), 0, gridSize - 1);

    for (let cy = cy0; cy <= cy1; cy++) {
      for (let cx = cx0; cx <= cx1; cx++) {
        const key = cy * gridSize + cx;
        let list = cells.get(key);
        if (!list) {
          list = [];
          cells.set(key, list);
        }
        list.push(t);
      }
    }
  }

  const getTriData = (triIdx: number, u: number, v: number) => {
    const i0 = getIdx(triIdx, 0);
    const i1 = getIdx(triIdx, 1);
    const i2 = getIdx(triIdx, 2);

    const u0 = uv.getX(i0);
    const v0 = uv.getY(i0);
    const u1 = uv.getX(i1);
    const v1 = uv.getY(i1);
    const u2 = uv.getX(i2);
    const v2 = uv.getY(i2);

    const denom = (v1 - v2) * (u0 - u2) + (u2 - u1) * (v0 - v2);
    let w0 = 0.33;
    let w1 = 0.33;
    let w2 = 0.34;
    if (Math.abs(denom) > 1e-10) {
      w0 = ((v1 - v2) * (u - u2) + (u2 - u1) * (v - v2)) / denom;
      w1 = ((v2 - v0) * (u - u2) + (u0 - u2) * (v - v2)) / denom;
      w2 = 1 - w0 - w1;
    }

    const p0 = new THREE.Vector3().fromBufferAttribute(pos, i0);
    const p1 = new THREE.Vector3().fromBufferAttribute(pos, i1);
    const p2 = new THREE.Vector3().fromBufferAttribute(pos, i2);

    const n0 = norm
      ? new THREE.Vector3().fromBufferAttribute(norm, i0)
      : new THREE.Vector3(0, 0, 1);
    const n1 = norm
      ? new THREE.Vector3().fromBufferAttribute(norm, i1)
      : new THREE.Vector3(0, 0, 1);
    const n2 = norm
      ? new THREE.Vector3().fromBufferAttribute(norm, i2)
      : new THREE.Vector3(0, 0, 1);

    return {
      w0,
      w1,
      w2,
      minW: Math.min(w0, w1, w2),
      p0,
      p1,
      p2,
      n0,
      n1,
      n2,
      u0,
      v0,
      u1,
      v1,
      u2,
      v2,
    };
  };

  return { gridSize, cells, triCount, getTriData };
}

function sampleMeshSurfaceAtUv(
  lookup: UvLookup,
  mesh: THREE.Mesh,
  u: number,
  v: number
): {
  worldPos: THREE.Vector3;
  worldNormal: THREE.Vector3;
  dPdu: THREE.Vector3;
  dPdv: THREE.Vector3;
} | null {
  const cx = clamp(Math.floor(u * lookup.gridSize), 0, lookup.gridSize - 1);
  const cy = clamp(Math.floor(v * lookup.gridSize), 0, lookup.gridSize - 1);

  let bestTri: ReturnType<UvLookup["getTriData"]> | null = null;
  let bestMinW = -Infinity;

  for (let radius = 0; radius <= 1; radius++) {
    for (let dy = -radius; dy <= radius; dy++) {
      for (let dx = -radius; dx <= radius; dx++) {
        const nx = cx + dx;
        const ny = cy + dy;
        if (nx < 0 || nx >= lookup.gridSize || ny < 0 || ny >= lookup.gridSize)
          continue;
        const list = lookup.cells.get(ny * lookup.gridSize + nx);
        if (!list) continue;
        for (const t of list) {
          const td = lookup.getTriData(t, u, v);
          if (td.minW > bestMinW) {
            bestMinW = td.minW;
            bestTri = td;
          }
          if (td.minW >= -0.005) break;
        }
        if (bestMinW >= -0.005) break;
      }
      if (bestMinW >= -0.005) break;
    }
    if (bestMinW >= -0.005) break;
  }

  if (!bestTri || bestMinW < -0.5) return null;

  const { w0, w1, w2, p0, p1, p2, n0, n1, n2, u0, v0, u1, v1, u2, v2 } = bestTri;

  const localPos = new THREE.Vector3()
    .addScaledVector(p0, w0)
    .addScaledVector(p1, w1)
    .addScaledVector(p2, w2);

  const localNormal = new THREE.Vector3()
    .addScaledVector(n0, w0)
    .addScaledVector(n1, w1)
    .addScaledVector(n2, w2)
    .normalize();

  const du1 = u1 - u0;
  const dv1 = v1 - v0;
  const du2 = u2 - u0;
  const dv2 = v2 - v0;
  const det = du1 * dv2 - du2 * dv1;

  const e1 = new THREE.Vector3().subVectors(p1, p0);
  const e2 = new THREE.Vector3().subVectors(p2, p0);

  const dPdu = new THREE.Vector3();
  const dPdv = new THREE.Vector3();

  if (Math.abs(det) > 1e-8) {
    dPdu
      .addScaledVector(e1, dv2 / det)
      .addScaledVector(e2, -dv1 / det);
    dPdv
      .addScaledVector(e2, du1 / det)
      .addScaledVector(e1, -du2 / det);
  } else {
    dPdu.set(1, 0, 0);
    dPdv.set(0, 1, 0);
  }

  if (dPdu.length() > 2.5) dPdu.setLength(2.5);
  if (dPdv.length() > 2.5) dPdv.setLength(2.5);

  mesh.updateMatrixWorld();
  const worldPos = localPos.applyMatrix4(mesh.matrixWorld);
  const normalMat = new THREE.Matrix3().getNormalMatrix(mesh.matrixWorld);
  const worldNormal = localNormal.applyMatrix3(normalMat).normalize();

  const rotMat = new THREE.Matrix4().extractRotation(mesh.matrixWorld);
  const scaleVec = new THREE.Vector3().setFromMatrixScale(mesh.matrixWorld);
  dPdu.multiply(scaleVec).applyMatrix4(rotMat);
  dPdv.multiply(scaleVec).applyMatrix4(rotMat);

  if (
    Number.isNaN(worldPos.x) ||
    Number.isNaN(dPdu.x) ||
    Number.isNaN(dPdv.x)
  ) {
    return null;
  }

  return { worldPos, worldNormal, dPdu, dPdv };
}

function hitTestLayersAtUv(
  uv: THREE.Vector2,
  layers: JerseyImageLayer[]
): JerseyImageLayer | null {
  for (let i = layers.length - 1; i >= 0; i--) {
    const layer = layers[i];
    if (!layer.visible) continue;
    const dx = uv.x - layer.u;
    const dy = -(uv.y - layer.v); // canvas down (+y) corresponds to -v
    const rad = (layer.rotation * Math.PI) / 180;
    const cos = Math.cos(rad);
    const sin = Math.sin(rad);
    const lx = dx * cos + dy * sin;
    const ly = -dx * sin + dy * cos;
    const pad = 0.012;
    if (
      Math.abs(lx) <= layer.width / 2 + pad &&
      Math.abs(ly) <= layer.height / 2 + pad
    ) {
      return layer;
    }
  }
  return null;
}

export const JerseyViewport = forwardRef<
  JerseyViewportHandle,
  JerseyViewportProps
>(function JerseyViewport(
  {
    config,
    uploadedImages,
    cameraPreset,
    autoRotate,
    lightingMode,
    selectedLayerId,
    placeMode,
    onSelectLayer,
    onUpdateLayer,
    onDuplicateLayer,
    onDeleteLayer,
    onDropImageFile,
    onExitPlaceMode,
  },
  ref
) {
  const containerRef = useRef<HTMLDivElement>(null);
  const rendererRef = useRef<THREE.WebGLRenderer | null>(null);
  const sceneRef = useRef<THREE.Scene | null>(null);
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const controlsRef = useRef<OrbitControls | null>(null);
  const fullMeshRef = useRef<THREE.Mesh | null>(null);
  const uvLookupRef = useRef<UvLookup | null>(null);

  // Lights refs for studio vs stadium mode
  const keyLightRef = useRef<THREE.DirectionalLight | null>(null);
  const fillLightRef = useRef<THREE.DirectionalLight | null>(null);
  const rimLightRef = useRef<THREE.DirectionalLight | null>(null);
  const hemiLightRef = useRef<THREE.HemisphereLight | null>(null);

  // Dynamic unified atlas texture refs
  const textureCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const bodyTextureRef = useRef<THREE.CanvasTexture | null>(null);

  // Camera transition target
  const targetSphericalRef = useRef<{
    azimuth: number;
    polar: number;
    radius: number;
  } | null>(null);

  // DOM refs for 60fps 3D gizmo overlay
  const gizmoLayerRef = useRef<HTMLDivElement>(null);
  const gizmoPolyRef = useRef<SVGPolygonElement>(null);
  const gizmoStemRef = useRef<SVGLineElement>(null);
  const gizmoRotateHandleRef = useRef<HTMLButtonElement>(null);
  const gizmoResizeHandleRef = useRef<HTMLButtonElement>(null);
  const gizmoActionBarRef = useRef<HTMLDivElement>(null);
  const projectedCenterRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });

  const [loadProgress, setLoadProgress] = useState<number>(0);
  const [isLoaded, setIsLoaded] = useState<boolean>(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [reloadNonce, setReloadNonce] = useState<number>(0);
  const [isDragOver, setIsDragOver] = useState<boolean>(false);
  const [isHoveringLayer, setIsHoveringLayer] = useState<boolean>(false);

  const configRef = useRef(config);
  configRef.current = config;
  const uploadedImagesRef = useRef(uploadedImages);
  uploadedImagesRef.current = uploadedImages;
  const autoRotateRef = useRef(autoRotate);
  autoRotateRef.current = autoRotate;
  const selectedLayerIdRef = useRef(selectedLayerId);
  selectedLayerIdRef.current = selectedLayerId;
  const placeModeRef = useRef(placeMode);
  placeModeRef.current = placeMode;

  const callbacksRef = useRef({
    onSelectLayer,
    onUpdateLayer,
    onExitPlaceMode,
  });
  callbacksRef.current = { onSelectLayer, onUpdateLayer, onExitPlaceMode };

  const focusView = useCallback((preset: CameraPreset) => {
    const spec = PRESET_SPHERICAL[preset];
    targetSphericalRef.current = { ...spec };
  }, []);

  useImperativeHandle(
    ref,
    () => ({
      captureSnapshot: () => {
        const renderer = rendererRef.current;
        const scene = sceneRef.current;
        const camera = cameraRef.current;
        if (!renderer || !scene || !camera) return "";
        renderer.render(scene, camera);
        return renderer.domElement.toDataURL("image/png");
      },
      focusView,
    }),
    [focusView]
  );

  // Sync cameraPreset prop changes
  useEffect(() => {
    focusView(cameraPreset);
  }, [cameraPreset, focusView]);

  // Sync lighting mode
  useEffect(() => {
    const scene = sceneRef.current;
    const key = keyLightRef.current;
    const fill = fillLightRef.current;
    const rim = rimLightRef.current;
    const hemi = hemiLightRef.current;
    if (!scene || !key || !fill || !rim || !hemi) return;

    if (lightingMode === "studio") {
      scene.environmentIntensity = 0.65;
      hemi.intensity = 1.0;
      key.intensity = 1.85;
      key.color.set("#FFFFFF");
      fill.intensity = 0.85;
      fill.color.set("#F4F7FF");
      rim.intensity = 1.05;
      rim.color.set("#FFFFFF");
    } else {
      scene.environmentIntensity = 0.45;
      hemi.intensity = 0.55;
      key.intensity = 2.6;
      key.color.set("#FFF7ED");
      fill.intensity = 0.65;
      fill.color.set("#DBEAFE");
      rim.intensity = 2.1;
      rim.color.set("#BAE6FD");
    }
  }, [lightingMode]);

  // Initialize Three.js scene, unified atlas materials, & direct 3D raycast interaction
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    let disposed = false;
    let rafId = 0;

    setIsLoaded(false);
    setLoadError(null);
    setLoadProgress(0);

    const width = container.clientWidth || 800;
    const height = container.clientHeight || 600;

    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: true,
      preserveDrawingBuffer: true,
      powerPreference: "high-performance",
    });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setSize(width, height);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.06;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.domElement.style.display = "block";
    renderer.domElement.style.width = "100%";
    renderer.domElement.style.height = "100%";
    renderer.domElement.style.outline = "none";

    container.innerHTML = "";
    container.appendChild(renderer.domElement);
    rendererRef.current = renderer;

    const scene = new THREE.Scene();
    sceneRef.current = scene;

    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const envRT = pmremGenerator.fromScene(new RoomEnvironment(), 0.04);
    scene.environment = envRT.texture;
    scene.environmentIntensity = 0.65;

    const camera = new THREE.PerspectiveCamera(34, width / height, 0.1, 20);
    camera.position.set(0, 0.03, 1.56);
    cameraRef.current = camera;

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.075;
    controls.enablePan = false;
    controls.minDistance = 0.85;
    controls.maxDistance = 2.55;
    controls.minPolarAngle = 0.25;
    controls.maxPolarAngle = Math.PI - 0.25;
    controls.target.set(0, 0, 0);
    controls.update();
    controlsRef.current = controls;

    const handleControlStart = () => {
      targetSphericalRef.current = null;
    };
    controls.addEventListener("start", handleControlStart);

    // Three-point studio lighting
    const hemiLight = new THREE.HemisphereLight("#FFFFFF", "#D8DEE8", 1.0);
    scene.add(hemiLight);
    hemiLightRef.current = hemiLight;

    const keyLight = new THREE.DirectionalLight("#FFFFFF", 1.85);
    keyLight.position.set(1.6, 2.4, 2.2);
    keyLight.castShadow = true;
    keyLight.shadow.mapSize.set(1024, 1024);
    keyLight.shadow.bias = -0.0005;
    scene.add(keyLight);
    keyLightRef.current = keyLight;

    const fillLight = new THREE.DirectionalLight("#F4F7FF", 0.85);
    fillLight.position.set(-2.0, 0.9, 1.4);
    scene.add(fillLight);
    fillLightRef.current = fillLight;

    const rimLight = new THREE.DirectionalLight("#FFFFFF", 1.05);
    rimLight.position.set(0.0, 1.4, -2.2);
    scene.add(rimLight);
    rimLightRef.current = rimLight;

    // Ground contact shadow plane
    const shadowCanvas = document.createElement("canvas");
    shadowCanvas.width = 256;
    shadowCanvas.height = 256;
    const sCtx = shadowCanvas.getContext("2d");
    if (sCtx) {
      const grad = sCtx.createRadialGradient(128, 128, 12, 128, 128, 120);
      grad.addColorStop(0, "rgba(15, 23, 42, 0.20)");
      grad.addColorStop(0.55, "rgba(15, 23, 42, 0.08)");
      grad.addColorStop(1, "rgba(15, 23, 42, 0)");
      sCtx.fillStyle = grad;
      sCtx.fillRect(0, 0, 256, 256);
    }
    const shadowTex = new THREE.CanvasTexture(shadowCanvas);
    const shadowPlane = new THREE.Mesh(
      new THREE.PlaneGeometry(0.9, 0.56),
      new THREE.MeshBasicMaterial({
        map: shadowTex,
        transparent: true,
        depthWrite: false,
      })
    );
    shadowPlane.rotation.x = -Math.PI / 2;
    shadowPlane.position.set(0, -0.42, 0);
    scene.add(shadowPlane);

    // Prepare dynamic unified UV atlas canvas & fabric bump map
    const texCanvas = document.createElement("canvas");
    texCanvas.width = TEXTURE_SIZE;
    texCanvas.height = TEXTURE_SIZE;
    textureCanvasRef.current = texCanvas;

    renderJerseyTexture(
      texCanvas,
      configRef.current,
      uploadedImagesRef.current
    );

    const bodyTexture = new THREE.CanvasTexture(texCanvas);
    bodyTexture.flipY = true;
    bodyTexture.colorSpace = THREE.SRGBColorSpace;
    bodyTexture.anisotropy = renderer.capabilities.getMaxAnisotropy();
    bodyTexture.needsUpdate = true;
    bodyTextureRef.current = bodyTexture;

    const bumpCanvas = createFabricBumpCanvas();
    const bumpTexture = new THREE.CanvasTexture(bumpCanvas);
    bumpTexture.wrapS = THREE.RepeatWrapping;
    bumpTexture.wrapT = THREE.RepeatWrapping;
    bumpTexture.repeat.set(18, 18);

    // Load GLB and bind ALL 5 meshes to the single unified atlas texture
    const loader = new GLTFLoader();
    const loadedMeshes: THREE.Mesh[] = [];

    loader.load(
      "/models/final.glb",
      (gltf) => {
        if (disposed) return;

        const root = gltf.scene;
        const box = new THREE.Box3().setFromObject(root);
        const center = box.getCenter(new THREE.Vector3());
        root.position.sub(center);

        root.traverse((obj) => {
          if (!(obj instanceof THREE.Mesh)) return;
          loadedMeshes.push(obj);
          obj.castShadow = true;
          obj.receiveShadow = true;

          const nameLower = (obj.name || "").toLowerCase();
          const parentLower = (obj.parent?.name || "").toLowerCase();

          const isMainBody =
            nameLower === "object_1" ||
            nameLower === "full" ||
            parentLower === "full";
          const isSeams =
            nameLower === "object_6" ||
            nameLower === "seams" ||
            parentLower === "seams";

          const mat = new THREE.MeshStandardMaterial({
            map: bodyTexture,
            color: new THREE.Color(0xffffff),
            bumpMap: isSeams ? null : bumpTexture,
            bumpScale: isMainBody ? 0.0022 : 0.0025,
            roughness: isSeams ? 0.68 : isMainBody ? 0.78 : 0.74,
            metalness: isSeams ? 0.04 : 0.02,
            side: THREE.DoubleSide,
          });
          obj.material = mat;

          if (isMainBody) {
            fullMeshRef.current = obj;
            uvLookupRef.current = buildUvLookup(obj.geometry);
          }
        });

        const centeredBox = new THREE.Box3().setFromObject(root);
        shadowPlane.position.y = centeredBox.min.y - 0.045;

        scene.add(root);
        setLoadProgress(100);
        setIsLoaded(true);

        if (typeof document !== "undefined" && document.fonts) {
          document.fonts.ready.then(() => {
            if (disposed || !textureCanvasRef.current || !bodyTextureRef.current)
              return;
            renderJerseyTexture(
              textureCanvasRef.current,
              configRef.current,
              uploadedImagesRef.current
            );
            bodyTextureRef.current.needsUpdate = true;
          });
        }
      },
      (progress) => {
        if (disposed) return;
        if (progress.total > 0) {
          setLoadProgress(
            Math.min(99, Math.round((progress.loaded / progress.total) * 100))
          );
        }
      },
      (err) => {
        if (disposed) return;
        console.error("Failed to load GLB:", err);
        setLoadError(
          "Could not load the 3D jersey model (/models/final.glb). Check that the file exists and try again."
        );
      }
    );

    // Direct 3D raycast interaction for selecting, placing, and dragging images
    const raycaster = new THREE.Raycaster();
    const ndcPointer = new THREE.Vector2();

    let draggingLayerId: string | null = null;
    let grabOffsetU = 0;
    let grabOffsetV = 0;
    let emptyDownPos: { x: number; y: number } | null = null;

    const raycastFullMesh = (clientX: number, clientY: number) => {
      const fullMesh = fullMeshRef.current;
      if (!fullMesh) return null;
      const rect = renderer.domElement.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return null;
      ndcPointer.x = ((clientX - rect.left) / rect.width) * 2 - 1;
      ndcPointer.y = -((clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(ndcPointer, camera);
      const hits = raycaster.intersectObject(fullMesh, false);
      return hits[0] ?? null;
    };

    const handlePointerDown = (e: PointerEvent) => {
      if (e.button !== 0) return;
      const hit = raycastFullMesh(e.clientX, e.clientY);

      // Click-to-place mode
      if (placeModeRef.current && hit?.uv) {
        e.stopPropagation();
        e.preventDefault();
        const targetId =
          selectedLayerIdRef.current ??
          configRef.current.layers[configRef.current.layers.length - 1]?.id;
        if (targetId) {
          callbacksRef.current.onUpdateLayer(targetId, {
            u: clamp(hit.uv.x, 0.03, 0.97),
            v: clamp(hit.uv.y, 0.03, 0.97),
            visible: true,
          });
          callbacksRef.current.onSelectLayer(targetId);
        }
        callbacksRef.current.onExitPlaceMode();
        return;
      }

      if (hit?.uv) {
        const hitLayer = hitTestLayersAtUv(hit.uv, configRef.current.layers);
        if (hitLayer) {
          e.stopPropagation();
          e.preventDefault();
          draggingLayerId = hitLayer.id;
          grabOffsetU = hitLayer.u - hit.uv.x;
          grabOffsetV = hitLayer.v - hit.uv.y;
          controls.enabled = false;
          callbacksRef.current.onSelectLayer(hitLayer.id);
          try {
            renderer.domElement.setPointerCapture(e.pointerId);
          } catch {
            // ignore capture errors on synthetic events
          }
          return;
        }
      }

      emptyDownPos = { x: e.clientX, y: e.clientY };
    };

    const handlePointerMove = (e: PointerEvent) => {
      if (draggingLayerId) {
        const hit = raycastFullMesh(e.clientX, e.clientY);
        if (hit?.uv) {
          callbacksRef.current.onUpdateLayer(draggingLayerId, {
            u: clamp(hit.uv.x + grabOffsetU, 0.02, 0.98),
            v: clamp(hit.uv.y + grabOffsetV, 0.02, 0.98),
          });
        }
        return;
      }

      // Hover cursor hint when hovering over an interactive placed image
      if (!placeModeRef.current) {
        const hit = raycastFullMesh(e.clientX, e.clientY);
        const hovered = hit?.uv
          ? hitTestLayersAtUv(hit.uv, configRef.current.layers)
          : null;
        setIsHoveringLayer(Boolean(hovered));
      }
    };

    const endDrag = (e: PointerEvent) => {
      if (draggingLayerId) {
        draggingLayerId = null;
        controls.enabled = true;
        try {
          if (renderer.domElement.hasPointerCapture(e.pointerId)) {
            renderer.domElement.releasePointerCapture(e.pointerId);
          }
        } catch {
          // ignore
        }
        return;
      }

      if (emptyDownPos) {
        const dist = Math.hypot(
          e.clientX - emptyDownPos.x,
          e.clientY - emptyDownPos.y
        );
        emptyDownPos = null;
        if (dist < 5 && selectedLayerIdRef.current) {
          callbacksRef.current.onSelectLayer(null);
        }
      }
    };

    const domEl = renderer.domElement;
    domEl.addEventListener("pointerdown", handlePointerDown, { capture: true });
    domEl.addEventListener("pointermove", handlePointerMove);
    domEl.addEventListener("pointerup", endDrag);
    domEl.addEventListener("pointercancel", endDrag);

    // ResizeObserver for crisp responsive canvas
    const resizeObserver = new ResizeObserver((entries) => {
      for (const entry of entries) {
        const w = Math.max(1, entry.contentRect.width);
        const h = Math.max(1, entry.contentRect.height);
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
        renderer.setSize(w, h);
      }
    });
    resizeObserver.observe(container);

    // Animation loop + 60fps 3D gizmo projection
    const spherical = new THREE.Spherical();
    const offset = new THREE.Vector3();
    const camDir = new THREE.Vector3();
    const tmpVec = new THREE.Vector3();

    const projectWorldToScreen = (worldPt: THREE.Vector3, w: number, h: number) => {
      tmpVec.copy(worldPt).project(camera);
      return {
        x: (tmpVec.x * 0.5 + 0.5) * w,
        y: (-tmpVec.y * 0.5 + 0.5) * h,
      };
    };

    const updateGizmoOverlay = () => {
      const gizmoRoot = gizmoLayerRef.current;
      const poly = gizmoPolyRef.current;
      const stem = gizmoStemRef.current;
      const rotBtn = gizmoRotateHandleRef.current;
      const resBtn = gizmoResizeHandleRef.current;
      const bar = gizmoActionBarRef.current;
      const fullMesh = fullMeshRef.current;
      const lookup = uvLookupRef.current;

      if (!gizmoRoot || !poly || !stem || !rotBtn || !resBtn || !bar) return;

      const selId = selectedLayerIdRef.current;
      const layer = selId
        ? configRef.current.layers.find((l) => l.id === selId)
        : null;

      if (!layer || !layer.visible || !fullMesh || !lookup) {
        gizmoRoot.style.display = "none";
        return;
      }

      const sample = sampleMeshSurfaceAtUv(lookup, fullMesh, layer.u, layer.v);
      if (!sample) {
        gizmoRoot.style.display = "none";
        return;
      }

      camDir.subVectors(camera.position, sample.worldPos).normalize();
      if (sample.worldNormal.dot(camDir) <= 0.06) {
        gizmoRoot.style.display = "none";
        return;
      }

      const w = renderer.domElement.clientWidth;
      const h = renderer.domElement.clientHeight;
      if (w <= 0 || h <= 0) {
        gizmoRoot.style.display = "none";
        return;
      }

      const hw = layer.width / 2;
      const hh = layer.height / 2;
      const rad = (layer.rotation * Math.PI) / 180;
      const cos = Math.cos(rad);
      const sin = Math.sin(rad);

      const uvCornerToWorld = (lx: number, ly: number) => {
        const rx = lx * cos - ly * sin;
        const ry = lx * sin + ly * cos;
        const du = rx;
        const dv = -ry;
        return new THREE.Vector3()
          .copy(sample.worldPos)
          .addScaledVector(sample.dPdu, du)
          .addScaledVector(sample.dPdv, dv)
          .addScaledVector(sample.worldNormal, 0.004);
      };

      const centerScreen = projectWorldToScreen(sample.worldPos, w, h);
      projectedCenterRef.current = centerScreen;

      const c0 = projectWorldToScreen(uvCornerToWorld(-hw, -hh), w, h);
      const c1 = projectWorldToScreen(uvCornerToWorld(hw, -hh), w, h);
      const c2 = projectWorldToScreen(uvCornerToWorld(hw, hh), w, h);
      const c3 = projectWorldToScreen(uvCornerToWorld(-hw, hh), w, h);

      const topMid = {
        x: (c0.x + c1.x) / 2,
        y: (c0.y + c1.y) / 2,
      };

      // Outward normal for rotate handle stem (24px above top edge in screen space)
      let nx = topMid.x - centerScreen.x;
      let ny = topMid.y - centerScreen.y;
      const nLen = Math.hypot(nx, ny);
      if (nLen > 1) {
        nx /= nLen;
        ny /= nLen;
      } else {
        nx = 0;
        ny = -1;
      }
      const rotPt = {
        x: topMid.x + nx * 26,
        y: topMid.y + ny * 26,
      };

      gizmoRoot.style.display = "block";
      poly.setAttribute(
        "points",
        `${c0.x},${c0.y} ${c1.x},${c1.y} ${c2.x},${c2.y} ${c3.x},${c3.y}`
      );
      stem.setAttribute("x1", String(topMid.x));
      stem.setAttribute("y1", String(topMid.y));
      stem.setAttribute("x2", String(rotPt.x));
      stem.setAttribute("y2", String(rotPt.y));

      rotBtn.style.left = `${rotPt.x}px`;
      rotBtn.style.top = `${rotPt.y}px`;

      resBtn.style.left = `${c2.x}px`;
      resBtn.style.top = `${c2.y}px`;

      const maxY = Math.max(c0.y, c1.y, c2.y, c3.y);
      bar.style.left = `${clamp(centerScreen.x, 70, w - 70)}px`;
      bar.style.top = `${clamp(maxY + 14, 48, h - 42)}px`;
    };

    const animate = () => {
      if (disposed) return;
      rafId = requestAnimationFrame(animate);

      if (targetSphericalRef.current) {
        offset.copy(camera.position).sub(controls.target);
        spherical.setFromVector3(offset);

        const target = targetSphericalRef.current;
        const dTheta = shortestAngleDelta(spherical.theta, target.azimuth);
        const dPhi = target.polar - spherical.phi;
        const dR = target.radius - spherical.radius;

        spherical.theta += dTheta * 0.12;
        spherical.phi += dPhi * 0.12;
        spherical.radius += dR * 0.12;

        offset.setFromSpherical(spherical);
        camera.position.copy(controls.target).add(offset);
        camera.lookAt(controls.target);

        if (
          Math.abs(dTheta) < 0.004 &&
          Math.abs(dPhi) < 0.004 &&
          Math.abs(dR) < 0.004
        ) {
          targetSphericalRef.current = null;
        }
      } else if (autoRotateRef.current) {
        controls.autoRotate = true;
        controls.autoRotateSpeed = 1.8;
      } else {
        controls.autoRotate = false;
      }

      controls.update();
      renderer.render(scene, camera);
      updateGizmoOverlay();
    };
    animate();

    return () => {
      disposed = true;
      cancelAnimationFrame(rafId);
      resizeObserver.disconnect();
      domEl.removeEventListener("pointerdown", handlePointerDown, {
        capture: true,
      });
      domEl.removeEventListener("pointermove", handlePointerMove);
      domEl.removeEventListener("pointerup", endDrag);
      domEl.removeEventListener("pointercancel", endDrag);
      controls.removeEventListener("start", handleControlStart);
      controls.dispose();

      loadedMeshes.forEach((m) => {
        m.geometry?.dispose();
        if (Array.isArray(m.material)) {
          m.material.forEach((mat) => mat.dispose());
        } else {
          m.material?.dispose();
        }
      });

      shadowPlane.geometry.dispose();
      (shadowPlane.material as THREE.Material).dispose();
      shadowTex.dispose();
      bodyTexture.dispose();
      bumpTexture.dispose();
      envRT.dispose();
      pmremGenerator.dispose();
      renderer.dispose();
      fullMeshRef.current = null;
      uvLookupRef.current = null;
    };
  }, [reloadNonce]);

  // Redraw unified atlas texture whenever config or uploaded images change
  useEffect(() => {
    const canvas = textureCanvasRef.current;
    const texture = bodyTextureRef.current;
    if (canvas && texture) {
      renderJerseyTexture(canvas, config, uploadedImages);
      texture.needsUpdate = true;
    }
  }, [config, uploadedImages]);

  // Gizmo corner resize handler
  const handleResizePointerDown = (e: React.PointerEvent) => {
    e.stopPropagation();
    e.preventDefault();
    const layer = config.layers.find((l) => l.id === selectedLayerId);
    const controls = controlsRef.current;
    const container = containerRef.current;
    if (!layer || !container) return;

    if (controls) controls.enabled = false;
    const rect = container.getBoundingClientRect();
    const cx = rect.left + projectedCenterRef.current.x;
    const cy = rect.top + projectedCenterRef.current.y;
    const startDist = Math.max(
      14,
      Math.hypot(e.clientX - cx, e.clientY - cy)
    );
    const startW = layer.width;
    const startH = layer.height;

    const onMove = (ev: PointerEvent) => {
      const dist = Math.hypot(ev.clientX - cx, ev.clientY - cy);
      const ratio = clamp(dist / startDist, 0.25, 4.0);
      const nextW = clamp(startW * ratio, 0.025, 0.42);
      const nextH = layer.lockAspect
        ? clamp(nextW / Math.max(0.15, layer.aspectRatio), 0.02, 0.42)
        : clamp(startH * ratio, 0.02, 0.42);
      onUpdateLayer(layer.id, { width: nextW, height: nextH });
    };

    const onUp = () => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
      window.removeEventListener("pointercancel", onUp);
      if (controlsRef.current) controlsRef.current.enabled = true;
    };

    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
    window.addEventListener("pointercancel", onUp);
  };

  // Gizmo top rotate handler
  const handleRotatePointerDown = (e: React.PointerEvent) => {
    e.stopPropagation();
    e.preventDefault();
    const layer = config.layers.find((l) => l.id === selectedLayerId);
    const controls = controlsRef.current;
    const container = containerRef.current;
    if (!layer || !container) return;

    if (controls) controls.enabled = false;
    const rect = container.getBoundingClientRect();
    const cx = rect.left + projectedCenterRef.current.x;
    const cy = rect.top + projectedCenterRef.current.y;
    const startAngle = Math.atan2(e.clientY - cy, e.clientX - cx);
    const startRotation = layer.rotation;

    const onMove = (ev: PointerEvent) => {
      const curAngle = Math.atan2(ev.clientY - cy, ev.clientX - cx);
      const deltaDeg = ((curAngle - startAngle) * 180) / Math.PI;
      onUpdateLayer(layer.id, {
        rotation: normalizeDeg(startRotation + deltaDeg),
      });
    };

    const onUp = () => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
      window.removeEventListener("pointercancel", onUp);
      if (controlsRef.current) controlsRef.current.enabled = true;
    };

    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
    window.addEventListener("pointercancel", onUp);
  };

  // HTML5 File Drop directly onto 3D jersey
  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(false);
    const file = e.dataTransfer.files?.[0];
    if (!file || !file.type.startsWith("image/")) return;

    const fullMesh = fullMeshRef.current;
    const camera = cameraRef.current;
    const renderer = rendererRef.current;
    let dropUv: { u: number; v: number } | undefined;

    if (fullMesh && camera && renderer) {
      const rect = renderer.domElement.getBoundingClientRect();
      const ndc = new THREE.Vector2(
        ((e.clientX - rect.left) / rect.width) * 2 - 1,
        -((e.clientY - rect.top) / rect.height) * 2 + 1
      );
      const rc = new THREE.Raycaster();
      rc.setFromCamera(ndc, camera);
      const hits = rc.intersectObject(fullMesh, false);
      if (hits[0]?.uv) {
        dropUv = {
          u: clamp(hits[0].uv.x, 0.03, 0.97),
          v: clamp(hits[0].uv.y, 0.03, 0.97),
        };
      }
    }

    onDropImageFile(file, dropUv);
  };

  const selectedLayer = selectedLayerId
    ? config.layers.find((l) => l.id === selectedLayerId) ?? null
    : null;

  const cursorClass = placeMode
    ? "cursor-crosshair"
    : isHoveringLayer
      ? "cursor-move"
      : "cursor-grab active:cursor-grabbing";

  return (
    <div
      className="relative h-full w-full select-none"
      onDragOver={(e) => {
        if (e.dataTransfer.types.includes("Files")) {
          e.preventDefault();
          setIsDragOver(true);
        }
      }}
      onDragLeave={() => setIsDragOver(false)}
      onDrop={handleDrop}
    >
      <div
        ref={containerRef}
        className={`h-full w-full ${cursorClass}`}
        aria-label="Interactive 3D Jersey Preview"
      />

      {/* Live 60fps In-3D Selection Gizmo Overlay */}
      <div
        ref={gizmoLayerRef}
        style={{ display: "none" }}
        className="pointer-events-none absolute inset-0 z-20 overflow-hidden"
      >
        <svg className="h-full w-full overflow-visible">
          <polygon
            ref={gizmoPolyRef}
            fill="rgba(249, 115, 22, 0.06)"
            stroke="#F97316"
            strokeWidth="2"
            strokeDasharray="5 4"
          />
          <line
            ref={gizmoStemRef}
            stroke="#F97316"
            strokeWidth="1.75"
          />
        </svg>

        <button
          ref={gizmoRotateHandleRef}
          type="button"
          onPointerDown={handleRotatePointerDown}
          title="Drag to rotate image"
          aria-label="Rotate selected image"
          className="pointer-events-auto absolute h-4 w-4 -translate-x-1/2 -translate-y-1/2 cursor-grab rounded-full border-2 border-white bg-[#F97316] shadow-md transition-transform hover:scale-125 active:cursor-grabbing"
        />

        <button
          ref={gizmoResizeHandleRef}
          type="button"
          onPointerDown={handleResizePointerDown}
          title="Drag to resize image"
          aria-label="Resize selected image"
          className="pointer-events-auto absolute h-4 w-4 -translate-x-1/2 -translate-y-1/2 cursor-nwse-resize rounded-sm border-2 border-white bg-[#14161A] shadow-md transition-transform hover:scale-125"
        />

        {selectedLayer && (
          <div
            ref={gizmoActionBarRef}
            className="pointer-events-auto absolute flex -translate-x-1/2 items-center gap-1 rounded-full border border-[#E2E6EC] bg-white/95 px-2 py-1 shadow-lg"
          >
            <button
              type="button"
              title="Flip horizontal"
              aria-label="Flip image horizontally"
              onClick={() =>
                onUpdateLayer(selectedLayer.id, {
                  flipX: !selectedLayer.flipX,
                })
              }
              className={`rounded-full p-1 transition ${
                selectedLayer.flipX
                  ? "bg-[#F97316] text-white"
                  : "text-[#475569] hover:bg-[#F1F4F8] hover:text-[#14161A]"
              }`}
            >
              <FlipHorizontal2 className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              title="Duplicate layer"
              aria-label="Duplicate image layer"
              onClick={() => onDuplicateLayer(selectedLayer.id)}
              className="rounded-full p-1 text-[#475569] transition hover:bg-[#F1F4F8] hover:text-[#14161A]"
            >
              <Copy className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              title="Remove image"
              aria-label="Remove image layer"
              onClick={() => onDeleteLayer(selectedLayer.id)}
              className="rounded-full p-1 text-[#64748B] transition hover:bg-red-50 hover:text-red-600"
            >
              <Trash2 className="h-3.5 w-3.5" />
            </button>
          </div>
        )}
      </div>

      {/* Click-to-place mode banner */}
      {placeMode && (
        <div className="pointer-events-none absolute left-1/2 top-16 z-30 -translate-x-1/2 rounded-full border border-[#F97316]/40 bg-[#14161A]/90 px-4 py-1.5 text-xs font-semibold text-white shadow-lg">
          Click anywhere on the 3D jersey to place image
        </div>
      )}

      {/* Drag-and-drop file overlay */}
      {isDragOver && (
        <div className="pointer-events-none absolute inset-4 z-30 flex items-center justify-center rounded-3xl border-2 border-dashed border-[#F97316] bg-[#F97316]/10 backdrop-blur-[1px]">
          <div className="rounded-full bg-white px-5 py-2 text-xs font-bold uppercase tracking-wider text-[#F97316] shadow-lg">
            Drop Image onto 3D Jersey
          </div>
        </div>
      )}

      {!isLoaded && !loadError && (
        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center gap-3">
          <div className="h-11 w-11 animate-spin rounded-full border-[3px] border-[#CBD5E1] border-t-[#F97316]" />
          <div className="rounded-full border border-[#E2E6EC] bg-white/90 px-4 py-1.5 text-xs font-semibold tracking-wide text-[#14161A] shadow-sm">
            Loading 3D kit{loadProgress > 0 ? ` · ${loadProgress}%` : "..."}
          </div>
        </div>
      )}

      {loadError && (
        <div className="absolute inset-0 flex items-center justify-center p-6">
          <div className="max-w-sm rounded-2xl border border-red-200 bg-white p-5 text-center shadow-lg">
            <p className="text-sm font-semibold text-[#14161A]">
              3D Model Unavailable
            </p>
            <p className="mt-1.5 text-xs text-[#64748B]">{loadError}</p>
            <button
              type="button"
              onClick={() => setReloadNonce((n) => n + 1)}
              className="mt-4 rounded-full bg-[#F97316] px-4 py-1.5 text-xs font-semibold text-white transition hover:bg-[#EA580C]"
            >
              Retry Load
            </button>
          </div>
        </div>
      )}
    </div>
  );
});
