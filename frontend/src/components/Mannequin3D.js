import React, { useRef, useEffect, useState, Suspense } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { OrbitControls, useGLTF, PerspectiveCamera, Environment } from '@react-three/drei';
import * as THREE from 'three';

// Clothing Item Component
function ClothingModel({ modelUrl, position }) {
  const gltf = useGLTF(modelUrl);
  const clonedScene = gltf.scene.clone();
  
  useEffect(() => {
    clonedScene.traverse((child) => {
      if (child.isMesh) {
        child.castShadow = true;
        child.receiveShadow = true;
      }
    });
  }, [clonedScene]);

  return <primitive object={clonedScene} position={position} />;
}

// Mannequin Model Component
function MannequinModel({ modelPath, upperModel, lowerModel, autoRotate }) {
  const gltf = useGLTF(modelPath);
  const groupRef = useRef();
  const mannequinScene = gltf.scene.clone();

  useEffect(() => {
    mannequinScene.traverse((child) => {
      if (child.isMesh) {
        child.castShadow = true;
        child.receiveShadow = true;
      }
    });
  }, [mannequinScene]);

  useFrame(() => {
    if (autoRotate && groupRef.current) {
      groupRef.current.rotation.y += 0.005;
    }
  });

  return (
    <group ref={groupRef}>
      <primitive object={mannequinScene} />
      {upperModel && (
        <Suspense fallback={null}>
          <ClothingModel modelUrl={upperModel} position={[0, 0, 0]} />
        </Suspense>
      )}
      {lowerModel && (
        <Suspense fallback={null}>
          <ClothingModel modelUrl={lowerModel} position={[0, 0, 0]} />
        </Suspense>
      )}
    </group>
  );
}

// Ground Grid
function GroundGrid() {
  return (
    <gridHelper args={[10, 10, 0x9333ea, 0x3b82f6]} position={[0, 0, 0]} />
  );
}

// Main Mannequin3D Component
const Mannequin3D = ({ 
  mannequinPath, 
  upperItemPath, 
  lowerItemPath, 
  autoRotate = false,
  showGrid = true,
  backgroundColor = '#000000'
}) => {
  return (
    <div className="w-full h-full canvas-container" data-testid="mannequin-3d-viewer">
      <Canvas
        shadows
        dpr={[1, 2]}
        style={{ background: backgroundColor }}
        camera={{ position: [0, 1.5, 3], fov: 50 }}
      >
        {/* Lighting - Enhanced for better visibility */}
        <ambientLight intensity={0.6} />
        <directionalLight
          position={[5, 5, 5]}
          intensity={1.2}
          castShadow
          shadow-mapSize={[1024, 1024]}
        />
        <directionalLight position={[-5, 5, -5]} intensity={0.6} />
        <directionalLight position={[0, 5, 0]} intensity={0.4} />
        <pointLight position={[0, 2, 2]} intensity={0.5} />

        {/* Environment */}
        <Environment preset="studio" />

        {/* Ground Grid */}
        {showGrid && <GroundGrid />}

        {/* Mannequin and Clothing */}
        <Suspense fallback={null}>
          <MannequinModel
            modelPath={mannequinPath}
            upperModel={upperItemPath}
            lowerModel={lowerItemPath}
            autoRotate={autoRotate}
          />
        </Suspense>

        {/* Controls - Front-facing by default */}
        <OrbitControls
          enablePan={false}
          enableZoom={true}
          minDistance={1.5}
          maxDistance={6}
          minPolarAngle={Math.PI / 4}
          maxPolarAngle={Math.PI / 1.5}
          target={[0, 1, 0]}
        />
      </Canvas>
    </div>
  );
};

export default Mannequin3D;
