import { useEffect, useRef } from 'react';
import lottie, { type AnimationItem } from 'lottie-web';
import type { AnimationConfigWithData, AnimationConfigWithPath } from 'lottie-web';

interface LottieAnimationProps {
  animationData?: object;
  path?: string;
  loop?: boolean;
  autoplay?: boolean;
  className?: string;
  width?: number | string;
  height?: number | string;
}

export function LottieAnimation({
  animationData,
  path,
  loop = true,
  autoplay = true,
  className,
  width = '100%',
  height = '100%',
}: LottieAnimationProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const animationRef = useRef<AnimationItem | null>(null);

  useEffect(() => {
    if (!containerRef.current) return;

    const config: AnimationConfigWithData | AnimationConfigWithPath = {
      container: containerRef.current,
      renderer: 'svg',
      loop,
      autoplay,
      ...(animationData ? { animationData } : {}),
      ...(path ? { path } : {}),
    };

    animationRef.current = lottie.loadAnimation(config);

    return () => {
      if (animationRef.current) {
        animationRef.current.destroy();
      }
    };
  }, [animationData, path, loop, autoplay]);

  return (
    <div
      ref={containerRef}
      className={className}
      style={{ width, height }}
    />
  );
}
