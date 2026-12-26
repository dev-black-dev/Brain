import { useEffect, useRef } from 'react';
import { MODEL_URL, REGIONS, TEXT } from '../data/brain.js';
import { classifyRegionName, getAnatomicalSide } from './model.js';

const INITIAL_CAMERA = { theta: 0.95, phi: 1.38, radius: 5.9 };

function disposeObject(object) {
  object.traverse((child) => {
    child.geometry?.dispose();
    const materials = Array.isArray(child.material) ? child.material : [child.material];
    materials.forEach((material) => material?.dispose());
  });
}

function createEnvironmentTexture(THREE) {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 256;
  const context = canvas.getContext('2d');
  if (!context) return null;

  const background = context.createLinearGradient(0, 0, 0, canvas.height);
  background.addColorStop(0, '#d6c5bd');
  background.addColorStop(0.5, '#54494a');
  background.addColorStop(1, '#17171b');
  context.fillStyle = background;
  context.fillRect(0, 0, canvas.width, canvas.height);

  [42, 220, 394].forEach((x, index) => {
    const softbox = context.createLinearGradient(x, 0, x + 76, 0);
    const tint = index === 1 ? '225,231,242' : '255,235,226';
    softbox.addColorStop(0, `rgba(${tint},0)`);
    softbox.addColorStop(0.28, `rgba(${tint},0.28)`);
    softbox.addColorStop(0.5, `rgba(${tint},0.78)`);
    softbox.addColorStop(0.72, `rgba(${tint},0.28)`);
    softbox.addColorStop(1, `rgba(${tint},0)`);
    context.fillStyle = softbox;
    context.fillRect(x, 24, 76, 208);
  });

  const texture = new THREE.CanvasTexture(canvas);
  texture.mapping = THREE.EquirectangularReflectionMapping;
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

function regionViewDirection(THREE, id) {
  const directions = {
    frontal: [0.45, 0.22, 0.88],
    occipital: [0.35, 0.18, -0.92],
    parietal: [0.55, 0.78, -0.22],
    temporal: [0.95, 0.08, 0.25],
    cerebellum: [0.55, -0.35, -0.75],
    brainstem: [0.65, -0.28, 0.72],
    hippocampus: [0.92, 0.22, 0.32],
    ventricles: [0.9, 0.32, 0.3],
  };
  return new THREE.Vector3(...(directions[id] ?? [0.8, 0.3, 0.6])).normalize();
}

export function useBrainScene(canvasRef, controls, onSelect, onHover, onLoading, onError) {
  const controlsRef = useRef(controls);
  const onSelectRef = useRef(onSelect);
  const onHoverRef = useRef(onHover);
  const onLoadingRef = useRef(onLoading);
  const onErrorRef = useRef(onError);

  controlsRef.current = controls;
  onSelectRef.current = onSelect;
  onHoverRef.current = onHover;
  onLoadingRef.current = onLoading;
  onErrorRef.current = onError;

  useEffect(() => {
    let disposed = false;
    let cleanup = () => {};

    const initialize = async () => {
      const [
        THREE,
        { GLTFLoader },
        { CSS2DObject, CSS2DRenderer },
      ] = await Promise.all([
        import('three'),
        import('three/addons/loaders/GLTFLoader.js'),
        import('three/addons/renderers/CSS2DRenderer.js'),
      ]);

      if (disposed) return;
      const container = canvasRef.current;
      if (!container) return;

      let active = true;
      let frameId = 0;
      let modelReady = false;
      let hoveredId = null;
      let lastSelectedId = null;
      let lastLanguage = controlsRef.current.language;
      let lastResetVersion = controlsRef.current.resetVersion;
      let lastPointerDistance = 0;
      let previousPinchDistance = null;
      let autoRotate = true;
      let camTheta = INITIAL_CAMERA.theta;
      let camPhi = INITIAL_CAMERA.phi;
      let camRadius = INITIAL_CAMERA.radius;
      let goalTheta = camTheta;
      let goalPhi = camPhi;
      let goalRadius = camRadius;
      let pointerStart = null;
      const activePointers = new Map();
      const regionMap = Object.fromEntries(REGIONS.map((region) => [region.id, region]));
      const regionMeshes = Object.fromEntries(REGIONS.map((region) => [region.id, []]));
      const regionCenters = {};
      const regionCameraPositions = {};
      const clickableMeshes = [];
      const labelObjects = [];
      const pulseObjects = [];
      const raycaster = new THREE.Raycaster();
      const pointerNdc = new THREE.Vector2();
      const tmpVector = new THREE.Vector3();
      const cameraTarget = new THREE.Vector3();
      const goalTarget = new THREE.Vector3();
      const clock = new THREE.Clock();

      let renderer;
      try {
        renderer = new THREE.WebGLRenderer({
          antialias: true,
          alpha: true,
          powerPreference: 'high-performance',
        });
      } catch {
        onLoadingRef.current(false);
        onErrorRef.current(TEXT[controlsRef.current.language].modelError);
        return undefined;
      }

      const scene = new THREE.Scene();
      const camera = new THREE.PerspectiveCamera(40, 1, 0.05, 100);
      const labelsRenderer = new CSS2DRenderer();
      const brainRoot = new THREE.Group();
      const pathwayGroup = new THREE.Group();
      const environment = createEnvironmentTexture(THREE);
      const loadingManager = new THREE.LoadingManager();
      const loader = new GLTFLoader(loadingManager);

      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      renderer.outputColorSpace = THREE.SRGBColorSpace;
      renderer.toneMapping = THREE.ACESFilmicToneMapping;
      renderer.toneMappingExposure = 0.94;
      renderer.domElement.className = 'brain-webgl';
      renderer.domElement.setAttribute('aria-hidden', 'true');
      container.append(renderer.domElement);

      labelsRenderer.domElement.className = 'brain-label-layer';
      labelsRenderer.domElement.setAttribute('aria-hidden', 'true');
      container.append(labelsRenderer.domElement);

    scene.environment = environment;
    scene.add(new THREE.AmbientLight(0xffffff, 0.12));
    scene.add(new THREE.HemisphereLight(0xf6e8e2, 0x211c20, 0.46));

    const keyLight = new THREE.DirectionalLight(0xffe6dc, 0.82);
    keyLight.position.set(5, 6, 6);
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0xd8c6c0, 0.28);
    rimLight.position.set(-6, 3, -5);
    scene.add(rimLight);

    const fillLight = new THREE.DirectionalLight(0x9ca8ba, 0.18);
    fillLight.position.set(2, -4, -4);
    scene.add(fillLight);

    scene.add(brainRoot);
    brainRoot.add(pathwayGroup);

    const resize = () => {
      const { width, height } = container.getBoundingClientRect();
      if (!width || !height) return;
      camera.aspect = width / height;
      camera.updateProjectionMatrix();
      renderer.setSize(width, height);
      labelsRenderer.setSize(width, height);
    };

    const resizeObserver = new ResizeObserver(resize);
    resizeObserver.observe(container);
    resize();

    function pointFromPointer(event) {
      const rect = renderer.domElement.getBoundingClientRect();
      pointerNdc.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
      pointerNdc.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointerNdc, camera);
      return raycaster.intersectObjects(clickableMeshes, false);
    }

    function hitFromPointer(event) {
      const hits = pointFromPointer(event);
      const options = controlsRef.current;
      const visibleHits = hits.filter(({ object }) => {
        const { regionId, side } = object.userData;
        const region = regionMap[regionId];
        if (!object.visible || !region) return false;
        return !(options.reveal && !region.deep && region.id !== 'cerebellum' && region.id !== 'brainstem' && side === 'left');
      });

      if (options.xray) {
        const deepHit = visibleHits.find(({ object }) => regionMap[object.userData.regionId]?.deep);
        if (deepHit) return deepHit.object.userData;
      }

      return visibleHits[0]?.object.userData ?? null;
    }

    function pointerDown(event) {
      if (event.button !== undefined && event.button !== 0) return;
      renderer.domElement.setPointerCapture(event.pointerId);
      activePointers.set(event.pointerId, { x: event.clientX, y: event.clientY });
      if (activePointers.size === 1) {
        pointerStart = { x: event.clientX, y: event.clientY };
        lastPointerDistance = 0;
        autoRotate = false;
      } else {
        pointerStart = null;
        const [first, second] = [...activePointers.values()];
        previousPinchDistance = Math.hypot(first.x - second.x, first.y - second.y);
      }
    }

    function pointerMove(event) {
      if (activePointers.has(event.pointerId)) {
        activePointers.set(event.pointerId, { x: event.clientX, y: event.clientY });
        if (activePointers.size >= 2) {
          const [first, second] = [...activePointers.values()];
          const distance = Math.hypot(first.x - second.x, first.y - second.y);
          if (previousPinchDistance !== null) {
            goalRadius = THREE.MathUtils.clamp(goalRadius + (previousPinchDistance - distance) * 0.015, 2, 10.5);
          }
          previousPinchDistance = distance;
        } else if (pointerStart) {
          const dx = event.clientX - pointerStart.x;
          const dy = event.clientY - pointerStart.y;
          lastPointerDistance += Math.abs(dx) + Math.abs(dy);
          goalTheta -= dx * 0.0072;
          goalPhi = THREE.MathUtils.clamp(goalPhi - dy * 0.0062, 0.2, Math.PI - 0.2);
          pointerStart = { x: event.clientX, y: event.clientY };
        }
        return;
      }

      const hit = hitFromPointer(event);
      const nextHoveredId = hit?.regionId ?? null;
      if (hoveredId !== nextHoveredId) {
        hoveredId = nextHoveredId;
        container.classList.toggle('has-hover', Boolean(hoveredId));
        onHoverRef.current(hoveredId);
      }
    }

    function pointerUp(event) {
      if (!activePointers.has(event.pointerId)) return;
      const wasSingleTap = activePointers.size === 1 && lastPointerDistance < 8;
      activePointers.delete(event.pointerId);
      previousPinchDistance = null;
      pointerStart = null;
      if (renderer.domElement.hasPointerCapture(event.pointerId)) {
        renderer.domElement.releasePointerCapture(event.pointerId);
      }
      if (wasSingleTap) {
        const hit = hitFromPointer(event);
        if (hit) onSelectRef.current(hit.regionId);
      }
    }

    function pointerCancel(event) {
      activePointers.delete(event.pointerId);
      pointerStart = null;
      previousPinchDistance = null;
      if (renderer.domElement.hasPointerCapture(event.pointerId)) {
        renderer.domElement.releasePointerCapture(event.pointerId);
      }
    }

    function pointerLeave() {
      if (activePointers.size || !hoveredId) return;
      hoveredId = null;
      container.classList.remove('has-hover');
      onHoverRef.current(null);
    }

    function wheel(event) {
      event.preventDefault();
      goalRadius = THREE.MathUtils.clamp(goalRadius + event.deltaY * 0.0042, 2, 10.5);
    }

    renderer.domElement.addEventListener('pointerdown', pointerDown);
    renderer.domElement.addEventListener('pointermove', pointerMove);
    renderer.domElement.addEventListener('pointerup', pointerUp);
    renderer.domElement.addEventListener('pointercancel', pointerCancel);
    renderer.domElement.addEventListener('pointerleave', pointerLeave);
    renderer.domElement.addEventListener('wheel', wheel, { passive: false });

    const loadingText = TEXT[controlsRef.current.language];
    onErrorRef.current('');
    onLoadingRef.current(true, 0);

      loader.load(
        MODEL_URL,
        (gltf) => {
        if (!active) {
          disposeObject(gltf.scene);
          return;
        }

        const model = gltf.scene;
        const originalBounds = new THREE.Box3().setFromObject(model);
        const originalSize = originalBounds.getSize(new THREE.Vector3());
        const originalCenter = originalBounds.getCenter(new THREE.Vector3());
        const scale = 3.55 / (Math.max(originalSize.x, originalSize.y, originalSize.z) || 1);
        model.scale.setScalar(scale);
        model.position.set(
          -originalCenter.x * scale,
          -originalCenter.y * scale,
          -originalCenter.z * scale,
        );
        brainRoot.add(model);
        model.updateMatrixWorld(true);

        model.traverse((child) => {
          if (!child.isMesh) return;
          const nameChain = `${child.name} ${child.parent?.name ?? ''}`;
          const regionId = classifyRegionName(nameChain);
          if (!regionId) return;

          const region = regionMap[regionId];
          const bounds = new THREE.Box3().setFromObject(child);
          const direction = bounds.getCenter(new THREE.Vector3()).normalize();
          if (direction.lengthSq() < 0.01) direction.set(0, 0.2, 0);

          child.material = new THREE.MeshPhysicalMaterial({
            color: region.tissueColor,
            emissive: region.color,
            emissiveIntensity: region.deep ? 0.035 : 0,
            roughness: region.deep ? 0.72 : regionId === 'cerebellum' ? 0.82 : 0.76,
            metalness: 0,
            clearcoat: 0.06,
            clearcoatRoughness: 0.82,
            envMapIntensity: 0.38,
            side: THREE.DoubleSide,
            transparent: true,
            opacity: region.id === 'ventricles' ? 0.88 : 1,
          });
          child.userData = {
            regionId,
            side: getAnatomicalSide(nameChain),
            basePosition: child.position.clone(),
            explodeOffset: direction.multiplyScalar(region.deep ? 0.25 : 0.85),
            localScale: scale,
          };
          clickableMeshes.push(child);
          regionMeshes[regionId].push(child);
        });

        REGIONS.forEach((region) => {
          const meshes = regionMeshes[region.id];
          if (!meshes.length) return;
          const bounds = new THREE.Box3();
          meshes.forEach((mesh) => bounds.expandByObject(mesh));
          const center = bounds.getCenter(new THREE.Vector3());
          regionCenters[region.id] = center;
          regionCameraPositions[region.id] = center.clone().addScaledVector(regionViewDirection(THREE, region.id), 3.8);

          const label = document.createElement('button');
          label.type = 'button';
          label.className = 'brain-label';
          label.setAttribute('aria-label', region[controlsRef.current.language].name);
          label.textContent = region[controlsRef.current.language].short;
          label.addEventListener('click', () => onSelectRef.current(region.id));
          const labelObject = new CSS2DObject(label);
          labelObject.position.copy(center);
          brainRoot.add(labelObject);
          labelObjects.push({ region, element: label, object: labelObject });
        });

        const seenPairs = new Set();
        REGIONS.forEach((region) => {
          const start = regionCenters[region.id];
          if (!start) return;
          region.connections.forEach((targetId) => {
            const end = regionCenters[targetId];
            const key = [region.id, targetId].sort().join('--');
            if (!end || seenPairs.has(key)) return;
            seenPairs.add(key);

            const middle = start.clone().add(end).multiplyScalar(0.5);
            middle.y += 0.14;
            const curve = new THREE.CatmullRomCurve3([start, middle, end]);
            const lineMaterial = new THREE.LineBasicMaterial({
              color: 0x38bdf8,
              transparent: true,
              opacity: 0.1,
              depthWrite: false,
            });
            pathwayGroup.add(new THREE.Line(
              new THREE.BufferGeometry().setFromPoints(curve.getPoints(22)),
              lineMaterial,
            ));

            const pulseMaterial = new THREE.MeshBasicMaterial({
              color: 0xe0f2fe,
              transparent: true,
              opacity: 0.42,
              depthWrite: false,
            });
            const pulse = new THREE.Mesh(new THREE.SphereGeometry(0.042, 10, 10), pulseMaterial);
            pathwayGroup.add(pulse);
            pulseObjects.push({
              a: region.id,
              b: targetId,
              curve,
              lineMaterial,
              pulse,
              pulseMaterial,
              position: Math.random(),
              speed: 0.25 + Math.random() * 0.22,
            });
          });
        });

        modelReady = true;
        pathwayGroup.visible = controlsRef.current.pulses;
        onLoadingRef.current(false, 100);
        },
        (event) => {
          if (event.total) onLoadingRef.current(true, Math.min(99, Math.round((event.loaded / event.total) * 100)));
        },
        () => {
          if (!active) return;
          onLoadingRef.current(false, 0);
          onErrorRef.current(loadingText.loadingError);
        },
      );

    function animate() {
      if (!active) return;
      frameId = window.requestAnimationFrame(animate);
      const delta = Math.min(clock.getDelta(), 0.05);
      const elapsed = clock.getElapsedTime();
      const options = controlsRef.current;

      if (options.resetVersion !== lastResetVersion) {
        lastResetVersion = options.resetVersion;
        camTheta = goalTheta = INITIAL_CAMERA.theta;
        camPhi = goalPhi = INITIAL_CAMERA.phi;
        camRadius = goalRadius = INITIAL_CAMERA.radius;
        cameraTarget.set(0, 0, 0);
        goalTarget.set(0, 0, 0);
        autoRotate = true;
      }

      if (options.selectedId !== lastSelectedId && options.selectedId) {
        lastSelectedId = options.selectedId;
        const center = regionCenters[options.selectedId];
        const position = regionCameraPositions[options.selectedId];
        if (center && position) {
          const offset = position.clone().sub(center);
          goalRadius = offset.length();
          goalPhi = Math.acos(THREE.MathUtils.clamp(offset.y / goalRadius, -1, 1));
          goalTheta = Math.atan2(offset.x, offset.z);
          goalTarget.copy(center);
          autoRotate = false;
        }
      } else if (!options.selectedId) {
        lastSelectedId = null;
      }

      if (lastLanguage !== options.language) {
        lastLanguage = options.language;
        labelObjects.forEach(({ region, element }) => {
          element.setAttribute('aria-label', region[options.language].name);
          element.textContent = region[options.language].short;
        });
      }

      if (autoRotate && activePointers.size === 0) goalTheta += delta * 0.2;
      const damp = 1 - Math.exp(-delta * 5.2);
      camTheta += (goalTheta - camTheta) * damp;
      camPhi += (goalPhi - camPhi) * damp;
      camRadius += (goalRadius - camRadius) * damp;
      cameraTarget.lerp(goalTarget, damp);
      camera.position.set(
        cameraTarget.x + camRadius * Math.sin(camPhi) * Math.sin(camTheta),
        cameraTarget.y + camRadius * Math.cos(camPhi),
        cameraTarget.z + camRadius * Math.sin(camPhi) * Math.cos(camTheta),
      );
      camera.lookAt(cameraTarget);

      brainRoot.position.y = Math.sin(elapsed * 1.1) * 0.035;

      if (modelReady) {
        const selected = options.selectedId;
        const connected = new Set(selected ? regionMap[selected].connections : []);
        clickableMeshes.forEach((mesh) => {
          const region = regionMap[mesh.userData.regionId];
          const { basePosition, explodeOffset, localScale, side } = mesh.userData;
          tmpVector.copy(basePosition);
          if (options.exploded) tmpVector.addScaledVector(explodeOffset, 1 / (localScale || 1));
          mesh.position.lerp(tmpVector, 1 - Math.exp(-delta * 6));

          const hiddenByReveal = options.reveal && !region.deep
            && region.id !== 'cerebellum' && region.id !== 'brainstem' && side === 'left';
          let opacity = region.id === 'ventricles' ? 0.9 : 1;
          let emission = region.deep ? 0.035 : 0;
          if (hiddenByReveal) {
            opacity = 0;
          } else if (options.xray) {
            opacity = region.deep ? 1 : selected === region.id ? 0.42 : 0.14;
            emission = region.deep ? 0.38 + Math.sin(elapsed * 3) * 0.08 : selected === region.id ? 0.12 : 0.015;
          } else if (selected === region.id) {
            emission = 0.13 + Math.sin(elapsed * 4) * 0.04;
          } else if (selected && connected.has(region.id)) {
            opacity = 0.78;
            emission = 0.035;
          } else if (selected) {
            opacity = region.deep ? 0.35 : 0.22;
            emission = 0;
          } else if (options.hoveredId === region.id) {
            emission = 0.08;
          }

          if (options.style === 'atlas') {
            mesh.material.color.set(region.color);
          } else {
            mesh.material.color.set(region.tissueColor);
          }
          mesh.material.opacity += (opacity - mesh.material.opacity) * (1 - Math.exp(-delta * 7));
          mesh.material.emissiveIntensity += (emission - mesh.material.emissiveIntensity) * (1 - Math.exp(-delta * 7));
          mesh.material.depthWrite = mesh.material.opacity > 0.5;
          mesh.visible = mesh.material.opacity > 0.02;
        });

        pathwayGroup.visible = options.pulses;
        if (options.pulses) {
          pulseObjects.forEach((path) => {
            const emphasized = selected && (path.a === selected || path.b === selected);
            path.position = (path.position + delta * (emphasized ? path.speed * 2.1 : path.speed * 0.55)) % 1;
            path.pulse.position.copy(path.curve.getPointAt(path.position));
            path.pulse.scale.setScalar(emphasized ? 1.5 : 0.65);
            const lineOpacity = selected ? emphasized ? 0.68 : 0.03 : options.xray || options.reveal ? 0.36 : 0.1;
            path.lineMaterial.opacity += (lineOpacity - path.lineMaterial.opacity) * 0.12;
            path.pulseMaterial.opacity = selected ? emphasized ? 0.96 : 0.08 : options.xray || options.reveal ? 0.92 : 0.42;
            path.lineMaterial.color.set(emphasized ? regionMap[selected].color : 0x38bdf8);
            path.pulseMaterial.color.set(emphasized ? 0xffffff : 0xbae6fd);
          });
        }

        labelObjects.forEach(({ region, object }) => {
          const deepHidden = region.deep && !options.xray && !options.reveal && !options.exploded;
          object.visible = options.labels && !deepHidden;
        });
      }

      renderer.render(scene, camera);
      labelsRenderer.render(scene, camera);
    }

    animate();
      return () => {
        active = false;
        window.cancelAnimationFrame(frameId);
        resizeObserver.disconnect();
        renderer.domElement.removeEventListener('pointerdown', pointerDown);
        renderer.domElement.removeEventListener('pointermove', pointerMove);
        renderer.domElement.removeEventListener('pointerup', pointerUp);
        renderer.domElement.removeEventListener('pointercancel', pointerCancel);
        renderer.domElement.removeEventListener('pointerleave', pointerLeave);
        renderer.domElement.removeEventListener('wheel', wheel);
        container.classList.remove('has-hover');
        disposeObject(scene);
        environment?.dispose();
        renderer.dispose();
        renderer.domElement.remove();
        labelsRenderer.domElement.remove();
      };
    };

    initialize().then((destroy) => {
      cleanup = destroy ?? (() => {});
      if (disposed) cleanup();
    }).catch(() => {
      if (!disposed) {
        onLoadingRef.current(false);
        onErrorRef.current(TEXT[controlsRef.current.language].modelError);
      }
    });

    return () => {
      disposed = true;
      cleanup();
    };
  }, [canvasRef]);
}
