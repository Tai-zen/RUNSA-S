import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';

export interface ScenePose {
  x: number;
  y: number;
  z: number;
  rotX: number;
  rotY: number;
  scale: number;
  ringX: string;
  ringY: string;
  ringScale: number;
  ringOpacity: number;
}

export function getScenePose(idx: number, mobile: boolean): ScenePose {
  if (mobile) {
    return (
      [
        {
          x: 0,
          y: 0.72,
          z: 0,
          rotX: 0.04,
          rotY: 0.08,
          scale: 0.66,
          ringX: '0px',
          ringY: '-16vh',
          ringScale: 1,
          ringOpacity: 0.96,
        },
        {
          x: 0.55,
          y: 1.05,
          z: -0.2,
          rotX: 0.06,
          rotY: -0.58,
          scale: 0.56,
          ringX: '75vw',
          ringY: '-18vh',
          ringScale: 0.85,
          ringOpacity: 0.25,
        },
        {
          x: 0.15,
          y: 0.85,
          z: 0.2,
          rotX: 0.18,
          rotY: -0.28,
          scale: 0.72,
          ringX: '10vw',
          ringY: '-42vh',
          ringScale: 1.05,
          ringOpacity: 0.9,
        },
        {
          x: 0,
          y: 1.08,
          z: 0,
          rotX: 0.03,
          rotY: 0.16,
          scale: 0.52,
          ringX: '0px',
          ringY: '-24vh',
          ringScale: 0.78,
          ringOpacity: 0.88,
        },
      ][idx] ?? {
        x: 0,
        y: 0.72,
        z: 0,
        rotX: 0.04,
        rotY: 0.08,
        scale: 0.66,
        ringX: '0px',
        ringY: '-16vh',
        ringScale: 1,
        ringOpacity: 0.96,
      }
    );
  }

  return (
    [
      {
        x: 0,
        y: 0.08,
        z: 0,
        rotX: 0.03,
        rotY: 0.08,
        scale: 1.0,
        ringX: '0px',
        ringY: '0px',
        ringScale: 1.0,
        ringOpacity: 0.96,
      },
      {
        x: 1.85,
        y: -0.02,
        z: 0.1,
        rotX: 0.04,
        rotY: -0.68,
        scale: 1.24,
        ringX: '85vw',
        ringY: '0px',
        ringScale: 1.0,
        ringOpacity: 0.22,
      },
      {
        x: 1.25,
        y: 0.28,
        z: 0.45,
        rotX: 0.2,
        rotY: -0.32,
        scale: 1.18,
        ringX: '19vw',
        ringY: '-40vh',
        ringScale: 1.06,
        ringOpacity: 0.94,
      },
      {
        x: 1.38,
        y: 0.04,
        z: 0,
        rotX: 0.02,
        rotY: -0.18,
        scale: 0.92,
        ringX: '21vw',
        ringY: '0px',
        ringScale: 0.78,
        ringOpacity: 0.92,
      },
    ][idx] ?? {
      x: 0,
      y: 0.08,
      z: 0,
      rotX: 0.03,
      rotY: 0.08,
      scale: 1.0,
      ringX: '0px',
      ringY: '0px',
      ringScale: 1.0,
      ringOpacity: 0.96,
    }
  );
}

function createShieldShape(scaleFactor = 1.0): THREE.Shape {
  const s = scaleFactor;
  const shape = new THREE.Shape();
  shape.moveTo(-1.12 * s, 1.38 * s);
  shape.quadraticCurveTo(0, 1.46 * s, 1.12 * s, 1.38 * s);
  shape.lineTo(1.06 * s, -0.18 * s);
  shape.bezierCurveTo(1.03 * s, -0.88 * s, 0.52 * s, -1.25 * s, 0, -1.48 * s);
  shape.bezierCurveTo(-0.52 * s, -1.25 * s, -1.03 * s, -0.88 * s, -1.06 * s, -0.18 * s);
  shape.closePath();
  return shape;
}

function createStarShape(outerR: number, innerR: number): THREE.Shape {
  const shape = new THREE.Shape();
  const spikes = 5;
  let rot = (Math.PI / 2) * 3;
  const step = Math.PI / spikes;
  shape.moveTo(0, outerR);
  for (let i = 0; i < spikes; i++) {
    shape.lineTo(Math.cos(rot + Math.PI) * outerR, Math.sin(rot + Math.PI) * outerR);
    rot += step;
    shape.lineTo(Math.cos(rot + Math.PI) * innerR, Math.sin(rot + Math.PI) * innerR);
    rot += step;
  }
  shape.closePath();
  return shape;
}

function createFrontShieldTexture(maxAniso: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 1280;
  const ctx = canvas.getContext('2d')!;

  const grad = ctx.createRadialGradient(512, 540, 60, 512, 620, 740);
  grad.addColorStop(0, '#0f52ba');
  grad.addColorStop(0.45, '#0b4197');
  grad.addColorStop(1, '#03163b');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 1024, 1280);

  ctx.save();
  ctx.translate(512, 575);
  for (let i = 0; i < 24; i++) {
    ctx.rotate((Math.PI * 2) / 24);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.032)';
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(-26, -780);
    ctx.lineTo(26, -780);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();

  ctx.save();
  ctx.strokeStyle = 'rgba(130, 185, 255, 0.14)';
  ctx.lineWidth = 1.6;
  for (let y = 160; y <= 1060; y += 90) {
    ctx.beginPath();
    ctx.moveTo(40, y);
    ctx.quadraticCurveTo(512, y + (y - 600) * 0.16, 984, y);
    ctx.stroke();
  }
  for (let x = -380; x <= 380; x += 95) {
    ctx.beginPath();
    ctx.moveTo(512 + x * 0.45, 40);
    ctx.quadraticCurveTo(512 + x * 1.45, 620, 512 + x * 0.45, 1240);
    ctx.stroke();
  }
  ctx.restore();

  ctx.save();
  ctx.fillStyle = 'rgba(95, 165, 255, 0.22)';
  ctx.strokeStyle = 'rgba(160, 210, 255, 0.18)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(395, 360);
  ctx.lineTo(540, 345);
  ctx.lineTo(635, 385);
  ctx.lineTo(645, 470);
  ctx.lineTo(720, 520);
  ctx.lineTo(675, 610);
  ctx.lineTo(640, 700);
  ctx.lineTo(585, 815);
  ctx.lineTo(525, 865);
  ctx.lineTo(475, 795);
  ctx.lineTo(455, 680);
  ctx.lineTo(420, 615);
  ctx.lineTo(350, 585);
  ctx.lineTo(318, 525);
  ctx.lineTo(340, 440);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.restore();

  ctx.save();
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffffff';
  ctx.shadowColor = 'rgba(0, 0, 0, 0.65)';
  ctx.shadowBlur = 12;
  ctx.shadowOffsetY = 4;
  ctx.font = '600 84px "Cormorant Garamond", Georgia, serif';
  ctx.fillText("REDEEMER'S", 512, 235);
  ctx.font = '600 76px "Cormorant Garamond", Georgia, serif';
  ctx.fillText('UNIVERSITY', 512, 316);
  ctx.restore();

  const tiers = [
    { w: 230, h: 48, y: 842, text: 'ONE' },
    { w: 300, h: 48, y: 890, text: 'BODY,' },
    { w: 370, h: 48, y: 938, text: 'ONE' },
    { w: 440, h: 52, y: 986, text: 'VISION' },
  ];
  tiers.forEach((t, i) => {
    const x = 512 - t.w / 2;
    ctx.fillStyle = i % 2 === 0 ? 'rgba(18, 92, 200, 0.92)' : 'rgba(12, 72, 165, 0.95)';
    ctx.fillRect(x, t.y, t.w, t.h);
    ctx.strokeStyle = 'rgba(140, 200, 255, 0.35)';
    ctx.lineWidth = 2;
    ctx.strokeRect(x, t.y, t.w, t.h);

    ctx.fillStyle = '#ffffff';
    ctx.font = '500 32px "Inter", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(t.text, 512, t.y + t.h / 2 + 1);
  });

  ctx.save();
  ctx.translate(222, 995);
  ctx.rotate(0.76);
  ctx.fillStyle = '#f8fafc';
  ctx.font = '500 44px "Cormorant Garamond", Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText("STUDENTS'", 0, 0);
  ctx.restore();

  ctx.save();
  ctx.translate(778, 995);
  ctx.rotate(-0.74);
  ctx.fillStyle = '#f8fafc';
  ctx.font = '500 44px "Cormorant Garamond", Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText('ASSOCIATION', 0, 0);
  ctx.restore();

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = Math.min(8, maxAniso || 4);
  return texture;
}

function createBackPlateTexture(maxAniso: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 1280;
  const ctx = canvas.getContext('2d')!;

  const grad = ctx.createLinearGradient(0, 0, 1024, 1280);
  grad.addColorStop(0, '#141923');
  grad.addColorStop(0.5, '#0b0e14');
  grad.addColorStop(1, '#10141c');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 1024, 1280);

  ctx.fillStyle = 'rgba(255,255,255,0.018)';
  for (let y = 0; y < 1280; y += 6) {
    ctx.fillRect(0, y, 1024, 1.5);
  }

  ctx.strokeStyle = 'rgba(227, 184, 62, 0.35)';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(512, 590, 290, 0, Math.PI * 2);
  ctx.stroke();

  ctx.textAlign = 'center';
  ctx.fillStyle = '#e3b83e';
  ctx.font = '600 96px "Cormorant Garamond", Georgia, serif';
  ctx.fillText('RUNSA', 512, 585);

  ctx.fillStyle = 'rgba(255, 255, 255, 0.72)';
  ctx.font = '400 28px "Inter", sans-serif';
  ctx.fillText('ONE BODY, ONE VISION', 512, 650);

  ctx.fillStyle = 'rgba(227, 184, 62, 0.65)';
  ctx.font = '400 22px "Inter", sans-serif';
  ctx.fillText('EDE · OSUN STATE', 512, 710);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.min(8, maxAniso || 4);
  return tex;
}

interface ThreeCrestProps {
  currentSlide: number;
  isOrbitMode: boolean;
  lightingMode: 'studio' | 'full';
}

export function ThreeCrest({ currentSlide, isOrbitMode, lightingMode }: ThreeCrestProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [fallbackActive, setFallbackActive] = useState(false);

  const stateRef = useRef({
    currentSlide,
    isOrbitMode,
    lightingMode,
    orbitRotX: 0.08,
    orbitRotY: 0,
    orbitZoom: 5.4,
    isDragging: false,
    dragPrevX: 0,
    dragPrevY: 0,
    mouseNormX: 0,
    mouseNormY: 0,
    currentPose: { x: 0, y: 0.08, z: 0, rotX: 0.03, rotY: 0.08, scale: 1.0 },
    targetPose: { x: 0, y: 0.08, z: 0, rotX: 0.03, rotY: 0.08, scale: 1.0 },
  });

  const lightsRef = useRef<{
    ambient?: THREE.AmbientLight;
    frontFill?: THREE.DirectionalLight;
    keyRim?: THREE.DirectionalLight;
  }>({});

  useEffect(() => {
    stateRef.current.currentSlide = currentSlide;
    stateRef.current.isOrbitMode = isOrbitMode;
    const mobile = window.innerWidth < 768;

    if (isOrbitMode) {
      stateRef.current.targetPose = {
        x: 0,
        y: 0,
        z: 0,
        rotX: stateRef.current.currentPose.rotX,
        rotY: stateRef.current.currentPose.rotY,
        scale: mobile ? 0.85 : 1.08,
      };
      stateRef.current.orbitRotX = stateRef.current.currentPose.rotX;
      stateRef.current.orbitRotY = stateRef.current.currentPose.rotY;
      stateRef.current.orbitZoom = 5.4;
    } else {
      const pose = getScenePose(currentSlide, mobile);
      stateRef.current.targetPose = {
        x: pose.x,
        y: pose.y,
        z: pose.z,
        rotX: pose.rotX,
        rotY: pose.rotY,
        scale: pose.scale,
      };
    }
  }, [currentSlide, isOrbitMode]);

  useEffect(() => {
    stateRef.current.lightingMode = lightingMode;
    const { ambient, frontFill, keyRim } = lightsRef.current;
    if (ambient && frontFill && keyRim) {
      if (lightingMode === 'full') {
        ambient.intensity = 1.05;
        frontFill.intensity = 1.45;
        keyRim.intensity = 2.0;
      } else {
        ambient.intensity = 0.38;
        frontFill.intensity = 0.55;
        keyRim.intensity = 2.5;
      }
    }
  }, [lightingMode]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = (() => {
      try {
        const gl = document.createElement('canvas').getContext('webgl2');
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
        alpha: true,
        antialias: !isSoftwareGl,
        powerPreference: 'high-performance',
      });
    } catch {
      setFallbackActive(true);
      return;
    }

    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(window.innerWidth, window.innerHeight);
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(38, window.innerWidth / window.innerHeight, 0.1, 100);
    camera.position.set(0, 0, 5.6);

    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const envTarget = pmremGenerator.fromScene(new RoomEnvironment(), 0.04);
    scene.environment = envTarget.texture;
    pmremGenerator.dispose();

    const ambientLight = new THREE.AmbientLight(0x1b2436, 0.38);
    scene.add(ambientLight);

    const keyRimLight = new THREE.DirectionalLight(0xfff1d6, 2.5);
    keyRimLight.position.set(4.5, 5.5, 4.2);
    scene.add(keyRimLight);

    const blueRimLight = new THREE.DirectionalLight(0x3b82f6, 1.35);
    blueRimLight.position.set(-5.0, 2.0, -3.5);
    scene.add(blueRimLight);

    const frontFillLight = new THREE.DirectionalLight(0xeef4ff, 0.55);
    frontFillLight.position.set(0, 0.6, 5.5);
    scene.add(frontFillLight);

    lightsRef.current = { ambient: ambientLight, frontFill: frontFillLight, keyRim: keyRimLight };

    const crestGroup = new THREE.Group();
    const disposables: Array<{ dispose: () => void }> = [];

    const goldMaterial = new THREE.MeshStandardMaterial({
      color: 0xe3b83e,
      metalness: 0.9,
      roughness: 0.25,
    });
    const whiteTrimMaterial = new THREE.MeshStandardMaterial({
      color: 0xf4f6f8,
      metalness: 0.15,
      roughness: 0.35,
    });
    disposables.push(goldMaterial, whiteTrimMaterial);

    const outerGeo = new THREE.ExtrudeGeometry(createShieldShape(1.0), {
      depth: 0.16,
      bevelEnabled: true,
      bevelThickness: 0.045,
      bevelSize: 0.04,
      bevelSegments: 5,
    });
    outerGeo.center();
    disposables.push(outerGeo);
    crestGroup.add(new THREE.Mesh(outerGeo, goldMaterial));

    const innerTrimGeo = new THREE.ExtrudeGeometry(createShieldShape(0.935), {
      depth: 0.04,
      bevelEnabled: true,
      bevelThickness: 0.012,
      bevelSize: 0.01,
      bevelSegments: 2,
    });
    innerTrimGeo.center();
    disposables.push(innerTrimGeo);
    const innerTrimMesh = new THREE.Mesh(innerTrimGeo, whiteTrimMaterial);
    innerTrimMesh.position.z = 0.098;
    crestGroup.add(innerTrimMesh);

    const faceGeo = new THREE.ShapeGeometry(createShieldShape(0.895), 32);
    faceGeo.computeBoundingBox();
    const bb = faceGeo.boundingBox!;
    const sizeX = bb.max.x - bb.min.x;
    const sizeY = bb.max.y - bb.min.y;
    const posAttr = faceGeo.attributes.position;
    const uvArr = new Float32Array(posAttr.count * 2);
    for (let i = 0; i < posAttr.count; i++) {
      uvArr[i * 2] = (posAttr.getX(i) - bb.min.x) / sizeX;
      uvArr[i * 2 + 1] = (posAttr.getY(i) - bb.min.y) / sizeY;
    }
    faceGeo.setAttribute('uv', new THREE.BufferAttribute(uvArr, 2));
    const maxAniso = renderer.capabilities.getMaxAnisotropy();
    const frontTex = createFrontShieldTexture(maxAniso);
    const frontFaceMat = new THREE.MeshStandardMaterial({
      map: frontTex,
      metalness: 0.22,
      roughness: 0.42,
    });
    disposables.push(faceGeo, frontTex, frontFaceMat);
    const frontFaceMesh = new THREE.Mesh(faceGeo, frontFaceMat);
    frontFaceMesh.position.z = 0.132;
    crestGroup.add(frontFaceMesh);

    const handleShape = new THREE.Shape();
    handleShape.moveTo(-0.085, 0.02);
    handleShape.lineTo(0.085, 0.02);
    handleShape.lineTo(0.078, -0.025);
    handleShape.lineTo(0.042, -0.025);
    handleShape.lineTo(0.015, -0.34);
    handleShape.lineTo(-0.015, -0.34);
    handleShape.lineTo(-0.042, -0.025);
    handleShape.lineTo(-0.078, -0.025);
    handleShape.closePath();

    const handleGeo = new THREE.ExtrudeGeometry(handleShape, {
      depth: 0.032,
      bevelEnabled: true,
      bevelThickness: 0.009,
      bevelSize: 0.007,
      bevelSegments: 2,
    });
    disposables.push(handleGeo);
    const handleMesh = new THREE.Mesh(handleGeo, whiteTrimMaterial);
    handleMesh.position.set(0, -0.04, 0.145);
    crestGroup.add(handleMesh);

    const flameMatOuter = new THREE.MeshStandardMaterial({
      color: 0xf6b922,
      emissive: 0x6b3e00,
      emissiveIntensity: 0.35,
      metalness: 0.55,
      roughness: 0.26,
    });
    const flameMatInner = new THREE.MeshStandardMaterial({
      color: 0xffe46b,
      emissive: 0x8a5a00,
      emissiveIntensity: 0.42,
      metalness: 0.35,
      roughness: 0.22,
    });
    disposables.push(flameMatOuter, flameMatInner);

    const flameOuterShape = new THREE.Shape();
    flameOuterShape.moveTo(0, 0.04);
    flameOuterShape.bezierCurveTo(0.18, 0.1, 0.24, 0.28, 0.12, 0.4);
    flameOuterShape.bezierCurveTo(0.11, 0.28, 0.05, 0.26, 0.01, 0.44);
    flameOuterShape.bezierCurveTo(-0.08, 0.34, -0.14, 0.26, -0.16, 0.32);
    flameOuterShape.bezierCurveTo(-0.22, 0.18, -0.12, 0.07, 0, 0.04);

    const flameOuterGeo = new THREE.ExtrudeGeometry(flameOuterShape, {
      depth: 0.03,
      bevelEnabled: true,
      bevelThickness: 0.012,
      bevelSize: 0.009,
      bevelSegments: 3,
    });
    disposables.push(flameOuterGeo);
    const flameOuterMesh = new THREE.Mesh(flameOuterGeo, flameMatOuter);
    flameOuterMesh.position.set(0, 0.0, 0.148);
    crestGroup.add(flameOuterMesh);

    const flameInnerShape = new THREE.Shape();
    flameInnerShape.moveTo(0, 0.07);
    flameInnerShape.bezierCurveTo(0.09, 0.11, 0.11, 0.22, 0.02, 0.32);
    flameInnerShape.bezierCurveTo(-0.07, 0.24, -0.09, 0.14, 0, 0.07);

    const flameInnerGeo = new THREE.ExtrudeGeometry(flameInnerShape, {
      depth: 0.024,
      bevelEnabled: true,
      bevelThickness: 0.008,
      bevelSize: 0.006,
      bevelSegments: 2,
    });
    disposables.push(flameInnerGeo);
    const flameInnerMesh = new THREE.Mesh(flameInnerGeo, flameMatInner);
    flameInnerMesh.position.set(0.01, 0.0, 0.17);
    crestGroup.add(flameInnerMesh);

    const starGeo = new THREE.ExtrudeGeometry(createStarShape(0.056, 0.024), {
      depth: 0.022,
      bevelEnabled: true,
      bevelThickness: 0.007,
      bevelSize: 0.005,
      bevelSegments: 2,
    });
    disposables.push(starGeo);
    const starCount = 14;
    const arcRadius = 0.56;
    const startAngle = -Math.PI * 0.24;
    const endAngle = Math.PI * 1.24;
    for (let i = 0; i < starCount; i++) {
      const t = i / (starCount - 1);
      const ang = startAngle + t * (endAngle - startAngle);
      const starMesh = new THREE.Mesh(starGeo, goldMaterial);
      starMesh.position.set(Math.cos(ang) * arcRadius, Math.sin(ang) * arcRadius + 0.11, 0.148);
      starMesh.rotation.z = ang - Math.PI / 2;
      crestGroup.add(starMesh);
    }

    const backGeo = new THREE.ShapeGeometry(createShieldShape(0.91), 32);
    backGeo.computeBoundingBox();
    const bbb = backGeo.boundingBox!;
    const bSizeX = bbb.max.x - bbb.min.x;
    const bSizeY = bbb.max.y - bbb.min.y;
    const bPos = backGeo.attributes.position;
    const bUv = new Float32Array(bPos.count * 2);
    for (let i = 0; i < bPos.count; i++) {
      bUv[i * 2] = 1 - (bPos.getX(i) - bbb.min.x) / bSizeX;
      bUv[i * 2 + 1] = (bPos.getY(i) - bbb.min.y) / bSizeY;
    }
    backGeo.setAttribute('uv', new THREE.BufferAttribute(bUv, 2));
    const backTex = createBackPlateTexture(maxAniso);
    const backMat = new THREE.MeshStandardMaterial({
      map: backTex,
      metalness: 0.65,
      roughness: 0.36,
    });
    disposables.push(backGeo, backTex, backMat);
    const backMesh = new THREE.Mesh(backGeo, backMat);
    backMesh.rotation.y = Math.PI;
    backMesh.position.z = -0.128;
    crestGroup.add(backMesh);

    const initialPose = getScenePose(stateRef.current.currentSlide, window.innerWidth < 768);
    stateRef.current.currentPose = { ...initialPose };
    stateRef.current.targetPose = { ...initialPose };
    scene.add(crestGroup);

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    const handleResize = () => {
      camera.aspect = window.innerWidth / window.innerHeight;
      camera.updateProjectionMatrix();
      renderer.setSize(window.innerWidth, window.innerHeight);
      if (!stateRef.current.isOrbitMode) {
        const pose = getScenePose(stateRef.current.currentSlide, window.innerWidth < 768);
        stateRef.current.targetPose = {
          x: pose.x,
          y: pose.y,
          z: pose.z,
          rotX: pose.rotX,
          rotY: pose.rotY,
          scale: pose.scale,
        };
      }
    };

    const handleMouseMove = (e: MouseEvent) => {
      stateRef.current.mouseNormX = (e.clientX / window.innerWidth) * 2 - 1;
      stateRef.current.mouseNormY = (e.clientY / window.innerHeight) * 2 - 1;
    };

    const handlePointerDown = (e: PointerEvent) => {
      if (!stateRef.current.isOrbitMode) return;
      stateRef.current.isDragging = true;
      stateRef.current.dragPrevX = e.clientX;
      stateRef.current.dragPrevY = e.clientY;
      container.setPointerCapture(e.pointerId);
    };

    const handlePointerMove = (e: PointerEvent) => {
      if (!stateRef.current.isOrbitMode || !stateRef.current.isDragging) return;
      const dx = e.clientX - stateRef.current.dragPrevX;
      const dy = e.clientY - stateRef.current.dragPrevY;
      stateRef.current.dragPrevX = e.clientX;
      stateRef.current.dragPrevY = e.clientY;
      stateRef.current.orbitRotY += dx * 0.0085;
      stateRef.current.orbitRotX = Math.max(-1.1, Math.min(1.1, stateRef.current.orbitRotX + dy * 0.0065));
    };

    const handlePointerUp = () => {
      stateRef.current.isDragging = false;
    };

    const handleWheel = (e: WheelEvent) => {
      if (!stateRef.current.isOrbitMode) return;
      e.preventDefault();
      stateRef.current.orbitZoom = Math.min(8.5, Math.max(3.1, stateRef.current.orbitZoom + e.deltaY * 0.004));
    };

    const handleContextLost = (e: Event) => {
      e.preventDefault();
      setFallbackActive(true);
    };
    const handleContextRestored = () => {
      setFallbackActive(false);
    };

    renderer.domElement.addEventListener('webglcontextlost', handleContextLost);
    renderer.domElement.addEventListener('webglcontextrestored', handleContextRestored);
    window.addEventListener('resize', handleResize);
    window.addEventListener('mousemove', handleMouseMove);
    container.addEventListener('pointerdown', handlePointerDown);
    container.addEventListener('pointermove', handlePointerMove);
    container.addEventListener('pointerup', handlePointerUp);
    container.addEventListener('pointercancel', handlePointerUp);
    window.addEventListener('wheel', handleWheel, { passive: false });

    let frameId = 0;
    let disposed = false;
    const clock = new THREE.Clock();

    function afterDraw(cb: () => void) {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync ? gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0) : null;
      if (!sync) {
        frameId = window.setTimeout(cb, 80);
        return;
      }
      gl.flush();
      const poll = () => {
        if (disposed) return;
        const state = gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (state === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    }

    const tick = () => {
      if (disposed) return;
      const delta = Math.min(clock.getDelta(), 0.05);
      const elapsed = clock.getElapsedTime();
      const st = stateRef.current;
      const mobile = window.innerWidth < 768;

      const bobY = Math.sin(elapsed * 0.85) * 0.032;
      const lambda = 3.4;

      st.currentPose.x = THREE.MathUtils.damp(st.currentPose.x, st.targetPose.x, lambda, delta);
      st.currentPose.y = THREE.MathUtils.damp(st.currentPose.y, st.targetPose.y, lambda, delta);
      st.currentPose.z = THREE.MathUtils.damp(st.currentPose.z, st.targetPose.z, lambda, delta);
      st.currentPose.scale = THREE.MathUtils.damp(st.currentPose.scale, st.targetPose.scale, lambda, delta);

      if (st.isOrbitMode) {
        st.currentPose.rotX = THREE.MathUtils.damp(st.currentPose.rotX, st.orbitRotX, 6.5, delta);
        st.currentPose.rotY = THREE.MathUtils.damp(st.currentPose.rotY, st.orbitRotY, 6.5, delta);
        camera.position.z = THREE.MathUtils.damp(camera.position.z, st.orbitZoom, 5.0, delta);
      } else {
        const pX = mobile ? 0 : st.mouseNormY * 0.05;
        const pY = mobile ? 0 : st.mouseNormX * 0.075;
        st.currentPose.rotX = THREE.MathUtils.damp(st.currentPose.rotX, st.targetPose.rotX + pX, lambda, delta);
        st.currentPose.rotY = THREE.MathUtils.damp(st.currentPose.rotY, st.targetPose.rotY + pY, lambda, delta);
        camera.position.z = THREE.MathUtils.damp(camera.position.z, 5.6, 3.8, delta);
      }

      crestGroup.position.set(st.currentPose.x, st.currentPose.y + bobY, st.currentPose.z);
      crestGroup.rotation.set(st.currentPose.rotX, st.currentPose.rotY, 0);
      crestGroup.scale.setScalar(st.currentPose.scale);

      renderer.render(scene, camera);

      if (isSoftwareGl) {
        afterDraw(tick);
      } else {
        frameId = requestAnimationFrame(tick);
      }
    };

    tick();

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      renderer.domElement.removeEventListener('webglcontextlost', handleContextLost);
      renderer.domElement.removeEventListener('webglcontextrestored', handleContextRestored);
      window.removeEventListener('resize', handleResize);
      window.removeEventListener('mousemove', handleMouseMove);
      container.removeEventListener('pointerdown', handlePointerDown);
      container.removeEventListener('pointermove', handlePointerMove);
      container.removeEventListener('pointerup', handlePointerUp);
      container.removeEventListener('pointercancel', handlePointerUp);
      window.removeEventListener('wheel', handleWheel);
      disposables.forEach((d) => d.dispose());
      envTarget.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  const pose = getScenePose(currentSlide, typeof window !== 'undefined' ? window.innerWidth < 768 : false);

  return (
    <>
      <div
        className="halo-ring"
        aria-hidden="true"
        style={
          isOrbitMode
            ? { transform: 'translate3d(0px, 0px, 0) scale(1.04)', opacity: 0.9 }
            : {
                transform: `translate3d(${pose.ringX}, ${pose.ringY}, 0) scale(${pose.ringScale})`,
                opacity: pose.ringOpacity,
              }
        }
      />

      <div
        ref={mountRef}
        id="webgl-container"
        aria-label="3D Redeemer's University Students' Association Emblem"
        className={`fixed inset-0 z-20 ${
          isOrbitMode ? 'pointer-events-auto cursor-grab active:cursor-grabbing' : 'pointer-events-none'
        }`}
      />

      {fallbackActive && (
        <div
          aria-hidden="true"
          className="fixed top-1/2 left-1/2 w-[260px] h-[330px] -ml-[130px] -mt-[165px] z-20 pointer-events-none transition-transform duration-700"
          style={{
            transform: `translate3d(${pose.x * 110}px, ${-pose.y * 80}px, 0) scale(${pose.scale}) rotateY(${pose.rotY}rad)`,
          }}
        >
          <svg viewBox="0 0 320 400" className="w-full h-full drop-shadow-[0_20px_50px_rgba(0,0,0,0.9)]">
            <defs>
              <linearGradient id="goldRimFb" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#f7dc7e" />
                <stop offset="45%" stopColor="#d4a02c" />
                <stop offset="100%" stopColor="#7c5b10" />
              </linearGradient>
              <linearGradient id="royalFaceFb" x1="50%" y1="0%" x2="50%" y2="100%">
                <stop offset="0%" stopColor="#0b4197" />
                <stop offset="55%" stopColor="#072b66" />
                <stop offset="100%" stopColor="#03163b" />
              </linearGradient>
            </defs>
            <path d="M18,22 Q160,12 302,22 L302,240 Q296,336 160,388 Q24,336 18,240 Z" fill="url(#goldRimFb)" />
            <path d="M29,33 Q160,24 291,33 L291,238 Q285,326 160,374 Q35,326 29,238 Z" fill="#ffffff" />
            <path d="M35,39 Q160,30 285,39 L285,236 Q279,319 160,366 Q41,319 35,236 Z" fill="url(#royalFaceFb)" />
            <text
              x="160"
              y="92"
              textAnchor="middle"
              fill="#ffffff"
              fontFamily="Cormorant Garamond, serif"
              fontSize="30"
              fontWeight="600"
              letterSpacing="3"
            >
              REDEEMER&apos;S
            </text>
            <text
              x="160"
              y="124"
              textAnchor="middle"
              fill="#ffffff"
              fontFamily="Cormorant Garamond, serif"
              fontSize="28"
              fontWeight="600"
              letterSpacing="4"
            >
              UNIVERSITY
            </text>
            <path d="M150,210 L170,210 L163,262 L157,262 Z" fill="#ffffff" />
            <path d="M160,152 C175,172 182,190 164,206 C158,195 148,186 160,152 Z" fill="#f7c948" />
            <text x="160" y="294" textAnchor="middle" fill="#ffffff" fontFamily="Inter, sans-serif" fontSize="13" fontWeight="500" letterSpacing="2">
              ONE
            </text>
            <text x="160" y="310" textAnchor="middle" fill="#ffffff" fontFamily="Inter, sans-serif" fontSize="13" fontWeight="500" letterSpacing="2">
              BODY,
            </text>
            <text x="160" y="326" textAnchor="middle" fill="#ffffff" fontFamily="Inter, sans-serif" fontSize="13" fontWeight="500" letterSpacing="2">
              ONE
            </text>
            <text x="160" y="342" textAnchor="middle" fill="#ffffff" fontFamily="Inter, sans-serif" fontSize="13" fontWeight="500" letterSpacing="2">
              VISION
            </text>
          </svg>
        </div>
      )}
    </>
  );
}
