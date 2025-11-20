import { Canvas, useThree } from "@react-three/fiber";
import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import gsap from "gsap";
import { motion } from "framer-motion";
import { useGLTF, OrbitControls } from "@react-three/drei";
import * as THREE from "three";

function Bee({ beeRef }: { beeRef: React.RefObject<THREE.Group> }) {
  const { scene, animations } = useGLTF("/models/demon_bee_full_texture.glb");
  const { camera } = useThree();

  useEffect(() => {
    if (scene) {
      scene.scale.set(5, 5, 5);
      const box = new THREE.Box3().setFromObject(scene);
      const center = box.getCenter(new THREE.Vector3());
      scene.position.sub(center);
      scene.rotation.y = Math.PI * 0.28;

      if (animations && animations.length > 0) {
        const mixer = new THREE.AnimationMixer(scene);
        const action = mixer.clipAction(animations[0]);
        action.play();
        const animate = () => {
          mixer.update(0.016);
          requestAnimationFrame(animate);
        };
        animate();
      }
    }
  }, [scene, animations]);

  return (
    <group ref={beeRef}>
      <primitive object={scene} />
    </group>
  );
}

const LandingPage = () => {
  const navigate = useNavigate();
  const containerRef = useRef<HTMLDivElement>(null);
  const beeRef = useRef<THREE.Group | null>(null);
  const progressRef = useRef<HTMLDivElement>(null);
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    if (!containerRef.current) return;

    let progressLocal = 0;
    const durationMs = 2000; // total duration
    const intervalMs = 20;
    const step = (intervalMs / durationMs) * 100;

    const progressInterval = window.setInterval(() => {
      progressLocal += step;
      if (progressLocal >= 100) {
        progressLocal = 100;
        clearInterval(progressInterval);
        gsap.to(containerRef.current!, {
          opacity: 0,
          duration: 0.5,
          onComplete: () => navigate("/signin"),
        });
      }
      setProgress(Math.round(progressLocal));
      if (progressRef.current)
        progressRef.current.style.width = `${progressLocal}%`;
    }, intervalMs);

    // Start bee rotation as soon as the bee ref is available.
    let beeTween: gsap.core.Tween | null = null;
    const tryStartBee = () => {
      if (beeRef.current && !beeTween) {
        gsap.set(beeRef.current.position, { x: 0, y: 0, z: 0 });
        beeTween = gsap.to(beeRef.current.rotation, {
          y: Math.PI * 2,
          duration: 2,
          repeat: -1,
          ease: "none",
        });
      }
    };

    // Poll briefly for the bee ref (GLTF mounts asynchronously)
    const checkBeeInterval = window.setInterval(() => {
      tryStartBee();
      if (beeRef.current) clearInterval(checkBeeInterval);
    }, 100);

    // try once immediately as well
    tryStartBee();

    return () => {
      clearInterval(progressInterval);
      clearInterval(checkBeeInterval);
      if (beeTween) beeTween.kill();
    };
  }, [navigate]);

  const loadingText =
    progress < 33
      ? "Initializing System..."
      : progress < 66
      ? "Loading Resources..."
      : "Preparing Dashboard...";

  return (
    <div
      ref={containerRef}
      className="h-screen w-screen relative overflow-hidden bg-gradient-to-b from-green-900 via-green-800 to-black"
    >
      <div className="relative w-screen h-screen flex flex-col items-center justify-center">
        <div className="w-full max-w-md relative z-20">
          <motion.h1
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            className="text-5xl font-extrabold text-center text-white mb-8"
          >
            Smart Banking System
          </motion.h1>

          <div className="h-64 w-full relative mb-8">
            <Canvas camera={{ position: [0, 0, 15], fov: 60 }}>
              <ambientLight intensity={0.7} />
              <pointLight position={[10, 10, 10]} intensity={1.5} />
              <Bee beeRef={beeRef} />
              <OrbitControls
                enableZoom={false}
                enablePan={false}
                maxPolarAngle={Math.PI / 1.5}
                minPolarAngle={Math.PI / 3}
              />
            </Canvas>
          </div>

          <div className="w-full bg-black/30 h-2 rounded-full overflow-hidden">
            <motion.div
              ref={progressRef}
              className="h-full w-0 bg-gradient-to-r from-green-400 to-green-600 rounded-full"
            />
          </div>

          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="text-green-400 text-center mt-4 text-lg font-medium"
          >
            {loadingText}
          </motion.div>

          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="text-green-400 text-center mt-2 text-sm"
          >
            {Math.round(progress)}%
          </motion.div>
        </div>
      </div>
    </div>
  );
};

export default LandingPage;
