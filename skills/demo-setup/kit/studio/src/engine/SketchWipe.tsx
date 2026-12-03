import React from 'react';
import type {TransitionPresentation, TransitionPresentationComponentProps} from '@remotion/transitions';

// Torn-paper wipe: the incoming scene is revealed left→right behind a jagged, hand-cut edge.

const JAGS = [0, 2.2, -1.4, 3.1, -2.6, 1.2, -0.8, 2.7, -2.1, 1.6, -1.1, 2.4, -2.8, 0.9, -0.4, 1.9, -1.7, 0.5];

const SketchWipeComponent: React.FC<TransitionPresentationComponentProps<Record<string, never>>> = ({
  children,
  presentationDirection,
  presentationProgress,
}) => {
  if (presentationDirection === 'exiting') return <>{children}</>;
  const edge = -8 + presentationProgress * 116; // % across, overshooting both sides
  const n = JAGS.length - 1;
  const pts = JAGS.map((j, i) => `${edge + j - (i / n) * 6}% ${(i / n) * 100}%`);
  const clip = `polygon(0% 0%, ${pts.join(', ')}, 0% 100%)`;
  return <div style={{position: 'absolute', inset: 0, clipPath: clip}}>{children}</div>;
};

export const sketchWipe = (): TransitionPresentation<Record<string, never>> => ({component: SketchWipeComponent, props: {}});
