import { ChevronDown, ChevronUp } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import {
  EARTH_RADIUS_KM,
  GPS_ORBIT_RADIUS_KM,
  GPSSolution3D,
  latLonToECEF,
} from '../engine/gpsMath';
import { TranslationBundle } from '../i18n/translations';

interface SatelliteOrbit3DProps {
  t: TranslationBundle;
  solution3D: GPSSolution3D;
  receiverLatDeg: number;
  receiverLonDeg: number;
  relativityEnabled: boolean;
}

const KM_TO_SCENE = 1 / 2500; // Earth radius 6371 km -> 2.548 units; Orbit 26571 km -> 10.628 units

// Pre-allocated GC-safe math helpers
const _targetCamPos = new THREE.Vector3();
const _targetLookAt = new THREE.Vector3();
const _vecA = new THREE.Vector3();

function createEarthTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  // Deep crisp oceanic slate-blue
  ctx.fillStyle = '#0F2942';
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  // Subtle lat/lon graticule
  ctx.strokeStyle = 'rgba(148, 163, 184, 0.16)';
  ctx.lineWidth = 1;
  for (let lon = 0; lon <= 1024; lon += 1024 / 12) {
    ctx.beginPath();
    ctx.moveTo(lon, 0);
    ctx.lineTo(lon, 512);
    ctx.stroke();
  }
  for (let lat = 0; lat <= 512; lat += 512 / 6) {
    ctx.beginPath();
    ctx.moveTo(0, lat);
    ctx.lineTo(1024, lat);
    ctx.stroke();
  }

  // Stylized cartographic landmass continents (Mediterranean / Africa / Eurasia / Americas)
  ctx.fillStyle = '#1E4D3B';
  ctx.strokeStyle = '#34D399';
  ctx.lineWidth = 1.2;

  const drawPoly = (pts: Array<[number, number]>) => {
    ctx.beginPath();
    pts.forEach(([u, v], idx) => {
      const x = u * canvas.width;
      const y = v * canvas.height;
      if (idx === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    });
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  };

  // Africa & Middle East
  drawPoly([
    [0.47, 0.34], [0.57, 0.33], [0.64, 0.39], [0.63, 0.47],
    [0.58, 0.54], [0.56, 0.72], [0.52, 0.78], [0.49, 0.63],
    [0.45, 0.48], [0.44, 0.39],
  ]);
  // Europe & Eurasia
  drawPoly([
    [0.46, 0.31], [0.50, 0.19], [0.66, 0.16], [0.83, 0.21],
    [0.88, 0.35], [0.78, 0.44], [0.68, 0.41], [0.59, 0.31],
  ]);
  // North America
  drawPoly([
    [0.14, 0.18], [0.31, 0.17], [0.34, 0.31], [0.26, 0.44],
    [0.21, 0.42], [0.16, 0.31],
  ]);
  // South America
  drawPoly([
    [0.27, 0.49], [0.35, 0.54], [0.34, 0.72], [0.29, 0.82],
    [0.26, 0.67],
  ]);
  // Australia
  drawPoly([
    [0.79, 0.60], [0.88, 0.61], [0.89, 0.72], [0.80, 0.73],
  ]);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Composite 6-part procedural GPS Block III satellite assembly (THREE.Group)
 */
function buildSatelliteModel(accentColorHex: string): THREE.Group {
  const group = new THREE.Group();

  const goldFoilMat = new THREE.MeshStandardMaterial({
    color: 0xd97706,
    metalness: 0.85,
    roughness: 0.25,
  });
  const titaniumMat = new THREE.MeshStandardMaterial({
    color: 0xcbd5e1,
    metalness: 0.8,
    roughness: 0.35,
  });
  const solarMat = new THREE.MeshPhysicalMaterial({
    color: 0x1d4ed8,
    metalness: 0.2,
    roughness: 0.2,
    clearcoat: 0.85,
    clearcoatRoughness: 0.15,
  });
  const beaconMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(accentColorHex),
    emissive: new THREE.Color(accentColorHex),
    emissiveIntensity: 0.45,
    roughness: 0.3,
  });

  // 1. Primary Spacecraft Bus (Gold Kapton thermal foil)
  const bus = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.46, 0.56), goldFoilMat);
  group.add(bus);

  // 2. Structural Adapter Collar
  const collar = new THREE.Mesh(
    new THREE.CylinderGeometry(0.24, 0.28, 0.14, 8),
    titaniumMat
  );
  collar.rotation.x = Math.PI / 2;
  collar.position.z = 0.32;
  group.add(collar);

  // 3. Nadir L-Band Phased Antenna Array Deck (+Z points toward Earth via lookAt)
  const antennaPlate = new THREE.Mesh(
    new THREE.CylinderGeometry(0.22, 0.22, 0.06, 12),
    beaconMat
  );
  antennaPlate.rotation.x = Math.PI / 2;
  antennaPlate.position.z = 0.4;
  group.add(antennaPlate);

  // 4 & 5. Solar Array Wings (Left & Right) + Yoke Struts
  const boom = new THREE.Mesh(
    new THREE.CylinderGeometry(0.03, 0.03, 2.3, 8),
    titaniumMat
  );
  boom.rotation.z = Math.PI / 2;
  group.add(boom);

  const panelGeo = new THREE.BoxGeometry(0.86, 0.42, 0.04);
  const leftPanel = new THREE.Mesh(panelGeo, solarMat);
  leftPanel.position.x = -0.82;
  group.add(leftPanel);

  const rightPanel = new THREE.Mesh(panelGeo, solarMat);
  rightPanel.position.x = 0.82;
  group.add(rightPanel);

  // 6. Zenith Telemetry Dish / Thruster Bell
  const thruster = new THREE.Mesh(
    new THREE.ConeGeometry(0.11, 0.18, 12),
    titaniumMat
  );
  thruster.rotation.x = -Math.PI / 2;
  thruster.position.z = -0.36;
  group.add(thruster);

  // Invisible raycast proxy box on layer 1 for reliable hovering
  const hitProxy = new THREE.Mesh(
    new THREE.BoxGeometry(2.2, 0.9, 1.1),
    new THREE.MeshBasicMaterial({ visible: false })
  );
  hitProxy.layers.set(1);
  group.add(hitProxy);

  return group;
}

export function SatelliteOrbit3D({
  t,
  solution3D,
  receiverLatDeg,
  receiverLonDeg,
  relativityEnabled,
}: SatelliteOrbit3DProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [dockCollapsed, setDockCollapsed] = useState(false);
  const [hoveredSat, setHoveredSat] = useState<{
    id: string;
    label: string;
    measuredRangeKm: number;
    correctedRangeKm: number;
  } | null>(null);

  const latestPropsRef = useRef({
    solution3D,
    receiverLatDeg,
    receiverLonDeg,
    relativityEnabled,
  });
  latestPropsRef.current = {
    solution3D,
    receiverLatDeg,
    receiverLonDeg,
    relativityEnabled,
  };

  const presetTriggerRef = useRef<((preset: 'global' | 'horizon' | 'zenith') => void) | null>(
    null
  );

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    // Software WebGL probe
    const isSoftwareGl = (() => {
      const gl = document.createElement('canvas').getContext('webgl2');
      if (!gl) return true;
      const ext = gl.getExtension('WEBGL_debug_renderer_info');
      const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
      const gpu = String(gl.getParameter(param));
      gl.getExtension('WEBGL_lose_context')?.loseContext();
      return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
    })();

    const width = container.clientWidth || 720;
    const height = container.clientHeight || 540;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x0b1220);
    scene.fog = new THREE.FogExp2(0x0b1220, 0.012);

    const camera = new THREE.PerspectiveCamera(45, width / height, 0.1, 200);
    camera.position.set(14, 11, 16);

    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      powerPreference: 'high-performance',
    });
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.1;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.setSize(width, height);
    container.appendChild(renderer.domElement);

    // Studio Environment Map (RoomEnvironment)
    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const roomEnv = new RoomEnvironment();
    scene.environment = pmremGenerator.fromScene(roomEnv, 0.04).texture;
    roomEnv.dispose();
    pmremGenerator.dispose();

    // Lighting Rig: Warm Directional Sun Key + Cool Hemisphere Fill
    const hemiLight = new THREE.HemisphereLight(0x93c5fd, 0x1e293b, 0.75);
    scene.add(hemiLight);

    const sunLight = new THREE.DirectionalLight(0xfffbeb, 1.9);
    sunLight.position.set(18, 14, 12);
    scene.add(sunLight);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.06;
    controls.minDistance = 5;
    controls.maxDistance = 42;

    // Earth Globe
    const earthRadiusScene = EARTH_RADIUS_KM * KM_TO_SCENE;
    const earthTexture = createEarthTexture();
    earthTexture.anisotropy = renderer.capabilities.getMaxAnisotropy();
    const earthGeo = new THREE.SphereGeometry(earthRadiusScene, 48, 32);
    const earthMat = new THREE.MeshStandardMaterial({
      map: earthTexture,
      roughness: 0.7,
      metalness: 0.08,
    });
    const earthMesh = new THREE.Mesh(earthGeo, earthMat);
    scene.add(earthMesh);

    // Subtle atmosphere rim
    const atmoGeo = new THREE.SphereGeometry(earthRadiusScene * 1.03, 40, 28);
    const atmoMat = new THREE.MeshBasicMaterial({
      color: 0x38bdf8,
      transparent: true,
      opacity: 0.1,
      side: THREE.BackSide,
      depthWrite: false,
    });
    scene.add(new THREE.Mesh(atmoGeo, atmoMat));

    // Orbital reference rings
    const orbitRadiusScene = GPS_ORBIT_RADIUS_KM * KM_TO_SCENE;
    const orbitRingGeo = new THREE.TorusGeometry(orbitRadiusScene, 0.02, 8, 120);
    const orbitRingMat = new THREE.MeshBasicMaterial({
      color: 0x475569,
      transparent: true,
      opacity: 0.45,
    });
    const ringTilts: Array<[number, number]> = [
      [0.95, 0.2],
      [0.95, 1.8],
      [-0.95, 0.9],
      [-0.95, 2.5],
    ];
    ringTilts.forEach(([rx, rz]) => {
      const ring = new THREE.Mesh(orbitRingGeo, orbitRingMat);
      ring.rotation.x = rx;
      ring.rotation.z = rz;
      scene.add(ring);
    });

    // True Receiver Marker Pin on Earth's surface
    const recPinGroup = new THREE.Group();
    const recSphere = new THREE.Mesh(
      new THREE.SphereGeometry(0.14, 16, 16),
      new THREE.MeshStandardMaterial({
        color: 0x10b981,
        emissive: 0x059669,
        emissiveIntensity: 0.6,
      })
    );
    recPinGroup.add(recSphere);
    scene.add(recPinGroup);

    // Estimated GPS Position Pin (shows divergence when Relativity OFF or <4 sats)
    const estSphere = new THREE.Mesh(
      new THREE.SphereGeometry(0.16, 16, 16),
      new THREE.MeshStandardMaterial({
        color: 0xef4444,
        emissive: 0xdc2626,
        emissiveIntensity: 0.7,
      })
    );
    scene.add(estSphere);

    // Satellite groups + beam lines + pseudorange spherical shells
    const satMap = new Map<
      string,
      {
        group: THREE.Group;
        beamLine: THREE.Line;
        rangeShell: THREE.Mesh;
      }
    >();

    const initialSats = latestPropsRef.current.solution3D.satellitePositionsKm;
    for (const sat of initialSats) {
      const group = buildSatelliteModel(sat.color);
      group.userData.satId = sat.id;
      group.traverse((child) => {
        if (child.layers.test(new THREE.Layers())) {
          child.userData.satId = sat.id;
        }
        child.userData.satId = sat.id;
      });
      scene.add(group);

      const beamGeo = new THREE.BufferGeometry().setFromPoints([
        new THREE.Vector3(),
        new THREE.Vector3(),
      ]);
      const beamMat = new THREE.LineBasicMaterial({
        color: new THREE.Color(sat.color),
        transparent: true,
        opacity: 0.8,
      });
      const beamLine = new THREE.Line(beamGeo, beamMat);
      scene.add(beamLine);

      // Translucent spherical wireframe ring / shell showing pseudorange radius in 3D space
      const shellGeo = new THREE.SphereGeometry(1, 24, 18);
      const shellMat = new THREE.MeshBasicMaterial({
        color: new THREE.Color(sat.color),
        wireframe: true,
        transparent: true,
        opacity: 0.12,
        depthWrite: false,
      });
      const rangeShell = new THREE.Mesh(shellGeo, shellMat);
      scene.add(rangeShell);

      satMap.set(sat.id, { group, beamLine, rangeShell });
    }

    // Damped camera preset state
    let transitionActive = false;
    const applyCameraPreset = (preset: 'global' | 'horizon' | 'zenith') => {
      const { receiverLatDeg: lat, receiverLonDeg: lon } = latestPropsRef.current;
      const recKm = latLonToECEF(lat, lon, EARTH_RADIUS_KM);
      const recScene = _vecA.set(
        recKm.x * KM_TO_SCENE,
        recKm.y * KM_TO_SCENE,
        recKm.z * KM_TO_SCENE
      );

      if (preset === 'global') {
        _targetCamPos.set(14, 11, 16);
        _targetLookAt.set(0, 0, 0);
      } else if (preset === 'horizon') {
        const upDir = recScene.clone().normalize();
        _targetCamPos
          .copy(recScene)
          .addScaledVector(upDir, 4.8)
          .add(new THREE.Vector3(3.2, 1.5, 3.2));
        _targetLookAt.copy(recScene);
      } else {
        const upDir = recScene.clone().normalize();
        _targetCamPos.copy(upDir).multiplyScalar(19);
        _targetLookAt.set(0, 0, 0);
      }
      transitionActive = true;
      requestRender();
    };
    presetTriggerRef.current = applyCameraPreset;

    controls.addEventListener('start', () => {
      transitionActive = false;
    });

    // Update dynamic geometry from latest React state
    const syncSceneData = () => {
      const {
        solution3D: sol,
        receiverLatDeg: lat,
        receiverLonDeg: lon,
        relativityEnabled: relOn,
      } = latestPropsRef.current;

      const recKm = latLonToECEF(lat, lon, EARTH_RADIUS_KM);
      recPinGroup.position.set(
        recKm.x * KM_TO_SCENE,
        recKm.y * KM_TO_SCENE,
        recKm.z * KM_TO_SCENE
      );

      estSphere.position.set(
        sol.estimatedPosKm.x * KM_TO_SCENE,
        sol.estimatedPosKm.y * KM_TO_SCENE,
        sol.estimatedPosKm.z * KM_TO_SCENE
      );
      estSphere.visible = !relOn || sol.positionErrorM > 150 || sol.underdetermined;

      for (const sat of sol.satellitePositionsKm) {
        const entry = satMap.get(sat.id);
        if (!entry) continue;
        const { group, beamLine, rangeShell } = entry;

        group.visible = sat.enabled;
        beamLine.visible = sat.enabled;
        rangeShell.visible = sat.enabled;

        group.position.set(
          sat.posKm.x * KM_TO_SCENE,
          sat.posKm.y * KM_TO_SCENE,
          sat.posKm.z * KM_TO_SCENE
        );
        group.lookAt(0, 0, 0);

        const posAttr = beamLine.geometry.attributes
          .position as THREE.BufferAttribute;
        posAttr.setXYZ(0, group.position.x, group.position.y, group.position.z);
        posAttr.setXYZ(
          1,
          recPinGroup.position.x,
          recPinGroup.position.y,
          recPinGroup.position.z
        );
        posAttr.needsUpdate = true;

        const shellRadiusScene = sat.correctedRangeKm * KM_TO_SCENE;
        rangeShell.position.copy(group.position);
        rangeShell.scale.setScalar(shellRadiusScene);
      }
    };

    // Coalesced on-demand renderer + software WebGL afterDraw guard
    let frameId = 0;
    let renderBusy = false;
    let renderDirty = false;
    let disposed = false;
    const clock = new THREE.Clock();

    function afterDraw(cb: () => void) {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (disposed) return;
        const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (state === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    }

    function requestRender() {
      if (disposed) return;
      if (renderBusy) {
        renderDirty = true;
        return;
      }
      renderBusy = true;
      frameId = requestAnimationFrame(() => {
        if (disposed) return;
        renderDirty = false;
        const dt = Math.min(clock.getDelta(), 0.05);

        syncSceneData();

        if (transitionActive) {
          camera.position.x = THREE.MathUtils.damp(
            camera.position.x,
            _targetCamPos.x,
            6,
            dt
          );
          camera.position.y = THREE.MathUtils.damp(
            camera.position.y,
            _targetCamPos.y,
            6,
            dt
          );
          camera.position.z = THREE.MathUtils.damp(
            camera.position.z,
            _targetCamPos.z,
            6,
            dt
          );
          controls.target.x = THREE.MathUtils.damp(
            controls.target.x,
            _targetLookAt.x,
            6,
            dt
          );
          controls.target.y = THREE.MathUtils.damp(
            controls.target.y,
            _targetLookAt.y,
            6,
            dt
          );
          controls.target.z = THREE.MathUtils.damp(
            controls.target.z,
            _targetLookAt.z,
            6,
            dt
          );
          if (
            camera.position.distanceTo(_targetCamPos) < 0.05 &&
            controls.target.distanceTo(_targetLookAt) < 0.05
          ) {
            transitionActive = false;
          } else {
            renderDirty = true;
          }
        }

        controls.update();
        renderer.render(scene, camera);

        const done = () => {
          renderBusy = false;
          if (renderDirty) requestRender();
        };
        if (isSoftwareGl) afterDraw(done);
        else done();
      });
    }

    controls.addEventListener('change', requestRender);
    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }
    syncSceneData();
    requestRender();

    // Raycast hover inspection on layer 1
    const raycaster = new THREE.Raycaster();
    raycaster.layers.set(1);
    const pointerNdc = new THREE.Vector2();
    let lastRaycastMs = 0;

    const handlePointerMove = (e: PointerEvent) => {
      const now = performance.now();
      if (now - lastRaycastMs < 40) return;
      lastRaycastMs = now;

      const rect = renderer.domElement.getBoundingClientRect();
      pointerNdc.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      pointerNdc.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointerNdc, camera);
      const hits = raycaster.intersectObjects(scene.children, true);
      if (hits.length > 0) {
        const satId = hits[0].object.userData.satId as string | undefined;
        const found = latestPropsRef.current.solution3D.satellitePositionsKm.find(
          (s) => s.id === satId && s.enabled
        );
        if (found) {
          setHoveredSat({
            id: found.id,
            label: found.label,
            measuredRangeKm: found.measuredRangeKm,
            correctedRangeKm: found.correctedRangeKm,
          });
          renderer.domElement.style.cursor = 'pointer';
          return;
        }
      }
      setHoveredSat(null);
      renderer.domElement.style.cursor = 'grab';
    };

    renderer.domElement.addEventListener('pointermove', handlePointerMove);

    const handleResize = () => {
      if (!container) return;
      const w = container.clientWidth || 720;
      const h = container.clientHeight || 540;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
      requestRender();
    };
    const ro = new ResizeObserver(handleResize);
    ro.observe(container);

    // Expose sync trigger on container element for prop changes
    (container as HTMLDivElement & { __sync3D?: () => void }).__sync3D = () => {
      syncSceneData();
      requestRender();
    };

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      ro.disconnect();
      renderer.domElement.removeEventListener('pointermove', handlePointerMove);
      controls.dispose();
      earthTexture.dispose();
      earthGeo.dispose();
      earthMat.dispose();
      atmoGeo.dispose();
      atmoMat.dispose();
      orbitRingGeo.dispose();
      orbitRingMat.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  // Sync updated GPS solution into existing WebGL scene without tearing down renderer
  useEffect(() => {
    const container = mountRef.current as (HTMLDivElement & { __sync3D?: () => void }) | null;
    if (container && container.__sync3D) {
      container.__sync3D();
    }
  }, [solution3D, receiverLatDeg, receiverLonDeg, relativityEnabled]);

  return (
    <div className="flex flex-col overflow-hidden rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 bg-slate-50 px-4 py-3 dark:border-slate-800 dark:bg-slate-950/70">
        <div>
          <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
            {t.orbit3d.title}
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400">{t.orbit3d.subtitle}</p>
        </div>
        <span dir="ltr" className="font-mono-tech text-xs text-slate-500 dark:text-slate-400">
          {t.orbit3d.meoAltitudeNote}
        </span>
      </div>

      {/* Isolated 3D WebGL Stage */}
      <div dir="ltr" className="relative h-[470px] w-full bg-[#0B1220] lg:h-[540px]">
        <div ref={mountRef} className="h-full w-full" />

        {/* Static top-left hover telemetry readout (solid background, zero backdrop-blur) */}
        <div className="pointer-events-none absolute top-3 left-3 max-w-xs rounded-lg border border-slate-700 bg-slate-900/95 px-3 py-2 text-xs text-slate-100">
          {hoveredSat ? (
            <div className="space-y-1">
              <div className="font-mono-tech font-semibold text-sky-400">
                {hoveredSat.label}
              </div>
              <div className="flex justify-between gap-4">
                <span className="text-slate-400">{t.orbit3d.satTooltipRange}:</span>
                <span className="font-mono-tech">
                  {hoveredSat.measuredRangeKm.toFixed(2)} km
                </span>
              </div>
              <div className="flex justify-between gap-4">
                <span className="text-slate-400">{t.orbit3d.satTooltipCorrected}:</span>
                <span className="font-mono-tech text-emerald-400">
                  {hoveredSat.correctedRangeKm.toFixed(2)} km
                </span>
              </div>
            </div>
          ) : (
            <span className="text-slate-300">{t.orbit3d.hoverPrompt}</span>
          )}
        </div>

        {/* Collapsible Bottom Camera Dock (Zero Viewport Occlusion, solid surface) */}
        <div className="absolute bottom-4 left-1/2 flex -translate-x-1/2 flex-col items-center">
          <button
            type="button"
            onClick={() => setDockCollapsed((v) => !v)}
            className="mb-1.5 inline-flex items-center gap-1 rounded-md border border-slate-700 bg-slate-900/95 px-2.5 py-1 text-[11px] font-semibold text-slate-200 hover:bg-slate-800"
          >
            {dockCollapsed ? (
              <>
                <ChevronUp className="h-3 w-3" aria-hidden="true" />
                <span>{t.orbit3d.showControls}</span>
              </>
            ) : (
              <>
                <ChevronDown className="h-3 w-3" aria-hidden="true" />
                <span>{t.orbit3d.hideControls}</span>
              </>
            )}
          </button>

          {!dockCollapsed && (
            <div className="flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-900/95 p-1.5">
              <button
                type="button"
                onClick={() => presetTriggerRef.current?.('global')}
                className="shrink-0 whitespace-nowrap rounded-md px-3 py-1.5 text-xs font-semibold text-slate-100 transition-colors hover:bg-slate-800"
              >
                {t.orbit3d.camGlobal}
              </button>
              <button
                type="button"
                onClick={() => presetTriggerRef.current?.('horizon')}
                className="shrink-0 whitespace-nowrap rounded-md px-3 py-1.5 text-xs font-semibold text-slate-100 transition-colors hover:bg-slate-800"
              >
                {t.orbit3d.camHorizon}
              </button>
              <button
                type="button"
                onClick={() => presetTriggerRef.current?.('zenith')}
                className="shrink-0 whitespace-nowrap rounded-md px-3 py-1.5 text-xs font-semibold text-slate-100 transition-colors hover:bg-slate-800"
              >
                {t.orbit3d.camCluster}
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
