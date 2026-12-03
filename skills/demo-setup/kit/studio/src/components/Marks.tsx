import React from 'react';
import {Circle as RoughCircle, Highlight as RoughHighlight, Underline as RoughUnderline} from '@remotion/rough-notation';
import {STYLE} from '../style';

// Text marks that follow the design preset: sketchy rough-notation (hand-drawn) or clean animated lines.
// `progress` 0..1 is frame-driven by the caller.

type Common = {children: React.ReactNode; progress: number; color: string};

export const Underline: React.FC<Common & {strokeWidth?: number; iterations?: number}> = ({children, progress, color, strokeWidth = 6, iterations}) =>
  STYLE.marks === 'rough' ? (
    <RoughUnderline color={color} strokeWidth={strokeWidth} iterations={iterations} progress={progress}>
      {children}
    </RoughUnderline>
  ) : (
    <span style={{position: 'relative', display: 'inline-block'}}>
      {children}
      <span style={{position: 'absolute', left: 0, bottom: '-0.08em', height: Math.max(strokeWidth * 0.7, 3), width: `${progress * 100}%`,
        background: color, borderRadius: 99}} />
    </span>
  );

export const Highlight: React.FC<Common> = ({children, progress, color}) =>
  STYLE.marks === 'rough' ? (
    <RoughHighlight color={color} progress={progress}>{children}</RoughHighlight>
  ) : (
    <span style={{backgroundImage: `linear-gradient(${color}, ${color})`, backgroundRepeat: 'no-repeat',
      backgroundSize: `${progress * 100}% 46%`, backgroundPosition: '0 88%', borderRadius: 4, padding: '0 0.08em'}}>
      {children}
    </span>
  );

export const Circle: React.FC<Common & {strokeWidth?: number}> = ({children, progress, color, strokeWidth = 3}) =>
  STYLE.marks === 'rough' ? (
    <RoughCircle color={color} strokeWidth={strokeWidth} progress={progress}>{children}</RoughCircle>
  ) : (
    <span style={{outline: `${strokeWidth}px solid ${color}`, outlineOffset: 4, borderRadius: 999, opacity: progress > 0 ? 1 : 0,
      boxShadow: progress > 0 ? `0 0 ${12 * progress}px ${color}` : 'none'}}>
      {children}
    </span>
  );
