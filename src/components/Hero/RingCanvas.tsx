import { useRef } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { Html } from '@react-three/drei';
import type { Group } from 'three';
import { RING_PANELS } from '@/data/hero';
import { cn } from '@/lib/utils';
import { PanelIcon } from './RingFallback';

interface RingCanvasProps {
  paused: boolean;
}

function SpinningRingGroup({ paused }: { paused: boolean }): JSX.Element {
  const groupRef = useRef<Group>(null);

  useFrame((_, delta) => {
    if (!paused && groupRef.current) {
      groupRef.current.rotation.y += delta * 0.28;
    }
  });

  return (
    <group ref={groupRef} rotation={[-0.14, 0, 0]}>
      {RING_PANELS.map((panel, index) => {
        const angle = (index / RING_PANELS.length) * Math.PI * 2;
        const radius = 2.25;
        const x = Math.sin(angle) * radius;
        const z = Math.cos(angle) * radius;
        const isDark = index % 2 === 0;

        return (
          <group key={panel.id} position={[x, 0, z]} rotation={[0, angle, 0]}>
            <Html transform distanceFactor={3.9} className="pointer-events-none select-none">
              <div
                className={cn(
                  'ring-panel h-[138px] w-[122px] rounded-2xl border border-navy/15 p-3 text-left text-[11px] leading-snug shadow-[0_16px_34px_rgba(11,20,38,0.16)]',
                  isDark
                    ? 'bg-gradient-to-br from-navy to-navy-mid text-frost'
                    : 'bg-surface/95 text-navy',
                )}
              >
                <div className="grid h-6 w-6 place-items-center rounded-lg bg-coral text-navy">
                  <PanelIcon iconName={panel.iconName} />
                </div>
                <strong className="mt-2 block font-display text-[15px] font-semibold">
                  {panel.title}
                </strong>
                <span className={isDark ? 'text-powder-soft' : 'text-navy-muted'}>
                  {panel.subtitle}
                </span>
              </div>
            </Html>
          </group>
        );
      })}
    </group>
  );
}

export default function RingCanvas({ paused }: RingCanvasProps): JSX.Element {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute -top-24 left-1/2 z-0 h-[230px] w-full max-w-[720px] -translate-x-1/2"
    >
      <Canvas camera={{ position: [0, 0.25, 5.4], fov: 36 }} dpr={[1, 2]} gl={{ alpha: true }}>
        <ambientLight intensity={0.9} />
        <SpinningRingGroup paused={paused} />
      </Canvas>
    </div>
  );
}
