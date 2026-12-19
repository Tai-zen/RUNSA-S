import * as THREE from 'three';

const STYLE_ID = 'runsa-3d-showcase-styles';

function injectShowcaseStyles() {
  if (typeof document === 'undefined' || document.getElementById(STYLE_ID)) return;

  const style = document.createElement('style');
  style.id = STYLE_ID;
  style.textContent = `
    .r3d-root {
      position: relative;
      width: 100%;
      height: 100%;
      overflow: hidden;
      pointer-events: none;
    }

    .r3d-halo {
      position: absolute;
      top: 50%;
      left: 50%;
      width: 280px;
      height: 280px;
      border-radius: 50%;
      border: 5px solid var(--halo-border, #ffffff);
      box-shadow: var(--halo-glow, 0 0 32px rgba(255, 255, 255, 0.45), inset 0 0 18px rgba(255, 255, 255, 0.22));
      pointer-events: none;
      z-index: 1;
      transform: translate3d(-50%, -50%, 0);
      opacity: 0.92;
      transition:
        opacity 0.9s ease,
        border-color 0.55s ease,
        box-shadow 0.55s ease;
      will-change: transform, width, height, opacity;
    }

    .r3d-canvas-wrap {
      position: absolute;
      inset: 0;
      z-index: 2;
      pointer-events: none;
    }

    .r3d-canvas-wrap.r3d-orbit-active {
      pointer-events: auto;
      cursor: grab;
      touch-action: none;
    }

    .r3d-canvas-wrap.r3d-orbit-active:active {
      cursor: grabbing;
    }

    .r3d-canvas-wrap canvas {
      display: block;
      width: 100%;
      height: 100%;
    }

    .r3d-fallback {
      display: none;
      position: absolute;
      top: 50%;
      left: 50%;
      width: 260px;
      height: 330px;
      margin-left: -130px;
      margin-top: -165px;
      z-index: 2;
      pointer-events: none;
      transition: transform 1.6s cubic-bezier(0.22, 1, 0.36, 1), opacity 1s ease;
      transform-style: preserve-3d;
    }
  `;
  document.head.appendChild(style);
}

const FALLBACK_SVG = `
  <svg viewBox="0 0 320 400" style="width:100%;height:100%;filter:drop-shadow(0 20px 50px rgba(0,0,0,0.9));">
    <defs>
      <linearGradient id="r3dGoldRim" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stop-color="#f7dc7e" />
        <stop offset="45%" stop-color="#d4a02c" />
        <stop offset="100%" stop-color="#7c5b10" />
      </linearGradient>
      <linearGradient id="r3dRoyalFace" x1="50%" y1="0%" x2="50%" y2="100%">
        <stop offset="0%" stop-color="#0b4197" />
        <stop offset="55%" stop-color="#072b66" />
        <stop offset="100%" stop-color="#03163b" />
      </linearGradient>
    </defs>
    <path d="M18,22 Q160,12 302,22 L302,240 Q296,336 160,388 Q24,336 18,240 Z" fill="url(#r3dGoldRim)" />
    <path d="M29,33 Q160,24 291,33 L291,238 Q285,326 160,374 Q35,326 29,238 Z" fill="#ffffff" />
    <path d="M35,39 Q160,30 285,39 L285,236 Q279,319 160,366 Q41,319 35,236 Z" fill="url(#r3dRoyalFace)" />
    <text x="160" y="92" text-anchor="middle" fill="#ffffff" font-family="Cormorant Garamond, Georgia, serif" font-size="30" font-weight="600" letter-spacing="3">REDEEMER'S</text>
    <text x="160" y="124" text-anchor="middle" fill="#ffffff" font-family="Cormorant Garamond, Georgia, serif" font-size="28" font-weight="600" letter-spacing="4">UNIVERSITY</text>
    <path d="M150,210 L170,210 L163,262 L157,262 Z" fill="#ffffff" />
    <path d="M160,152 C175,172 182,190 164,206 C158,195 148,186 160,152 Z" fill="#f7c948" />
    <text x="160" y="294" text-anchor="middle" fill="#ffffff" font-family="Inter, sans-serif" font-size="13" font-weight="500" letter-spacing="2">ONE</text>
    <text x="160" y="310" text-anchor="middle" fill="#ffffff" font-family="Inter, sans-serif" font-size="13" font-weight="500" letter-spacing="2">BODY,</text>
    <text x="160" y="326" text-anchor="middle" fill="#ffffff" font-family="Inter, sans-serif" font-size="13" font-weight="500" letter-spacing="2">ONE</text>
    <text x="160" y="342" text-anchor="middle" fill="#ffffff" font-family="Inter, sans-serif" font-size="13" font-weight="500" letter-spacing="2">VISION</text>
  </svg>
`;

export const DEFAULT_SCENE_POSES = {
  desktop: [
    // 0: Centered inside glowing ring, slight heroic tilt
    { x: 0, y: 0.08, z: 0, rotX: 0.03, rotY: 0.08, scale: 1.0, ringX: '0px', ringY: '0px', ringScale: 1.0, ringOpacity: 0.96 },
    // 1: Scaled up right, left-facing 3/4 profile, ring glides off right
    { x: 1.85, y: -0.02, z: 0.1, rotX: 0.04, rotY: -0.68, scale: 1.24, ringX: '85vw', ringY: '0px', ringScale: 1.0, ringOpacity: 0.22 },
    // 2: Closer downward-pitched 3/4 pose, ring crops at top edge
    { x: 1.25, y: 0.28, z: 0.45, rotX: 0.2, rotY: -0.32, scale: 1.18, ringX: '19vw', ringY: '-40vh', ringScale: 1.06, ringOpacity: 0.94 },
    // 3: Balanced upright center-right inside medium ring
    { x: 1.38, y: 0.04, z: 0, rotX: 0.02, rotY: -0.18, scale: 0.92, ringX: '21vw', ringY: '0px', ringScale: 0.78, ringOpacity: 0.92 }
  ],
  mobile: [
    { x: 0, y: 0.72, z: 0, rotX: 0.04, rotY: 0.08, scale: 0.66, ringX: '0px', ringY: '-16vh', ringScale: 1.0, ringOpacity: 0.96 },
    { x: 0.55, y: 1.05, z: -0.2, rotX: 0.06, rotY: -0.58, scale: 0.56, ringX: '75vw', ringY: '-18vh', ringScale: 0.85, ringOpacity: 0.25 },
    { x: 0.15, y: 0.85, z: 0.2, rotX: 0.18, rotY: -0.28, scale: 0.72, ringX: '10vw', ringY: '-42vh', ringScale: 1.05, ringOpacity: 0.9 },
    { x: 0, y: 1.12, z: 0, rotX: 0.03, rotY: 0.16, scale: 0.5, ringX: '0px', ringY: '-24vh', ringScale: 0.78, ringOpacity: 0.88 }
  ]
};

function createShieldShape(scaleFactor = 1.0) {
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

function createStarShape(outerR, innerR) {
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

function normalizeShieldUVs(geometry, flipX = false) {
  geometry.computeBoundingBox();
  const bb = geometry.boundingBox;
  const sizeX = bb.max.x - bb.min.x;
  const sizeY = bb.max.y - bb.min.y;
  const posAttr = geometry.attributes.position;
  const uvArr = new Float32Array(posAttr.count * 2);

  for (let i = 0; i < posAttr.count; i++) {
    const u = (posAttr.getX(i) - bb.min.x) / sizeX;
    uvArr[i * 2] = flipX ? 1 - u : u;
    uvArr[i * 2 + 1] = (posAttr.getY(i) - bb.min.y) / sizeY;
  }
  geometry.setAttribute('uv', new THREE.BufferAttribute(uvArr, 2));
}

function paintFrontShieldCanvas(canvas) {
  const ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, 1024, 1280);

  // 1. Royal blue to navy midnight gradient
  const grad = ctx.createRadialGradient(512, 540, 60, 512, 620, 740);
  grad.addColorStop(0, '#0f52ba');
  grad.addColorStop(0.45, '#0b4197');
  grad.addColorStop(1, '#03163b');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 1024, 1280);

  // 2. Radial sunburst rays behind torch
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

  // 3. Curved globe wireframe grid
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

  // 4. Africa silhouette behind torch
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

  // 5. Stacked serif title (positioned cleanly above the 14-star arc top at cy ≈ 266)
  ctx.save();
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffffff';
  ctx.shadowColor = 'rgba(0, 0, 0, 0.65)';
  ctx.shadowBlur = 12;
  ctx.shadowOffsetY = 4;
  ctx.font = '600 76px "Cormorant Garamond", Georgia, serif';
  ctx.fillText("REDEEMER'S", 512, 130);
  ctx.font = '600 68px "Cormorant Garamond", Georgia, serif';
  ctx.fillText('UNIVERSITY', 512, 206);
  ctx.restore();

  // 6. Four-tier stepped plinth
  const tiers = [
    { w: 230, h: 48, y: 842, text: 'ONE' },
    { w: 300, h: 48, y: 890, text: 'BODY,' },
    { w: 370, h: 48, y: 938, text: 'ONE' },
    { w: 440, h: 52, y: 986, text: 'VISION' }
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

  // 7. Curved lower edge labels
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
}

function paintBackPlateCanvas(canvas) {
  const ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, 1024, 1280);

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
}

function makeCanvasTexture(canvas) {
  const tex = new THREE.CanvasTexture(canvas);
  tex.anisotropy = 8;
  // Safe across both legacy r128 and modern r187+
  if ('SRGBColorSpace' in THREE) {
    tex.colorSpace = THREE.SRGBColorSpace;
  }
  return tex;
}

/**
 * Mounts the standalone RUNSA 3D Showcase inside any sized DOM container.
 * @param {HTMLElement} container - Must have non-zero width/height (e.g. fixed inset-0 or h-[600px]).
 * @param {Object} [options]
 * @param {number} [options.initialScene=0] - Initial choreography pose index (0..3).
 * @param {'studio'|'full'} [options.initialLighting='studio'] - Initial light preset.
 * @param {boolean} [options.initialOrbit=false] - Start in interactive 360° drag/zoom mode.
 * @param {boolean} [options.showHalo=true] - Render glowing white halo ring behind the crest.
 * @param {boolean} [options.enableParallax=true] - Subtle desktop mouse tilt when not orbiting.
 * @param {boolean} [options.enableBob=true] - Gentle vertical floating idle animation.
 * @param {boolean} [options.injectStyles=true] - Auto-inject scoped CSS once.
 * @param {{ desktop: Array<Object>, mobile: Array<Object> }} [options.poses] - Custom pose presets.
 */
export function mountRunsa3DShowcase(container, options = {}) {
  if (!container) throw new Error('mountRunsa3DShowcase requires a container element.');

  const {
    initialScene = 0,
    initialLighting = 'studio',
    initialTheme = 'light',
    initialOrbit = false,
    showHalo = true,
    enableParallax = true,
    enableBob = true,
    injectStyles = true,
    poses = DEFAULT_SCENE_POSES
  } = options;

  if (injectStyles) injectShowcaseStyles();

  // Build isolated DOM layers
  const root = document.createElement('div');
  root.className = 'r3d-root';

  const haloRing = document.createElement('div');
  haloRing.className = 'r3d-halo';
  haloRing.setAttribute('aria-hidden', 'true');
  if (!showHalo) haloRing.style.display = 'none';

  const webglContainer = document.createElement('div');
  webglContainer.className = 'r3d-canvas-wrap';
  webglContainer.setAttribute('aria-label', "3D Redeemer's University Students' Association Emblem");

  const fallbackCrest = document.createElement('div');
  fallbackCrest.className = 'r3d-fallback';
  fallbackCrest.setAttribute('aria-hidden', 'true');
  fallbackCrest.innerHTML = FALLBACK_SVG;

  root.appendChild(haloRing);
  root.appendChild(webglContainer);
  root.appendChild(fallbackCrest);
  container.appendChild(root);

  let disposed = false;
  let rafId = 0;
  let currentSceneIdx = initialScene;
  let isOrbitMode = false;
  let lightingMode = initialLighting;
  let themeMode = initialTheme === 'dark' ? 'dark' : 'light';
  let customPoseActive = false;

  let scene, camera, renderer, crestGroup;
  let ambientLight, keyRimLight, blueRimLight, frontFillLight;
  let frontCanvas, backCanvas, frontTex, backTex;
  let resizeObserver = null;

  let orbitRotX = 0.08;
  let orbitRotY = 0;
  let orbitZoom = 5.4;
  let isDragging = false;
  let dragPrevX = 0;
  let dragPrevY = 0;
  let mouseNormX = 0;
  let mouseNormY = 0;

  const getSize = () => ({
    width: container.clientWidth || window.innerWidth,
    height: container.clientHeight || window.innerHeight
  });
  const isMobile = () => getSize().width < 768;

  const getScenePose = (idx) => {
    const bank = isMobile() ? poses.mobile : poses.desktop;
    const clamped = Math.max(0, Math.min(bank.length - 1, idx));
    return { ...bank[clamped] };
  };

  const currentPose = { ...getScenePose(initialScene) };
  const targetPose = { ...currentPose };

  const syncHaloToCrest = (pose, camZ = 5.6) => {
    if (!showHalo) return;
    const { height } = getSize();
    if (!height) return;
    const halfFovRad = THREE.MathUtils.degToRad(38 * 0.5);
    const dist = Math.max(0.5, camZ - (pose.z || 0));
    const visibleHeight = 2 * dist * Math.tan(halfFovRad);
    const pxPerUnit = height / visibleHeight;

    const offsetX = (pose.x || 0) * pxPerUnit;
    const offsetY = -(pose.y || 0) * pxPerUnit;
    const diameter = Math.max(108, 2.56 * (pose.scale || 1) * pxPerUnit);
    const borderWidth = Math.max(3.5, Math.min(6.5, diameter * 0.015));

    haloRing.style.width = `${diameter.toFixed(1)}px`;
    haloRing.style.height = `${diameter.toFixed(1)}px`;
    haloRing.style.borderWidth = `${borderWidth.toFixed(1)}px`;
    haloRing.style.transform = `translate3d(calc(-50% + ${offsetX.toFixed(1)}px), calc(-50% + ${offsetY.toFixed(1)}px), 0)`;
  };

  const applyHaloPose = (pose) => {
    if (!showHalo) return;
    if (pose.ringOpacity !== undefined) {
      haloRing.style.opacity = String(pose.ringOpacity);
    }
  };

  const applyFallbackPose = (pose) => {
    fallbackCrest.style.transform = `translate3d(${pose.x * 110}px, ${-pose.y * 80}px, 0) scale(${pose.scale}) rotateY(${pose.rotY}rad)`;
    syncHaloToCrest(pose, 5.6);
  };

  const applyLighting = () => {
    if (!ambientLight || !frontFillLight || !keyRimLight) return;
    const isLight = themeMode === 'light';
    ambientLight.color.setHex(isLight ? 0x5fa5ff : 0x0b4197);
    if (lightingMode === 'full') {
      ambientLight.intensity = isLight ? 1.2 : 1.15;
      frontFillLight.intensity = isLight ? 1.55 : 1.45;
      keyRimLight.intensity = isLight ? 2.15 : 2.1;
    } else {
      ambientLight.intensity = isLight ? 0.72 : 0.48;
      frontFillLight.intensity = isLight ? 0.92 : 0.62;
      keyRimLight.intensity = isLight ? 2.35 : 2.5;
    }
  };

  const setLighting = (mode = 'studio') => {
    lightingMode = mode === 'full' ? 'full' : 'studio';
    applyLighting();
  };

  const setTheme = (mode = 'light') => {
    themeMode = mode === 'dark' ? 'dark' : 'light';
    applyLighting();
  };

  const setPose = (pose) => {
    customPoseActive = true;
    applyHaloPose(pose);
    const next = {
      x: pose.x ?? targetPose.x,
      y: pose.y ?? targetPose.y,
      z: pose.z ?? targetPose.z,
      rotX: pose.rotX ?? targetPose.rotX,
      rotY: pose.rotY ?? targetPose.rotY,
      scale: pose.scale ?? targetPose.scale
    };
    Object.assign(targetPose, next);
    if (!crestGroup) applyFallbackPose(next);
  };

  const setScene = (idx) => {
    currentSceneIdx = idx;
    customPoseActive = false;
    const pose = getScenePose(idx);
    applyHaloPose(pose);
    Object.assign(targetPose, {
      x: pose.x,
      y: pose.y,
      z: pose.z,
      rotX: pose.rotX,
      rotY: pose.rotY,
      scale: pose.scale
    });
    if (!crestGroup) applyFallbackPose(pose);
  };

  const setOrbitMode = (enabled) => {
    isOrbitMode = Boolean(enabled);
    webglContainer.classList.toggle('r3d-orbit-active', isOrbitMode);

    if (isOrbitMode) {
      applyHaloPose({ ringX: '0px', ringY: '0px', ringScale: 1.04, ringOpacity: 0.9 });
      if (crestGroup) {
        targetPose.x = 0;
        targetPose.y = 0;
        targetPose.z = 0;
        targetPose.scale = isMobile() ? 0.85 : 1.08;
        orbitRotX = currentPose.rotX;
        orbitRotY = currentPose.rotY;
        orbitZoom = 5.4;
      }
    } else {
      isDragging = false;
      const pose = getScenePose(currentSceneIdx);
      applyHaloPose(pose);
      if (crestGroup) {
        targetPose.x = pose.x;
        targetPose.y = pose.y;
        targetPose.z = pose.z;
        targetPose.rotX = pose.rotX;
        targetPose.rotY = pose.rotY;
        targetPose.scale = pose.scale;
      }
      orbitZoom = 5.6;
    }
  };

  const resetView = () => {
    setOrbitMode(false);
    setScene(currentSceneIdx);
  };

  // Event handlers
  const onPointerDown = (e) => {
    if (!isOrbitMode) return;
    isDragging = true;
    dragPrevX = e.clientX;
    dragPrevY = e.clientY;
    if (webglContainer.setPointerCapture) {
      try {
        webglContainer.setPointerCapture(e.pointerId);
      } catch {
        // Ignore if pointer capture isn't supported for this input type
      }
    }
  };

  const onPointerMove = (e) => {
    if (!isOrbitMode || !isDragging) return;
    const dx = e.clientX - dragPrevX;
    const dy = e.clientY - dragPrevY;
    dragPrevX = e.clientX;
    dragPrevY = e.clientY;
    orbitRotY += dx * 0.0085;
    orbitRotX = Math.max(-1.1, Math.min(1.1, orbitRotX + dy * 0.0065));
  };

  const onPointerUp = () => {
    isDragging = false;
  };

  const onWheel = (e) => {
    if (!isOrbitMode) return;
    e.preventDefault();
    orbitZoom = Math.min(8.5, Math.max(3.1, orbitZoom + e.deltaY * 0.004));
  };

  const onMouseMove = (e) => {
    if (!enableParallax || isOrbitMode) return;
    mouseNormX = (e.clientX / window.innerWidth) * 2 - 1;
    mouseNormY = (e.clientY / window.innerHeight) * 2 - 1;
  };

  const onResize = () => {
    if (disposed || !camera || !renderer) return;
    const { width, height } = getSize();
    if (!width || !height) return;
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
    renderer.setSize(width, height);

    if (!isOrbitMode && !customPoseActive) {
      setScene(currentSceneIdx);
    }
  };

  // Build WebGL scene
  try {
    const { width, height } = getSize();
    scene = new THREE.Scene();
    camera = new THREE.PerspectiveCamera(38, width / height, 0.1, 100);
    camera.position.set(0, 0, 5.6);

    renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true, powerPreference: 'high-performance' });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(width, height);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    webglContainer.appendChild(renderer.domElement);

    // Museum studio lighting
    ambientLight = new THREE.AmbientLight(0x1b2436, 0.38);
    scene.add(ambientLight);

    keyRimLight = new THREE.DirectionalLight(0xfff1d6, 2.5);
    keyRimLight.position.set(4.5, 5.5, 4.2);
    scene.add(keyRimLight);

    blueRimLight = new THREE.DirectionalLight(0x3b82f6, 1.35);
    blueRimLight.position.set(-5.0, 2.0, -3.5);
    scene.add(blueRimLight);

    frontFillLight = new THREE.DirectionalLight(0xeef4ff, 0.55);
    frontFillLight.position.set(0, 0.6, 5.5);
    scene.add(frontFillLight);

    // Build 3D crest assembly
    crestGroup = new THREE.Group();

    const goldMaterial = new THREE.MeshStandardMaterial({
      color: 0xe3b83e,
      metalness: 0.9,
      roughness: 0.25
    });

    const whiteTrimMaterial = new THREE.MeshStandardMaterial({
      color: 0xf4f6f8,
      metalness: 0.15,
      roughness: 0.35
    });

    // 1. Outer beveled metallic gold shield
    const outerGeo = new THREE.ExtrudeGeometry(createShieldShape(1.0), {
      depth: 0.16,
      bevelEnabled: true,
      bevelThickness: 0.045,
      bevelSize: 0.04,
      bevelSegments: 5
    });
    outerGeo.center();
    crestGroup.add(new THREE.Mesh(outerGeo, goldMaterial));

    // 2. Inner crisp white trim
    const innerTrimGeo = new THREE.ExtrudeGeometry(createShieldShape(0.935), {
      depth: 0.04,
      bevelEnabled: true,
      bevelThickness: 0.012,
      bevelSize: 0.01,
      bevelSegments: 2
    });
    innerTrimGeo.center();
    const innerTrimMesh = new THREE.Mesh(innerTrimGeo, whiteTrimMaterial);
    innerTrimMesh.position.z = 0.098;
    crestGroup.add(innerTrimMesh);

    // 3. Front royal-blue face texture
    frontCanvas = document.createElement('canvas');
    frontCanvas.width = 1024;
    frontCanvas.height = 1280;
    paintFrontShieldCanvas(frontCanvas);
    frontTex = makeCanvasTexture(frontCanvas);

    const faceGeo = new THREE.ShapeGeometry(createShieldShape(0.895), 32);
    normalizeShieldUVs(faceGeo, false);
    const frontFaceMesh = new THREE.Mesh(
      faceGeo,
      new THREE.MeshStandardMaterial({ map: frontTex, metalness: 0.22, roughness: 0.42 })
    );
    frontFaceMesh.position.z = 0.132;
    crestGroup.add(frontFaceMesh);

    // 4a. Torch handle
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
      bevelSegments: 2
    });
    const handleMesh = new THREE.Mesh(handleGeo, whiteTrimMaterial);
    handleMesh.position.set(0, -0.04, 0.145);
    crestGroup.add(handleMesh);

    // 4b. Dual-layer curling golden/yellow flame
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
      bevelSegments: 3
    });
    const flameOuterMesh = new THREE.Mesh(
      flameOuterGeo,
      new THREE.MeshStandardMaterial({
        color: 0xf6b922,
        emissive: 0x6b3e00,
        emissiveIntensity: 0.35,
        metalness: 0.55,
        roughness: 0.26
      })
    );
    flameOuterMesh.position.set(0, 0, 0.148);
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
      bevelSegments: 2
    });
    const flameInnerMesh = new THREE.Mesh(
      flameInnerGeo,
      new THREE.MeshStandardMaterial({
        color: 0xffe46b,
        emissive: 0x8a5a00,
        emissiveIntensity: 0.42,
        metalness: 0.35,
        roughness: 0.22
      })
    );
    flameInnerMesh.position.set(0.01, 0, 0.17);
    crestGroup.add(flameInnerMesh);

    // 4c. Circular arc of 14 beveled metallic gold stars
    const starGeo = new THREE.ExtrudeGeometry(createStarShape(0.056, 0.024), {
      depth: 0.022,
      bevelEnabled: true,
      bevelThickness: 0.007,
      bevelSize: 0.005,
      bevelSegments: 2
    });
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

    // 5. Reverse obsidian-metal plate
    backCanvas = document.createElement('canvas');
    backCanvas.width = 1024;
    backCanvas.height = 1280;
    paintBackPlateCanvas(backCanvas);
    backTex = makeCanvasTexture(backCanvas);

    const backGeo = new THREE.ShapeGeometry(createShieldShape(0.91), 32);
    normalizeShieldUVs(backGeo, true);
    const backMesh = new THREE.Mesh(
      backGeo,
      new THREE.MeshStandardMaterial({ map: backTex, metalness: 0.65, roughness: 0.36 })
    );
    backMesh.rotation.y = Math.PI;
    backMesh.position.z = -0.128;
    crestGroup.add(backMesh);

    scene.add(crestGroup);
    applyHaloPose(currentPose);
    syncHaloToCrest(currentPose, camera.position.z);
    setLighting(initialLighting);
    if (initialOrbit) setOrbitMode(true);

    // Repaint canvas textures once Google Fonts finish loading
    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(() => {
        if (disposed) return;
        paintFrontShieldCanvas(frontCanvas);
        paintBackPlateCanvas(backCanvas);
        frontTex.needsUpdate = true;
        backTex.needsUpdate = true;
      });
    }

    // Listeners
    webglContainer.addEventListener('pointerdown', onPointerDown);
    webglContainer.addEventListener('pointermove', onPointerMove);
    webglContainer.addEventListener('pointerup', onPointerUp);
    webglContainer.addEventListener('pointercancel', onPointerUp);
    webglContainer.addEventListener('wheel', onWheel, { passive: false });
    window.addEventListener('mousemove', onMouseMove);
    window.addEventListener('resize', onResize);

    if (typeof ResizeObserver !== 'undefined') {
      resizeObserver = new ResizeObserver(onResize);
      resizeObserver.observe(container);
    }

    // Animation loop
    const animate = (time = 0) => {
      if (disposed) return;
      rafId = requestAnimationFrame(animate);

      const t = time * 0.001;
      const bobY = enableBob ? Math.sin(t * 0.85) * 0.032 : 0;
      const lerp = 0.055;

      currentPose.x += (targetPose.x - currentPose.x) * lerp;
      currentPose.y += (targetPose.y - currentPose.y) * lerp;
      currentPose.z += (targetPose.z - currentPose.z) * lerp;
      currentPose.scale += (targetPose.scale - currentPose.scale) * lerp;

      if (isOrbitMode) {
        currentPose.rotX += (orbitRotX - currentPose.rotX) * 0.1;
        currentPose.rotY += (orbitRotY - currentPose.rotY) * 0.1;
        camera.position.z += (orbitZoom - camera.position.z) * 0.08;
      } else {
        const pX = !enableParallax || isMobile() ? 0 : mouseNormY * 0.05;
        const pY = !enableParallax || isMobile() ? 0 : mouseNormX * 0.075;
        currentPose.rotX += (targetPose.rotX + pX - currentPose.rotX) * lerp;
        currentPose.rotY += (targetPose.rotY + pY - currentPose.rotY) * lerp;
        camera.position.z += (5.6 - camera.position.z) * 0.06;
      }

      crestGroup.position.set(currentPose.x, currentPose.y + bobY, currentPose.z);
      crestGroup.rotation.set(currentPose.rotX, currentPose.rotY, 0);
      crestGroup.scale.setScalar(currentPose.scale);
      syncHaloToCrest(currentPose, camera.position.z);

      renderer.render(scene, camera);
    };
    rafId = requestAnimationFrame(animate);
  } catch (err) {
    console.warn('WebGL unavailable, activating 2.5D crest fallback.', err);
    fallbackCrest.style.display = 'block';
    applyHaloPose(currentPose);
    applyFallbackPose(currentPose);
  }

  const destroy = () => {
    disposed = true;
    if (rafId) cancelAnimationFrame(rafId);

    webglContainer.removeEventListener('pointerdown', onPointerDown);
    webglContainer.removeEventListener('pointermove', onPointerMove);
    webglContainer.removeEventListener('pointerup', onPointerUp);
    webglContainer.removeEventListener('pointercancel', onPointerUp);
    webglContainer.removeEventListener('wheel', onWheel);
    window.removeEventListener('mousemove', onMouseMove);
    window.removeEventListener('resize', onResize);
    if (resizeObserver) resizeObserver.disconnect();

    if (crestGroup) {
      const disposedGeos = new Set();
      const disposedMats = new Set();
      crestGroup.traverse((obj) => {
        if (obj.geometry && !disposedGeos.has(obj.geometry)) {
          obj.geometry.dispose();
          disposedGeos.add(obj.geometry);
        }
        if (obj.material) {
          const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
          mats.forEach((m) => {
            if (!disposedMats.has(m)) {
              if (m.map) m.map.dispose();
              m.dispose();
              disposedMats.add(m);
            }
          });
        }
      });
    }

    if (renderer) renderer.dispose();
    if (root.parentNode === container) container.removeChild(root);
  };

  return { setScene, setPose, setOrbitMode, setLighting, setTheme, resetView, resize: onResize, destroy };
}
