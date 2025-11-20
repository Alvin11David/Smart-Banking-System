import { useRef, useEffect } from "react";
import { useFrame } from "@react-three/fiber";
import { useGLTF } from "@react-three/drei";
import * as THREE from "three";

export function DroneModel({ 
  position = [20, 20, 20],
  scale = 20
}: {
  position?: [number, number, number];
  scale?: number;
}) {
  const groupRef = useRef<THREE.Group>(null);
  const { scene, animations } = useGLTF("/models/flying_drone_animation.glb");
  const mixerRef = useRef<THREE.AnimationMixer | null>(null);
  const directionRef = useRef(1); // 1 for right, -1 for left
  const targetPositionRef = useRef(new THREE.Vector3(...position));

  useEffect(() => {
    if (scene && animations.length > 0) {
      scene.scale.set(scale, scale, scale);
      mixerRef.current = new THREE.AnimationMixer(scene);
      
      // Play all animations (usually propeller rotation)
      animations.forEach(clip => {
        const action = mixerRef.current!.clipAction(clip);
        action.play();
      });
    }
  }, [scene, animations, scale]);

  useFrame((state, delta) => {
    if (mixerRef.current) {
      mixerRef.current.update(delta);
    }

    if (groupRef.current) {
      // Circular motion parameters
      const time = state.clock.getElapsedTime();
      const radius = 20; // Adjust for wider/narrower circle
      const speed = 0.9; // Adjust for faster/slower movement
      
      // Calculate new position
      const x = Math.sin(time * speed) * radius;
      const y = Math.cos(time * speed) * 3; // Reduced vertical movement
      const z = 0;

      // Update position
      groupRef.current.position.set(x, y, z);

      // Rotate drone based on direction
      const targetRotation = new THREE.Euler(
        0,
        Math.atan2(
          groupRef.current.position.x - targetPositionRef.current.x,
          groupRef.current.position.z - targetPositionRef.current.z
        ) + Math.PI,
        1
      );

      // Smooth rotation
      groupRef.current.rotation.y = THREE.MathUtils.lerp(
        groupRef.current.rotation.y,
        targetRotation.y,
        0.2
      );

      // Tilt the drone in the direction of movement
      const tiltAmount = 0.2; // Adjust for more/less tilt
      groupRef.current.rotation.z = -x * 0.1 * tiltAmount;
    }
  });

  return (
    <group ref={groupRef} position={position}>
      <primitive object={scene} />
    </group>
  );
}