import React from 'react';
import {AbsoluteFill, Easing, interpolate, useCurrentFrame, useVideoConfig} from 'remotion';
import {HAND, INK, PAPER} from '../theme';
import {STYLE} from '../style';

/** Layout info for 16:9 vs 1:1 compositions. `u` = one design unit (1px at 1920x1080 / 1080x1080 height). */
export const useLayout = () => {
  const {width, height} = useVideoConfig();
  const square = Math.abs(width - height) < 10;
  return {width, height, square, u: height / 1080};
};

/** Off-white paper with faint grain and an optional tint wash. */
export const Paper: React.FC<{tint?: string; children?: React.ReactNode; style?: React.CSSProperties}> = ({tint, children, style}) => (
  <AbsoluteFill style={{backgroundColor: PAPER, ...style}}>
    {tint ? <AbsoluteFill style={{background: `radial-gradient(ellipse at 70% 20%, ${tint} 0%, transparent 60%)`, opacity: STYLE.tintOpacity}} /> : null}
    {STYLE.grain ? (
    <svg width="100%" height="100%" style={{position: 'absolute', opacity: 0.35, mixBlendMode: 'multiply'}}>
      <filter id="grain">
        <feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="2" seed="7" />
        <feColorMatrix values="0 0 0 0 0.45  0 0 0 0 0.42  0 0 0 0 0.36  0 0 0 0.08 0" />
      </filter>
      <rect width="100%" height="100%" filter="url(#grain)" />
    </svg>
    ) : null}
    {children}
  </AbsoluteFill>
);

const ease = Easing.bezier(0.33, 0, 0.2, 1);

/** Handwritten text that "writes on" left→right starting at frame `at` (relative to its sequence). */
export const HandText: React.FC<{
  children: React.ReactNode;
  at?: number;
  durationInFrames?: number;
  size?: number;
  color?: string;
  style?: React.CSSProperties;
}> = ({children, at = 0, durationInFrames = 18, size = 64, color = INK, style}) => {
  const frame = useCurrentFrame();
  const p = interpolate(frame, [at, at + durationInFrames], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: ease});
  return (
    <div style={{fontFamily: HAND, fontSize: size, color, lineHeight: 1.15, ...(STYLE.textReveal === 'write'
      ? {clipPath: `inset(-20% ${100 - p * 100}% -20% -2%)`}
      : {opacity: p, translate: `0 ${(1 - p) * 18}px`}), ...style}}>
      {children}
    </div>
  );
};

/** Pops in (scale + slight rotate settle) at frame `at`. */
export const PopIn: React.FC<{at?: number; children: React.ReactNode; rotate?: number; style?: React.CSSProperties}> = ({
  at = 0,
  children,
  rotate = 0,
  style,
}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  return (
    <div
      style={{
        scale: interpolate(frame, [at, at + 0.45 * fps], [0.6, 1], {
          extrapolateLeft: 'clamp',
          extrapolateRight: 'clamp',
          easing: Easing.spring({damping: 12}),
        }),
        opacity: interpolate(frame, [at, at + 4], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'}),
        rotate: `${rotate}deg`,
        ...style,
      }}
    >
      {children}
    </div>
  );
};

/** Sticky note label (hand font) that pops in. */
export const StickyNote: React.FC<{
  text: string;
  at?: number;
  color?: string;
  rotate?: number;
  size?: number;
  style?: React.CSSProperties;
}> = ({text, at = 0, color = '#ffe873', rotate = -2, size = 44, style}) => (
  <PopIn at={at} rotate={STYLE.note === 'sticky' ? rotate : 0} style={style}>
    <div
      style={
        STYLE.note === 'sticky'
          ? {background: color, padding: `${size * 0.35}px ${size * 0.6}px`, fontFamily: HAND, fontSize: size, color: INK,
             boxShadow: '0 10px 18px rgba(0,0,0,0.16), 0 2px 4px rgba(0,0,0,0.1)', borderRadius: 3, maxWidth: size * 16}
          : {background: STYLE.name === 'dark-tech' ? 'rgba(255,255,255,0.06)' : '#ffffff', padding: `${size * 0.3}px ${size * 0.6}px`,
             fontFamily: HAND, fontSize: size * 0.82, fontWeight: 600, color: INK, borderRadius: 999,
             border: `2px solid ${STYLE.name === 'dark-tech' ? 'rgba(255,255,255,0.18)' : '#e5e7eb'}`,
             boxShadow: STYLE.name === 'dark-tech' ? '0 0 24px rgba(56,189,248,0.18)' : '0 6px 16px rgba(17,24,39,0.10)', maxWidth: size * 18}
      }
    >
      {text}
    </div>
  </PopIn>
);
