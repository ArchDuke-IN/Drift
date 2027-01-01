import { useEffect, useRef } from "react";
import * as THREE from "three";
import { LOGO_CONTOURS } from "../lib/logoContours";

interface Logo3DProps {
  size?: number;
  spinningOut?: boolean;
  className?: string;
}

export function Logo3D({ size = 156, spinningOut = false, className = "" }: Logo3DProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const spinningOutRef = useRef(spinningOut);
  spinningOutRef.current = spinningOut;

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(34, 1, 0.1, 100);
    camera.position.set(0, 0, 4.4);

    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: true,
      powerPreference: "high-performance",
    });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setSize(size, size);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;
    container.appendChild(renderer.domElement);

    const ambient = new THREE.AmbientLight(0xf5f3ee, 1.5);
    scene.add(ambient);

    const keyLight = new THREE.DirectionalLight(0xffffff, 2.4);
    keyLight.position.set(3, 4, 5);
    scene.add(keyLight);

    const warmRim = new THREE.DirectionalLight(0xc47d61, 1.8);
    warmRim.position.set(-4, -2, 2.5);
    scene.add(warmRim);

    const lavenderRim = new THREE.DirectionalLight(0xe9cee3, 1.4);
    lavenderRim.position.set(3, -3, -2);
    scene.add(lavenderRim);

    const material = new THREE.MeshPhysicalMaterial({
      color: 0x141413,
      roughness: 0.26,
      metalness: 0.18,
      clearcoat: 0.65,
      clearcoatRoughness: 0.2,
    });

    const rootGroup = new THREE.Group();
    scene.add(rootGroup);

    const partMeshes: { mesh: THREE.Mesh; targetZ: number; phaseOffset: number }[] = [];

    LOGO_CONTOURS.forEach((contour, idx) => {
      if (contour.outer.length < 3) return;
      const shape = new THREE.Shape();
      shape.moveTo(contour.outer[0][0], contour.outer[0][1]);
      for (let i = 1; i < contour.outer.length; i++) {
        shape.lineTo(contour.outer[i][0], contour.outer[i][1]);
      }
      shape.closePath();

      for (const holePts of contour.holes) {
        if (holePts.length < 3) continue;
        const hole = new THREE.Path();
        hole.moveTo(holePts[0][0], holePts[0][1]);
        for (let i = 1; i < holePts.length; i++) {
          hole.lineTo(holePts[i][0], holePts[i][1]);
        }
        hole.closePath();
        shape.holes.push(hole);
      }

      const geo = new THREE.ExtrudeGeometry(shape, {
        depth: 0.18,
        bevelEnabled: true,
        bevelThickness: 0.035,
        bevelSize: 0.025,
        bevelSegments: 2,
        curveSegments: 8,
      });
      geo.translate(0, 0, -0.09);

      const mesh = new THREE.Mesh(geo, material);
      const targetZ = idx === 0 ? 0.05 : idx === 1 ? 0.0 : -0.04;
      mesh.position.z = targetZ;
      rootGroup.add(mesh);
      partMeshes.push({ mesh, targetZ, phaseOffset: idx * 0.45 });
    });

    let rafId = 0;
    const start = performance.now();
    let spinOutStart: number | null = null;

    const animate = (now: number) => {
      const t = (now - start) / 1000;
      const intro = Math.min(1, t / 0.85);
      const ease = 1 - Math.pow(1 - intro, 3);

      if (spinningOutRef.current) {
        if (spinOutStart === null) spinOutStart = now;
        const outT = Math.min(1, (now - spinOutStart) / 0.72);
        // Smooth ease-in-out so it spins fast mid-flight and lands cleanly face-on (4π = 2 full spins)
        const outEase =
          outT < 0.5
            ? 4 * outT * outT * outT
            : 1 - Math.pow(-2 * outT + 2, 3) / 2;
        rootGroup.rotation.y = outEase * Math.PI * 4;
        rootGroup.rotation.x = (1 - outEase) * 0.25;
        rootGroup.scale.setScalar(1);
        for (const p of partMeshes) {
          p.mesh.position.z = p.targetZ * (1 - outEase);
        }
      } else {
        rootGroup.rotation.y = (1 - ease) * -Math.PI * 0.65 + Math.sin(t * 2.2) * 0.2;
        rootGroup.rotation.x = (1 - ease) * 0.4 + Math.cos(t * 1.7) * 0.1;
        rootGroup.scale.setScalar(0.75 + 0.25 * ease);

        for (const p of partMeshes) {
          p.mesh.position.z = p.targetZ + Math.sin(t * 2.8 + p.phaseOffset) * 0.03;
        }
      }

      renderer.render(scene, camera);
      rafId = requestAnimationFrame(animate);
    };

    rafId = requestAnimationFrame(animate);

    return () => {
      cancelAnimationFrame(rafId);
      partMeshes.forEach((p) => p.mesh.geometry.dispose());
      material.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, [size]);

  return (
    <div
      ref={containerRef}
      style={{ width: size, height: size }}
      className={`select-none ${className}`}
      aria-label="Drift 3D Logo"
    />
  );
}
