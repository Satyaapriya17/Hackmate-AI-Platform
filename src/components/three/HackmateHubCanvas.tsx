import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

interface HackmateHubCanvasProps {
  introStage: number; // 1..5
  isIntroPlaying: boolean;
  isTransitioningOut: boolean;
}

function createStudioFloorTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const size = 1024;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');

  if (ctx) {
    ctx.clearRect(0, 0, size, size);
    const cx = size / 2;
    const cy = size / 2;

    const radii = [110, 200, 300, 410, 490];
    radii.forEach((r, idx) => {
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.strokeStyle =
        idx % 2 === 0 ? 'rgba(23, 42, 67, 0.14)' : 'rgba(23, 42, 67, 0.07)';
      ctx.lineWidth = idx === 2 ? 2 : 1.25;
      if (idx === 1 || idx === 3) {
        ctx.setLineDash([8, 12]);
      } else {
        ctx.setLineDash([]);
      }
      ctx.stroke();
    });

    ctx.setLineDash([]);
    for (let i = 0; i < 36; i++) {
      const angle = (i / 36) * Math.PI * 2;
      const inner = i % 3 === 0 ? 185 : 194;
      const outer = 205;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(angle) * inner, cy + Math.sin(angle) * inner);
      ctx.lineTo(cx + Math.cos(angle) * outer, cy + Math.sin(angle) * outer);
      ctx.strokeStyle = 'rgba(23, 42, 67, 0.16)';
      ctx.lineWidth = i % 3 === 0 ? 2 : 1;
      ctx.stroke();
    }
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = maxAnisotropy;
  return texture;
}

function createContactShadowTexture(): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const grad = ctx.createRadialGradient(
      size / 2,
      size / 2,
      12,
      size / 2,
      size / 2,
      size / 2
    );
    grad.addColorStop(0, 'rgba(23, 42, 67, 0.30)');
    grad.addColorStop(0.45, 'rgba(23, 42, 67, 0.12)');
    grad.addColorStop(1, 'rgba(23, 42, 67, 0.0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createMiniMonitorTexture(seedIndex: number): {
  texture: THREE.CanvasTexture;
  redraw: (t: number) => void;
} {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 160;
  const ctx = canvas.getContext('2d');
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;

  const redraw = (t: number) => {
    if (!ctx) return;
    ctx.fillStyle = '#0F1F33';
    ctx.fillRect(0, 0, 256, 160);

    ctx.strokeStyle = 'rgba(137, 179, 219, 0.55)';
    ctx.lineWidth = 4;
    ctx.strokeRect(4, 4, 248, 152);

    ctx.fillStyle = 'rgba(245, 239, 227, 0.14)';
    ctx.fillRect(14, 14, 228, 18);

    for (let i = 0; i < 5; i++) {
      const barWidth = 65 + Math.sin(t * 1.4 + seedIndex * 1.3 + i * 0.9) * 38;
      ctx.fillStyle = i === 0 ? '#9DC2E6' : 'rgba(245, 239, 227, 0.72)';
      ctx.fillRect(18, 44 + i * 19, Math.max(24, barWidth), 9);
    }

    ctx.beginPath();
    ctx.strokeStyle = '#9DC2E6';
    ctx.lineWidth = 2.5;
    for (let x = 148; x <= 236; x += 6) {
      const y = 96 + Math.sin((x - 148) * 0.09 + t * 2.2 + seedIndex) * 22;
      if (x === 148) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();

    texture.needsUpdate = true;
  };

  redraw(0);
  return { texture, redraw };
}

export const HackmateHubCanvas: React.FC<HackmateHubCanvasProps> = ({
  introStage,
  isIntroPlaying,
  isTransitioningOut,
}) => {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [webglFailed, setWebglFailed] = useState(false);

  const propsRef = useRef({
    introStage,
    isIntroPlaying,
    isTransitioningOut,
  });
  propsRef.current = {
    introStage,
    isIntroPlaying,
    isTransitioningOut,
  };

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = (() => {
      try {
        const probeCanvas = document.createElement('canvas');
        const gl =
          probeCanvas.getContext('webgl2') || probeCanvas.getContext('webgl');
        if (!gl) return true;
        const ext = gl.getExtension('WEBGL_debug_renderer_info');
        const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
        const gpu = String(gl.getParameter(param));
        gl.getExtension('WEBGL_lose_context')?.loseContext();
        return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
      } catch {
        return true;
      }
    })();

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        powerPreference: 'high-performance',
        alpha: false,
      });
    } catch {
      setWebglFailed(true);
      return;
    }

    const width = container.clientWidth || window.innerWidth;
    const height = container.clientHeight || window.innerHeight;

    renderer.setSize(width, height);
    renderer.setPixelRatio(
      isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2)
    );
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';

    container.appendChild(renderer.domElement);

    const onContextLost = (e: Event) => {
      e.preventDefault();
      setWebglFailed(true);
    };
    const onContextRestored = () => {
      setWebglFailed(false);
    };
    renderer.domElement.addEventListener('webglcontextlost', onContextLost);
    renderer.domElement.addEventListener(
      'webglcontextrestored',
      onContextRestored
    );

    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#F5EFE3');
    scene.fog = new THREE.FogExp2(0xf5efe3, 0.025);

    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const roomEnv = new RoomEnvironment();
    const envTarget = pmremGenerator.fromScene(roomEnv, 0.04);
    scene.environment = envTarget.texture;
    roomEnv.dispose();
    pmremGenerator.dispose();

    const camera = new THREE.PerspectiveCamera(40, width / height, 0.1, 100);
    camera.position.set(0, 1.45, 10.8);
    camera.lookAt(0, 0.1, 0);

    // 3-Point Studio Lighting
    const hemiLight = new THREE.HemisphereLight(0xe5eef8, 0xd8cbb4, 1.18);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(0xfff5e6, 2.25);
    keyLight.position.set(6.5, 9.5, 7.5);
    keyLight.castShadow = !isSoftwareGl;
    keyLight.shadow.mapSize.width = 1024;
    keyLight.shadow.mapSize.height = 1024;
    keyLight.shadow.camera.near = 1;
    keyLight.shadow.camera.far = 30;
    keyLight.shadow.camera.left = -7;
    keyLight.shadow.camera.right = 7;
    keyLight.shadow.camera.top = 7;
    keyLight.shadow.camera.bottom = -7;
    keyLight.shadow.bias = -0.0005;
    keyLight.shadow.normalBias = 0.02;
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0x9ec0e6, 1.15);
    rimLight.position.set(-7, 4, -6);
    scene.add(rimLight);

    // Strict 60-30-10 PBR Materials (Cream, Deep Navy, Brushed Steel, Soft Ice Accent)
    const navyAnodizedMat = new THREE.MeshPhysicalMaterial({
      color: 0x172a43,
      roughness: 0.28,
      metalness: 0.78,
      clearcoat: 0.35,
      clearcoatRoughness: 0.25,
    });

    const navyMatteMat = new THREE.MeshStandardMaterial({
      color: 0x1d3350,
      roughness: 0.58,
      metalness: 0.22,
    });

    const creamStoneMat = new THREE.MeshStandardMaterial({
      color: 0xefe7d6,
      roughness: 0.72,
      metalness: 0.05,
    });

    const creamAccentMat = new THREE.MeshStandardMaterial({
      color: 0xfaf7f0,
      roughness: 0.42,
      metalness: 0.12,
    });

    const brushedTitaniumMat = new THREE.MeshPhysicalMaterial({
      color: 0x8ea4bd,
      roughness: 0.22,
      metalness: 0.88,
      anisotropy: 0.75,
    });

    const glowIceMat = new THREE.MeshStandardMaterial({
      color: 0x8db6df,
      emissive: 0x5c8ec2,
      emissiveIntensity: 1.2,
      roughness: 0.2,
      metalness: 0.1,
    });

    const domeGlassMat = new THREE.MeshPhysicalMaterial({
      color: 0xf5efe3,
      roughness: 0.08,
      metalness: 0.0,
      transmission: isSoftwareGl ? 0 : 0.72,
      transparent: true,
      opacity: isSoftwareGl ? 0.22 : 0.94,
      ior: 1.46,
      thickness: 0.45,
      clearcoat: 1.0,
      clearcoatRoughness: 0.06,
      depthWrite: false,
    });

    const disposables: Array<{ dispose: () => void }> = [
      envTarget,
      navyAnodizedMat,
      navyMatteMat,
      creamStoneMat,
      creamAccentMat,
      brushedTitaniumMat,
      glowIceMat,
      domeGlassMat,
    ];

    const masterGroup = new THREE.Group();
    scene.add(masterGroup);

    // -------------------------------------------------------------
    // 1. FUTURISTIC CITY ARCHITECTURE SKYLINE + STUDIO FLOOR
    // -------------------------------------------------------------
    const architectureGroup = new THREE.Group();
    masterGroup.add(architectureGroup);

    const maxAniso = renderer.capabilities.getMaxAnisotropy();
    const floorTex = createStudioFloorTexture(maxAniso);
    const contactTex = createContactShadowTexture();
    disposables.push(floorTex, contactTex);

    const floorGeo = new THREE.PlaneGeometry(16, 16);
    const floorMat = new THREE.MeshBasicMaterial({
      map: floorTex,
      transparent: true,
      opacity: 0.85,
      depthWrite: false,
    });
    const floorDial = new THREE.Mesh(floorGeo, floorMat);
    floorDial.rotation.x = -Math.PI / 2;
    floorDial.position.y = -2.25;
    architectureGroup.add(floorDial);
    disposables.push(floorGeo, floorMat);

    const shadowGeo = new THREE.PlaneGeometry(5.6, 5.6);
    const shadowMat = new THREE.MeshBasicMaterial({
      map: contactTex,
      transparent: true,
      opacity: 0.55,
      depthWrite: false,
    });
    const contactShadow = new THREE.Mesh(shadowGeo, shadowMat);
    contactShadow.rotation.x = -Math.PI / 2;
    contactShadow.position.y = -2.23;
    architectureGroup.add(contactShadow);
    disposables.push(shadowGeo, shadowMat);

    // Futuristic architectural skyline towers curving around background horizon
    const cityGroup = new THREE.Group();
    architectureGroup.add(cityGroup);

    const towerSpecs = [
      { x: -7.8, z: -6.4, w: 0.82, h: 4.8, d: 0.82, mat: creamStoneMat },
      { x: -6.4, z: -7.2, w: 0.95, h: 6.2, d: 0.95, mat: navyMatteMat },
      { x: -5.1, z: -6.0, w: 0.65, h: 3.9, d: 0.65, mat: creamAccentMat },
      { x: -3.9, z: -7.8, w: 1.05, h: 5.5, d: 0.88, mat: navyMatteMat },
      { x: -2.4, z: -8.6, w: 0.8, h: 4.2, d: 0.8, mat: creamStoneMat },
      { x: 2.5, z: -8.5, w: 0.85, h: 4.6, d: 0.85, mat: creamStoneMat },
      { x: 4.0, z: -7.6, w: 1.02, h: 5.9, d: 0.88, mat: navyMatteMat },
      { x: 5.3, z: -6.1, w: 0.68, h: 3.7, d: 0.68, mat: creamAccentMat },
      { x: 6.6, z: -7.0, w: 0.96, h: 6.4, d: 0.96, mat: navyMatteMat },
      { x: 8.0, z: -6.2, w: 0.8, h: 4.5, d: 0.8, mat: creamStoneMat },
    ];

    const spireGeo = new THREE.CylinderGeometry(0.02, 0.05, 0.85, 8);
    const bandGeo = new THREE.BoxGeometry(1.04, 0.06, 1.04);
    disposables.push(spireGeo, bandGeo);

    const cityTowers: THREE.Group[] = [];
    towerSpecs.forEach((spec, idx) => {
      const tower = new THREE.Group();
      tower.position.set(spec.x, -2.25, spec.z);

      const bodyGeo = new THREE.BoxGeometry(spec.w, spec.h, spec.d);
      const body = new THREE.Mesh(bodyGeo, spec.mat);
      body.position.y = spec.h / 2;
      tower.add(body);
      disposables.push(bodyGeo);

      // Architectural crown trim
      const capGeo = new THREE.BoxGeometry(spec.w * 0.78, 0.24, spec.d * 0.78);
      const cap = new THREE.Mesh(capGeo, brushedTitaniumMat);
      cap.position.y = spec.h + 0.12;
      tower.add(cap);
      disposables.push(capGeo);

      // Subtle glowing horizontal beacon band
      const band = new THREE.Mesh(bandGeo, glowIceMat);
      band.scale.set(spec.w * 0.98, 1, spec.d * 0.98);
      band.position.y = spec.h * 0.82;
      tower.add(band);

      if (idx % 2 === 1) {
        const spire = new THREE.Mesh(spireGeo, brushedTitaniumMat);
        spire.position.y = spec.h + 0.64;
        tower.add(spire);
      }

      cityGroup.add(tower);
      cityTowers.push(tower);
    });

    // Sweeping architectural cantilevered arches
    const archCurveLeft = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-6.4, -2.25, -3.9),
      new THREE.Vector3(-4.9, -0.35, -3.5),
      new THREE.Vector3(-2.1, 0.72, -3.2),
      new THREE.Vector3(1.2, 0.84, -3.4),
    ]);
    const archGeoLeft = new THREE.TubeGeometry(archCurveLeft, 48, 0.08, 12, false);
    const archLeft = new THREE.Mesh(archGeoLeft, navyAnodizedMat);
    architectureGroup.add(archLeft);
    disposables.push(archGeoLeft);

    const archCurveRight = new THREE.CatmullRomCurve3([
      new THREE.Vector3(6.5, -2.25, -4.2),
      new THREE.Vector3(5.0, -0.45, -3.6),
      new THREE.Vector3(2.2, 0.58, -3.1),
      new THREE.Vector3(-1.0, 0.68, -3.3),
    ]);
    const archGeoRight = new THREE.TubeGeometry(archCurveRight, 48, 0.06, 12, false);
    const archRight = new THREE.Mesh(archGeoRight, brushedTitaniumMat);
    architectureGroup.add(archRight);
    disposables.push(archGeoRight);

    // -------------------------------------------------------------
    // 2. ABSTRACT FLOATING GEOMETRIC OBJECTS & NETWORK NODES
    // -------------------------------------------------------------
    const networkGroup = new THREE.Group();
    masterGroup.add(networkGroup);

    const nodeCount = 38;
    const nodePositions: THREE.Vector3[] = [];
    for (let i = 0; i < nodeCount; i++) {
      const angle = (i / nodeCount) * Math.PI * 2 * 2.3;
      const radius = 3.2 + (i % 5) * 0.95;
      const y = ((i % 7) - 3) * 0.72 + Math.sin(i * 1.7) * 0.35;
      const z = -2.2 - (i % 4) * 1.05 + Math.cos(angle) * 0.9;
      nodePositions.push(new THREE.Vector3(Math.cos(angle) * radius, y, z));
    }

    const nodeGeo = new THREE.OctahedronGeometry(0.085, 1);
    const nodeInstanced = new THREE.InstancedMesh(nodeGeo, glowIceMat, nodeCount);
    nodeInstanced.frustumCulled = false;
    const dummy = new THREE.Object3D();
    nodePositions.forEach((pos, idx) => {
      dummy.position.copy(pos);
      const s = 0.75 + (idx % 3) * 0.32;
      dummy.scale.setScalar(s);
      dummy.updateMatrix();
      nodeInstanced.setMatrixAt(idx, dummy.matrix);
    });
    nodeInstanced.instanceMatrix.needsUpdate = true;
    nodeInstanced.computeBoundingSphere();
    networkGroup.add(nodeInstanced);
    disposables.push(nodeGeo);

    const latticePoints: number[] = [];
    for (let i = 0; i < nodeCount; i++) {
      for (let j = i + 1; j < nodeCount; j++) {
        if (nodePositions[i].distanceTo(nodePositions[j]) < 2.85) {
          latticePoints.push(
            nodePositions[i].x,
            nodePositions[i].y,
            nodePositions[i].z,
            nodePositions[j].x,
            nodePositions[j].y,
            nodePositions[j].z
          );
        }
      }
    }
    const latticeGeo = new THREE.BufferGeometry();
    latticeGeo.setAttribute(
      'position',
      new THREE.Float32BufferAttribute(latticePoints, 3)
    );
    const latticeMat = new THREE.LineBasicMaterial({
      color: 0x172a43,
      transparent: true,
      opacity: 0.16,
    });
    const latticeLines = new THREE.LineSegments(latticeGeo, latticeMat);
    networkGroup.add(latticeLines);
    disposables.push(latticeGeo, latticeMat);

    // Abstract floating geometric sculptures (composite 3-part gyro/polyhedra)
    const floatingGeos: Array<{ group: THREE.Group; baseY: number; speed: number; phase: number }> = [];
    const geoPositions: Array<[number, number, number]> = [
      [-3.5, 0.85, -0.4],
      [3.55, 0.78, -0.3],
      [-3.1, -1.05, 0.6],
      [3.2, -0.95, 0.7],
    ];
    const icoGeo = new THREE.IcosahedronGeometry(0.24, 0);
    const geoRingGeo = new THREE.TorusGeometry(0.36, 0.022, 10, 32);
    const pinGeo = new THREE.ConeGeometry(0.06, 0.18, 6);
    disposables.push(icoGeo, geoRingGeo, pinGeo);

    geoPositions.forEach(([x, y, z], idx) => {
      const g = new THREE.Group();
      g.position.set(x, y, z);

      const core = new THREE.Mesh(icoGeo, idx % 2 === 0 ? navyAnodizedMat : creamAccentMat);
      g.add(core);

      const ring = new THREE.Mesh(geoRingGeo, brushedTitaniumMat);
      ring.rotation.x = Math.PI * 0.28 * (idx + 1);
      g.add(ring);

      const accent = new THREE.Mesh(pinGeo, glowIceMat);
      accent.position.y = 0.32;
      g.add(accent);

      networkGroup.add(g);
      floatingGeos.push({ group: g, baseY: y, speed: 0.55 + idx * 0.12, phase: idx * 1.4 });
    });

    // -------------------------------------------------------------
    // 3. CENTRAL 3D PROJECT HUB + MINIATURE HACKATHON WORKSPACE
    // -------------------------------------------------------------
    const hubRoot = new THREE.Group();
    hubRoot.position.set(0, -0.22, 0);
    masterGroup.add(hubRoot);

    const plinthGeo = new THREE.CylinderGeometry(1.48, 1.66, 0.22, 48);
    const plinthMesh = new THREE.Mesh(plinthGeo, creamStoneMat);
    plinthMesh.position.y = -1.16;
    plinthMesh.receiveShadow = !isSoftwareGl;
    plinthMesh.castShadow = !isSoftwareGl;
    hubRoot.add(plinthMesh);

    const collarGeo = new THREE.CylinderGeometry(1.36, 1.44, 0.12, 48);
    const collarMesh = new THREE.Mesh(collarGeo, navyAnodizedMat);
    collarMesh.position.y = -0.99;
    hubRoot.add(collarMesh);

    const trimRingGeo = new THREE.TorusGeometry(1.41, 0.025, 16, 64);
    const trimRing = new THREE.Mesh(trimRingGeo, brushedTitaniumMat);
    trimRing.rotation.x = Math.PI / 2;
    trimRing.position.y = -0.93;
    hubRoot.add(trimRing);
    disposables.push(plinthGeo, collarGeo, trimRingGeo);

    const outerRingGeo = new THREE.TorusGeometry(1.92, 0.042, 16, 80);
    const outerRing = new THREE.Mesh(outerRingGeo, navyAnodizedMat);
    outerRing.castShadow = !isSoftwareGl;
    hubRoot.add(outerRing);

    const midRingGeo = new THREE.TorusGeometry(1.66, 0.026, 16, 72);
    const midRing = new THREE.Mesh(midRingGeo, brushedTitaniumMat);
    midRing.rotation.x = Math.PI / 3;
    hubRoot.add(midRing);

    const innerEquatorialGeo = new THREE.TorusGeometry(1.44, 0.018, 12, 64);
    const innerEquatorial = new THREE.Mesh(innerEquatorialGeo, glowIceMat);
    innerEquatorial.rotation.x = Math.PI / 2;
    innerEquatorial.position.y = -0.25;
    hubRoot.add(innerEquatorial);
    disposables.push(outerRingGeo, midRingGeo, innerEquatorialGeo);

    // Miniature Hackathon Workspace inside the Hub
    const miniWorkspace = new THREE.Group();
    miniWorkspace.position.y = -0.78;
    hubRoot.add(miniWorkspace);

    const tableTopGeo = new THREE.CylinderGeometry(0.96, 0.92, 0.08, 36);
    const tableTop = new THREE.Mesh(tableTopGeo, creamAccentMat);
    tableTop.position.y = 0.24;
    tableTop.castShadow = !isSoftwareGl;
    tableTop.receiveShadow = !isSoftwareGl;
    miniWorkspace.add(tableTop);

    const tableInlayGeo = new THREE.CylinderGeometry(0.55, 0.55, 0.084, 32);
    const tableInlay = new THREE.Mesh(tableInlayGeo, navyAnodizedMat);
    tableInlay.position.y = 0.242;
    miniWorkspace.add(tableInlay);

    const tableColumnGeo = new THREE.CylinderGeometry(0.24, 0.34, 0.24, 24);
    const tableColumn = new THREE.Mesh(tableColumnGeo, navyMatteMat);
    tableColumn.position.y = 0.1;
    miniWorkspace.add(tableColumn);
    disposables.push(tableTopGeo, tableInlayGeo, tableColumnGeo);

    const monitorControllers: Array<{ redraw: (t: number) => void }> = [];
    const monitorGeo = new THREE.BoxGeometry(0.38, 0.23, 0.018);
    const standGeo = new THREE.CylinderGeometry(0.016, 0.024, 0.12, 8);
    const seatGeo = new THREE.CapsuleGeometry(0.065, 0.07, 4, 10);
    disposables.push(monitorGeo, standGeo, seatGeo);

    for (let i = 0; i < 4; i++) {
      const angle = (i / 4) * Math.PI * 2 + Math.PI / 4;
      const podGroup = new THREE.Group();
      podGroup.position.set(Math.cos(angle) * 0.68, 0.28, Math.sin(angle) * 0.68);
      podGroup.rotation.y = -angle + Math.PI / 2;

      const { texture, redraw } = createMiniMonitorTexture(i);
      disposables.push(texture);
      monitorControllers.push({ redraw });

      const screenMat = new THREE.MeshStandardMaterial({
        map: texture,
        emissiveMap: texture,
        emissive: 0xffffff,
        emissiveIntensity: 0.72,
        roughness: 0.2,
        metalness: 0.1,
      });
      disposables.push(screenMat);

      const monitor = new THREE.Mesh(monitorGeo, screenMat);
      monitor.position.set(0, 0.16, 0);
      monitor.rotation.x = -0.18;
      podGroup.add(monitor);

      const stand = new THREE.Mesh(standGeo, brushedTitaniumMat);
      stand.position.set(0, 0.05, -0.02);
      podGroup.add(stand);

      const seat = new THREE.Mesh(seatGeo, navyMatteMat);
      seat.position.set(0, 0.01, 0.24);
      podGroup.add(seat);

      miniWorkspace.add(podGroup);
    }

    const coreGroup = new THREE.Group();
    coreGroup.position.set(0, 0.68, 0);
    miniWorkspace.add(coreGroup);

    const coreCrystalGeo = new THREE.OctahedronGeometry(0.24, 0);
    const coreCrystal = new THREE.Mesh(coreCrystalGeo, glowIceMat);
    coreGroup.add(coreCrystal);

    const coreWireGeo = new THREE.EdgesGeometry(new THREE.OctahedronGeometry(0.32, 0));
    const coreWireMat = new THREE.LineBasicMaterial({
      color: 0x172a43,
      transparent: true,
      opacity: 0.7,
    });
    const coreWire = new THREE.LineSegments(coreWireGeo, coreWireMat);
    coreGroup.add(coreWire);
    disposables.push(coreCrystalGeo, coreWireGeo, coreWireMat);

    const coreLight = new THREE.PointLight(0x8db6df, 2.2, 4.2, 1.5);
    coreLight.position.set(0, 0.7, 0);
    miniWorkspace.add(coreLight);

    const miniOrbitGroup = new THREE.Group();
    miniOrbitGroup.position.y = 0.62;
    miniWorkspace.add(miniOrbitGroup);
    const capsuleGeo = new THREE.SphereGeometry(0.036, 10, 10);
    disposables.push(capsuleGeo);
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const orb = new THREE.Mesh(
        capsuleGeo,
        i % 2 === 0 ? glowIceMat : navyAnodizedMat
      );
      orb.position.set(
        Math.cos(a) * 0.95,
        Math.sin(a * 2) * 0.08,
        Math.sin(a) * 0.95
      );
      miniOrbitGroup.add(orb);
    }

    const domeGeo = new THREE.SphereGeometry(
      1.38,
      40,
      28,
      0,
      Math.PI * 2,
      0,
      Math.PI * 0.68
    );
    const domeMesh = new THREE.Mesh(domeGeo, domeGlassMat);
    domeMesh.position.y = -0.58;
    domeMesh.renderOrder = 3;
    hubRoot.add(domeMesh);
    disposables.push(domeGeo);

    // -------------------------------------------------------------
    // 4. ANIMATED 3D HACKMATE LOGO EMBLEM (Stage 1 -> Morphs to Title)
    // -------------------------------------------------------------
    const logo3DGroup = new THREE.Group();
    logo3DGroup.position.set(0, 0.35, 1.65);
    masterGroup.add(logo3DGroup);

    // Sculptural 3D "H" + hexagonal collar emblem
    const logoHexGeo = new THREE.TorusGeometry(0.74, 0.045, 12, 6);
    const logoHex = new THREE.Mesh(logoHexGeo, brushedTitaniumMat);
    logoHex.rotation.z = Math.PI / 6;
    logo3DGroup.add(logoHex);

    const pillarGeo = new THREE.BoxGeometry(0.14, 0.72, 0.14);
    const crossGeo = new THREE.BoxGeometry(0.46, 0.14, 0.14);
    const coreDotGeo = new THREE.OctahedronGeometry(0.12, 0);
    disposables.push(logoHexGeo, pillarGeo, crossGeo, coreDotGeo);

    const leftPillar = new THREE.Mesh(pillarGeo, navyAnodizedMat);
    leftPillar.position.set(-0.22, 0, 0);
    const rightPillar = new THREE.Mesh(pillarGeo, navyAnodizedMat);
    rightPillar.position.set(0.22, 0, 0);
    const crossBridge = new THREE.Mesh(crossGeo, navyAnodizedMat);
    const centerNode = new THREE.Mesh(coreDotGeo, glowIceMat);
    centerNode.position.set(0, 0, 0.1);

    logo3DGroup.add(leftPillar, rightPillar, crossBridge, centerNode);

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    // -------------------------------------------------------------
    // 5. POINTER INTERACTION & DEVICE TIERING
    // -------------------------------------------------------------
    const pointerTarget = { x: 0, y: 0 };
    const pointerSmooth = { x: 0, y: 0 };

    const onPointerMove = (e: PointerEvent) => {
      const rect = renderer.domElement.getBoundingClientRect();
      if (rect.width === 0 || rect.height === 0) return;
      const nx = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      const ny = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      pointerTarget.x = THREE.MathUtils.clamp(nx, -1, 1);
      pointerTarget.y = THREE.MathUtils.clamp(ny, -1, 1);
    };

    window.addEventListener('pointermove', onPointerMove, { passive: true });

    const reducedMotionQuery =
      typeof window !== 'undefined' && typeof window.matchMedia === 'function'
        ? window.matchMedia('(prefers-reduced-motion: reduce)')
        : null;
    let prefersReducedMotion = Boolean(reducedMotionQuery?.matches);

    let viewportWidth = width;
    const applyDeviceTier = (w: number) => {
      const isMobile = w < 768;
      const isTablet = w >= 768 && w < 1024;
      nodeInstanced.count = isMobile ? 12 : isTablet ? 22 : nodeCount;
      miniOrbitGroup.visible = !isMobile;
      cityTowers.forEach((tower, i) => {
        tower.visible = isMobile ? i % 2 === 0 : true;
      });
      renderer.shadowMap.enabled = !isSoftwareGl && !isMobile && !isTablet;
      const maxDpr = isMobile || isTablet ? 1.5 : 2;
      renderer.setPixelRatio(
        isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, maxDpr)
      );
    };

    const onResize = () => {
      if (!container) return;
      const w = container.clientWidth || window.innerWidth;
      const h = container.clientHeight || window.innerHeight;
      viewportWidth = w;
      applyDeviceTier(w);
      camera.aspect = w / Math.max(1, h);
      camera.position.z = w < 768 ? 11.4 : w < 1100 ? 11.0 : 10.6;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
      if (prefersReducedMotion) {
        renderSingleStaticFrame();
      }
    };
    window.addEventListener('resize', onResize);
    const resizeObserver =
      typeof ResizeObserver !== 'undefined' ? new ResizeObserver(onResize) : null;
    resizeObserver?.observe(container);

    // -------------------------------------------------------------
    // 6. ANIMATION LOOP WITH SOFTWARE-WEBGL PACING & REDUCED MOTION
    // -------------------------------------------------------------
    const clock = new THREE.Clock();
    let frameId = 0;
    let lastMonitorDraw = 0;

    let envReveal =
      propsRef.current.isIntroPlaying && !prefersReducedMotion ? 0.15 : 1;
    let hubReveal =
      propsRef.current.isIntroPlaying && !prefersReducedMotion ? 0.08 : 1;
    let logoMorph =
      propsRef.current.introStage >= 2 || !propsRef.current.isIntroPlaying
        ? 1
        : 0;
    let transitionZoom = 0;

    function renderSingleStaticFrame() {
      const isCompact = viewportWidth < 1024;
      architectureGroup.scale.setScalar(1);
      networkGroup.scale.setScalar(1);
      hubRoot.scale.setScalar(0.92);
      hubRoot.position.y = isCompact ? -0.45 : -0.35;
      logo3DGroup.visible = false;
      camera.position.set(
        0,
        isCompact ? 1.25 : 1.48,
        viewportWidth < 768 ? 11.4 : viewportWidth < 1100 ? 11.0 : 10.6
      );
      camera.lookAt(0, isCompact ? -0.15 : 0.18, 0);
      masterGroup.updateMatrixWorld(true);
      camera.updateMatrixWorld(true);
      renderer.render(scene, camera);
    }

    onResize();

    function afterDraw(cb: () => void) {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      if (!gl || typeof gl.fenceSync !== 'function') {
        frameId = window.setTimeout(cb, 80);
        return;
      }
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        const state = sync
          ? gl.getSyncParameter(sync, gl.SYNC_STATUS)
          : gl.SIGNALED;
        if (state === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    }

    const tick = () => {
      const rawDelta = clock.getDelta();
      const delta = Math.min(rawDelta, 0.28);
      const elapsed = clock.getElapsedTime();
      const {
        introStage: stage,
        isIntroPlaying: introActive,
        isTransitioningOut: leaving,
      } = propsRef.current;

      const targetEnv = stage >= 3 || !introActive ? 1 : 0.25;
      const targetHub = stage >= 3 || !introActive ? 1 : 0.15;
      const targetLogoMorph = stage >= 2 || !introActive ? 1 : 0;

      if (!introActive && stage >= 5) {
        envReveal = 1;
        hubReveal = 1;
        logoMorph = 1;
      } else {
        const revealAlpha = Math.min(1, Math.max(0.18, rawDelta * 5.2));
        envReveal = THREE.MathUtils.lerp(envReveal, targetEnv, revealAlpha);
        hubReveal = THREE.MathUtils.lerp(hubReveal, targetHub, revealAlpha);
        logoMorph = THREE.MathUtils.lerp(logoMorph, targetLogoMorph, revealAlpha);
      }

      transitionZoom = THREE.MathUtils.damp(
        transitionZoom,
        leaving ? 1 : 0,
        7,
        delta
      );

      architectureGroup.scale.setScalar(0.84 + 0.16 * envReveal);
      networkGroup.scale.setScalar(0.72 + 0.28 * envReveal);

      const isCompact = viewportWidth < 1024;
      const baseHubY = isCompact ? -0.45 : -0.35;
      hubRoot.scale.setScalar(hubReveal * (0.92 + transitionZoom * 0.18));
      hubRoot.position.y = baseHubY - (1 - hubReveal) * 0.3;

      // Stage 1: 3D HACKMATE logo emblem prominent at center, then ascends & transforms into title
      if (stage < 4 && introActive) {
        logo3DGroup.visible = true;
        const crestScale = THREE.MathUtils.lerp(1.22, 0.28, logoMorph);
        logo3DGroup.scale.setScalar(crestScale);
        logo3DGroup.position.y = THREE.MathUtils.lerp(0.35, 1.85, logoMorph);
        logo3DGroup.rotation.y = elapsed * 1.45;
      } else {
        logo3DGroup.visible = false;
      }

      pointerSmooth.x = THREE.MathUtils.damp(
        pointerSmooth.x,
        pointerTarget.x,
        4.2,
        delta
      );
      pointerSmooth.y = THREE.MathUtils.damp(
        pointerSmooth.y,
        pointerTarget.y,
        4.2,
        delta
      );

      masterGroup.rotation.y = THREE.MathUtils.damp(
        masterGroup.rotation.y,
        pointerSmooth.x * 0.16,
        5,
        delta
      );
      masterGroup.rotation.x = THREE.MathUtils.damp(
        masterGroup.rotation.x,
        -pointerSmooth.y * 0.08,
        5,
        delta
      );

      const baseCamZ =
        viewportWidth < 768 ? 11.4 : viewportWidth < 1100 ? 11.0 : 10.6;
      camera.position.x = THREE.MathUtils.damp(
        camera.position.x,
        pointerSmooth.x * 0.52,
        3.5,
        delta
      );
      camera.position.y = THREE.MathUtils.damp(
        camera.position.y,
        (isCompact ? 1.25 : 1.48) + pointerSmooth.y * 0.25 - transitionZoom * 0.3,
        3.5,
        delta
      );
      camera.position.z = THREE.MathUtils.damp(
        camera.position.z,
        baseCamZ - transitionZoom * 4.2,
        5.5,
        delta
      );
      camera.lookAt(0, isCompact ? -0.15 : 0.18, 0);

      // Animate central hub & workspace
      outerRing.rotation.y = elapsed * 0.24;
      outerRing.rotation.x = Math.sin(elapsed * 0.32) * 0.28 + 0.35;
      midRing.rotation.z = -elapsed * 0.32;
      midRing.rotation.y = elapsed * 0.18;

      miniWorkspace.rotation.y = elapsed * 0.14;
      coreGroup.rotation.y = -elapsed * 0.55;
      coreGroup.rotation.z = Math.sin(elapsed * 0.8) * 0.14;
      coreGroup.position.y = 0.68 + Math.sin(elapsed * 1.6) * 0.045;
      miniOrbitGroup.rotation.y = elapsed * 0.85;

      // Floating geometric sculptures
      for (let i = 0; i < floatingGeos.length; i++) {
        const fg = floatingGeos[i];
        fg.group.position.y = fg.baseY + Math.sin(elapsed * fg.speed + fg.phase) * 0.14;
        fg.group.rotation.y = elapsed * 0.42 * (i % 2 === 0 ? 1 : -1);
        fg.group.rotation.x = Math.sin(elapsed * 0.3 + fg.phase) * 0.22;
      }

      if (elapsed - lastMonitorDraw > 0.085) {
        lastMonitorDraw = elapsed;
        for (let i = 0; i < monitorControllers.length; i++) {
          monitorControllers[i].redraw(elapsed);
        }
      }

      renderer.render(scene, camera);

      if (prefersReducedMotion) {
        renderSingleStaticFrame();
        return;
      }

      if (isSoftwareGl) {
        afterDraw(tick);
      } else {
        frameId = requestAnimationFrame(tick);
      }
    };

    const onReducedMotionChange = (e: MediaQueryListEvent) => {
      prefersReducedMotion = e.matches;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      if (prefersReducedMotion) {
        renderSingleStaticFrame();
      } else {
        clock.getDelta();
        tick();
      }
    };
    reducedMotionQuery?.addEventListener?.('change', onReducedMotionChange);

    if (prefersReducedMotion) {
      renderSingleStaticFrame();
    } else {
      tick();
    }

    return () => {
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      resizeObserver?.disconnect();
      reducedMotionQuery?.removeEventListener?.('change', onReducedMotionChange);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('resize', onResize);
      renderer.domElement.removeEventListener('webglcontextlost', onContextLost);
      renderer.domElement.removeEventListener(
        'webglcontextrestored',
        onContextRestored
      );

      disposables.forEach((d) => d.dispose());
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  return (
    <div className="relative w-full h-full overflow-hidden bg-[#F5EFE3]">
      <div ref={mountRef} className="w-full h-full" aria-hidden="true" />
      {webglFailed && (
        <div
          className="absolute inset-0 flex items-center justify-center bg-[#F5EFE3]"
          aria-hidden="true"
        >
          <svg
            viewBox="0 0 960 540"
            className="w-full max-w-4xl opacity-80"
            fill="none"
          >
            {/* Architectural skyline silhouette fallback */}
            <rect x="80" y="210" width="52" height="220" fill="#EAE0CE" stroke="#172A43" strokeOpacity="0.18" />
            <rect x="150" y="160" width="66" height="270" fill="#172A43" fillOpacity="0.1" stroke="#172A43" strokeOpacity="0.22" />
            <rect x="236" y="240" width="48" height="190" fill="#FAF7F0" stroke="#172A43" strokeOpacity="0.16" />
            <rect x="675" y="230" width="52" height="200" fill="#FAF7F0" stroke="#172A43" strokeOpacity="0.16" />
            <rect x="745" y="155" width="68" height="275" fill="#172A43" fillOpacity="0.1" stroke="#172A43" strokeOpacity="0.22" />
            <rect x="832" y="205" width="52" height="225" fill="#EAE0CE" stroke="#172A43" strokeOpacity="0.18" />
            {/* Central project hub schematic */}
            <circle cx="480" cy="310" r="165" stroke="#172A43" strokeOpacity="0.16" strokeWidth="1.5" strokeDasharray="6 8" />
            <circle cx="480" cy="310" r="112" stroke="#172A43" strokeOpacity="0.28" strokeWidth="1.8" />
            <circle cx="480" cy="310" r="70" fill="#FAF7F0" stroke="#172A43" strokeWidth="2" />
            <polygon points="480,264 522,310 480,356 438,310" stroke="#172A43" strokeWidth="2" fill="rgba(93,132,176,0.2)" />
            <circle cx="295" cy="240" r="7" fill="#172A43" />
            <circle cx="665" cy="240" r="7" fill="#172A43" />
            <circle cx="280" cy="375" r="7" fill="#5D84B0" />
            <circle cx="680" cy="375" r="7" fill="#5D84B0" />
          </svg>
        </div>
      )}
    </div>
  );
};
