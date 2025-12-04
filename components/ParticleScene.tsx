import React, { useRef, useMemo, useEffect, useState } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import * as THREE from 'three';
import { MovementType, ParticleConfig } from '../types';
import { HandLandmarker, FilesetResolver } from '@mediapipe/tasks-vision';

// TypeScript declaration to fix "Property does not exist on type 'JSX.IntrinsicElements'"
declare global {
  namespace JSX {
    interface IntrinsicElements {
      points: any;
      bufferGeometry: any;
      bufferAttribute: any;
      pointsMaterial: any;
      ambientLight: any;
      color: any;
    }
  }
}

interface ParticlesProps {
  config: ParticleConfig;
  handPositionRef: React.MutableRefObject<{x: number, y: number} | null>;
}

const Particles: React.FC<ParticlesProps> = ({ config, handPositionRef }) => {
  const pointsRef = useRef<THREE.Points>(null);
  const { viewport, mouse } = useThree();

  // Initialize particle data
  const { positions, originalPositions, colors, randoms } = useMemo(() => {
    const count = config.count;
    const positions = new Float32Array(count * 3);
    const originalPositions = new Float32Array(count * 3);
    const colors = new Float32Array(count * 3);
    const randoms = new Float32Array(count * 3); // For individual variance

    const colorObj = new THREE.Color(config.color);

    for (let i = 0; i < count; i++) {
      // Initialize in a sphere cloud roughly
      const r = (Math.random() - 0.5) * 10;
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos((Math.random() * 2) - 1);

      const x = r * Math.sin(phi) * Math.cos(theta);
      const y = r * Math.sin(phi) * Math.sin(theta);
      const z = r * Math.cos(phi);

      positions[i * 3] = x;
      positions[i * 3 + 1] = y;
      positions[i * 3 + 2] = z;

      originalPositions[i * 3] = x;
      originalPositions[i * 3 + 1] = y;
      originalPositions[i * 3 + 2] = z;

      colors[i * 3] = colorObj.r;
      colors[i * 3 + 1] = colorObj.g;
      colors[i * 3 + 2] = colorObj.b;
      
      randoms[i * 3] = Math.random();
      randoms[i * 3 + 1] = Math.random();
      randoms[i * 3 + 2] = Math.random();
    }

    return { positions, originalPositions, colors, randoms };
  }, [config.count, config.color]);

  // Animation Loop
  useFrame((state) => {
    if (!pointsRef.current) return;
    
    const time = state.clock.getElapsedTime();
    const posAttribute = pointsRef.current.geometry.attributes.position;
    const count = config.count;

    // Determine Interaction Point (Hand takes priority)
    let ix, iy, isHand = false;
    
    if (handPositionRef.current) {
        // Hand coordinates are already normalized to Viewport in parent
        ix = handPositionRef.current.x;
        iy = handPositionRef.current.y;
        isHand = true;
    } else {
        // Mouse fallback
        ix = (mouse.x * viewport.width) / 2;
        iy = (mouse.y * viewport.height) / 2;
    }
    
    for (let i = 0; i < count; i++) {
      const i3 = i * 3;
      let x = posAttribute.getX(i);
      let y = posAttribute.getY(i);
      let z = posAttribute.getZ(i);
      
      const ox = originalPositions[i3];
      const oy = originalPositions[i3 + 1];
      const oz = originalPositions[i3 + 2];
      
      const rnd = randoms[i3];

      // Apply Movement Logic
      switch (config.movementType) {
        case MovementType.FLOAT:
          // Brownian-ish motion based on original position + time sine waves
          x = ox + Math.sin(time * config.speed + rnd * 10) * (0.5 + config.noise);
          y = oy + Math.cos(time * config.speed * 0.8 + rnd * 10) * (0.5 + config.noise);
          z = oz + Math.sin(time * config.speed * 0.5 + rnd * 10) * (0.5 + config.noise);
          break;

        case MovementType.SPIRAL:
          // Rotate around Y axis
          const angle = time * config.speed * 0.5 + (oy * 0.5); 
          const radius = Math.sqrt(ox*ox + oz*oz);
          x = radius * Math.cos(angle + rnd * config.noise);
          z = radius * Math.sin(angle + rnd * config.noise);
          y = oy + Math.sin(time + x) * 0.1; 
          break;

        case MovementType.VORTEX:
          // Suck towards center (0,0,0) and rotate fast
          const dist = Math.sqrt(x*x + y*y + z*z);
          const attraction = 0.01 * config.speed;
          if (dist > 0.1) {
             x -= x * attraction;
             y -= y * attraction;
             z -= z * attraction;
          } else {
             // Reset if too close
             x = ox * 5; y = oy * 5; z = oz * 5;
          }
          // Rotation
          const rotSpeed = 2.0 * config.speed;
          const tx = x * Math.cos(rotSpeed * 0.01) - z * Math.sin(rotSpeed * 0.01);
          const tz = x * Math.sin(rotSpeed * 0.01) + z * Math.cos(rotSpeed * 0.01);
          x = tx; z = tz;
          break;

        case MovementType.PULSE:
          // Expand and contract from center
          const pulse = 1 + Math.sin(time * config.speed * 2) * 0.5;
          x = ox * pulse + (rnd - 0.5) * config.noise;
          y = oy * pulse + (rnd - 0.5) * config.noise;
          z = oz * pulse + (rnd - 0.5) * config.noise;
          break;

        case MovementType.RAIN:
          // Fall down Y axis
          y -= config.speed * 0.1 * (1 + rnd);
          if (y < -5) {
            y = 5;
            x = (Math.random() - 0.5) * 10;
            z = (Math.random() - 0.5) * 10;
          }
          break;
          
        case MovementType.EXPLOSION:
           // Constantly move outwards
           const expSpeed = config.speed * 0.05;
           x += (x / (Math.abs(x) + 0.1)) * expSpeed;
           y += (y / (Math.abs(y) + 0.1)) * expSpeed;
           z += (z / (Math.abs(z) + 0.1)) * expSpeed;
           
           if (Math.abs(x) > 10 || Math.abs(y) > 10 || Math.abs(z) > 10) {
             x = ox * 0.1; y = oy * 0.1; z = oz * 0.1;
           }
           break;
      }

      // Interaction (Hand or Mouse)
      const dx = x - ix;
      const dy = y - iy;
      const dDist = Math.sqrt(dx*dx + dy*dy);
      
      // Hand has a larger, stronger interaction radius
      const interactionRadius = isHand ? 3.5 : 2.0;
      const forceMultiplier = isHand ? 0.2 : 0.1;

      if (dDist < interactionRadius) {
        const force = (interactionRadius - dDist) * forceMultiplier;
        x += dx * force;
        y += dy * force;
        
        // Add some Z turbulence on touch
        z += Math.sin(dDist * 10) * force * 0.5;
      }

      posAttribute.setXYZ(i, x, y, z);
    }
    
    posAttribute.needsUpdate = true;
  });

  return (
    <points ref={pointsRef}>
      <bufferGeometry>
        <bufferAttribute
          attach="attributes-position"
          count={positions.length / 3}
          array={positions}
          itemSize={3}
        />
        <bufferAttribute
          attach="attributes-color"
          count={colors.length / 3}
          array={colors}
          itemSize={3}
        />
      </bufferGeometry>
      <pointsMaterial
        size={config.size}
        vertexColors
        sizeAttenuation={true}
        transparent
        opacity={0.8}
        blending={THREE.AdditiveBlending}
        depthWrite={false}
      />
    </points>
  );
};

interface ParticleSceneProps {
  config: ParticleConfig;
}

const ParticleScene: React.FC<ParticleSceneProps> = ({ config }) => {
    const videoRef = useRef<HTMLVideoElement>(null);
    const handLandmarkerRef = useRef<HandLandmarker | null>(null);
    const handPositionRef = useRef<{x: number, y: number} | null>(null);
    const [viewportSize, setViewportSize] = useState({ w: 1, h: 1 });
    
    useEffect(() => {
        let running = true;
        
        async function setupMediaPipe() {
            try {
                const vision = await FilesetResolver.forVisionTasks(
                    "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.12/wasm"
                );
                
                if (!running) return;

                const handLandmarker = await HandLandmarker.createFromOptions(vision, {
                    baseOptions: {
                        modelAssetPath: `https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task`,
                        delegate: "GPU"
                    },
                    runningMode: "VIDEO",
                    numHands: 1
                });
                
                handLandmarkerRef.current = handLandmarker;

                // Start Camera
                if (navigator.mediaDevices && navigator.mediaDevices.getUserMedia) {
                    const stream = await navigator.mediaDevices.getUserMedia({ 
                        video: { width: 320, height: 240 } 
                    });
                    if (videoRef.current && running) {
                        videoRef.current.srcObject = stream;
                        videoRef.current.play();
                    }
                }
            } catch (err) {
                console.error("Failed to initialize MediaPipe or Camera:", err);
            }
        }

        setupMediaPipe();

        return () => {
            running = false;
            // Cleanup stream
            if (videoRef.current && videoRef.current.srcObject) {
                const stream = videoRef.current.srcObject as MediaStream;
                stream.getTracks().forEach(track => track.stop());
            }
        };
    }, []);

    // Process Video Frame
    const processVideo = () => {
        if (
            handLandmarkerRef.current && 
            videoRef.current && 
            videoRef.current.readyState >= 2
        ) {
            const detections = handLandmarkerRef.current.detectForVideo(videoRef.current, performance.now());
            if (detections.landmarks && detections.landmarks.length > 0) {
                const hand = detections.landmarks[0][9]; // Use index finger knuckle (9) or middle of palm roughly
                
                // Convert MediaPipe coords (0-1) to Three.js Viewport
                // MediaPipe: x(0-1 left->right), y(0-1 top->bottom)
                // We assume video is mirrored for user comfort in UI, so we calculate for mirror logic
                // x = 1 means right side of video feed.
                // Three.js 0,0 is center.
                
                // Mirror logic: (1 - x) to flip x.
                const nx = (1 - hand.x) * 2 - 1; // -1 to 1
                const ny = -(hand.y * 2 - 1);    // -1 to 1 (inverted Y)

                // Scale by current viewport size (tracked via logic below or passed down)
                // Note: We can't easily access 'viewport' from R3F outside Canvas without context bridge, 
                // but we can normalize here and denormalize inside the Particles component which has 'useThree'.
                
                // Store normalized coords
                // We'll calculate absolute in the child component using useThree
                // Actually, let's just store the rough normalized value here and let the child scale it.
                // Wait, the child calculates scale based on `viewport.width/2`. 
                // So we just need to pass the normalized -1 to 1 value times the scale in the child.
                // Actually, let's pass scaled values from here if we knew viewport, but we don't.
                // Better: Update the ref with Normalized values here, use them in child.
                
                // BUT, the Particles component reads this Ref. 
                // Let's store Normalized (-1 to 1) values here.
                
                // Correction: The child expects World Units.
                // We will store NORMALIZED values here, and the child will multiply by viewport dimensions.
                handPositionRef.current = { x: nx, y: ny };
            } else {
                handPositionRef.current = null;
            }
        }
        requestAnimationFrame(processVideo);
    };

    useEffect(() => {
        const handle = requestAnimationFrame(processVideo);
        return () => cancelAnimationFrame(handle);
    }, []);

    return (
        <div className="w-full h-full absolute inset-0 z-0 transition-colors duration-1000" style={{ backgroundColor: config.backgroundColor }}>
        {/* Hidden Video for processing */}
        <video 
            ref={videoRef} 
            className="video-feed" 
            autoPlay 
            playsInline 
            muted 
        />
        
        <Canvas
            camera={{ position: [0, 0, 12], fov: 60 }}
            dpr={[1, 2]}
            gl={{ antialias: true, alpha: false }}
        >
            <color attach="background" args={[config.backgroundColor]} />
            <ambientLight intensity={0.5} />
            
            {/* Wrapper to extract viewport for hand scaling */}
            <SceneWrapper config={config} handPositionRef={handPositionRef} />
            
            <OrbitControls enableZoom={true} enablePan={false} autoRotate={config.movementType === MovementType.SPIRAL} autoRotateSpeed={0.5} />
        </Canvas>
        </div>
    );
};

// Wrapper to access useThree context for Viewport info
const SceneWrapper: React.FC<{config: ParticleConfig, handPositionRef: React.MutableRefObject<any>}> = ({ config, handPositionRef }) => {
    const { viewport } = useThree();
    
    // We create a new ref that contains the SCALED world coordinates to pass to Particles
    const scaledHandRef = useRef<{x: number, y: number} | null>(null);

    useFrame(() => {
        if (handPositionRef.current) {
            scaledHandRef.current = {
                x: handPositionRef.current.x * (viewport.width / 2),
                y: handPositionRef.current.y * (viewport.height / 2)
            };
        } else {
            scaledHandRef.current = null;
        }
    });

    return <Particles config={config} handPositionRef={scaledHandRef} />;
}

export default ParticleScene;