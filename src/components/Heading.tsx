import type { CSSProperties, ReactNode } from 'react';
import { useEffect } from 'react';
import { Globals } from '@react-spring/web';
import TextEngine from 'spring-text-engine';
import { useReducedMotion } from '../hooks/useReducedMotion';

export type HeadingTag = 'h1' | 'h2' | 'h3' | 'h4' | 'h5' | 'h6';

interface HeadingProps {
  as: HeadingTag;
  children: ReactNode;
  center?: boolean;
  className?: string;
  style?: CSSProperties;
}

const TILT_SPRING_CONFIG = { tension: 53, friction: 15 };

export function Heading({
  as,
  children,
  center = true,
  className = '',
  style,
}: HeadingProps) {
  const prefersReducedMotion = useReducedMotion();

  useEffect(() => {
    Globals.assign({ skipAnimation: prefersReducedMotion });
  }, [prefersReducedMotion]);

  return (
    <TextEngine
      tag={as}
      mode="once"
      letterOut={
        prefersReducedMotion
          ? { opacity: 1, rotateY: 0 }
          : { opacity: 0, rotateY: 80 }
      }
      letterIn={{ opacity: 1, rotateY: 0 }}
      letterConfig={TILT_SPRING_CONFIG}
      letterStagger={prefersReducedMotion ? 0 : 38}
      className={className}
      style={{
        justifyContent: center ? 'center' : 'flex-start',
        perspective: '900px',
        ...style,
      }}
    >
      {children}
    </TextEngine>
  );
}
