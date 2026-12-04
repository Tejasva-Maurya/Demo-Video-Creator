import React from 'react';
import {interpolate, useCurrentFrame, useVideoConfig} from 'remotion';
import {VO_LEAD_S, type TimedScene} from '../engine/timing';
import {SANS} from '../theme';
import {STYLE} from '../style';
import {useLayout} from './Basics';

// Burned-in captions for muted viewing: the current phrase, with words inking in as they are spoken.
// Word timing inside a phrase is spread by character weight (exact phrase boundaries come from the VO).

export const SceneCaptions: React.FC<{scene: TimedScene}> = ({scene}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const {square, u} = useLayout();
  const t = frame / fps - VO_LEAD_S;
  const phrase = scene.phrases.find((p) => t >= p.start - 0.05 && t < p.end + 0.12);
  if (!phrase) return null;

  const words = phrase.text.split(/\s+/);
  const weights = words.map((w) => w.length + 2);
  const total = weights.reduce((a, b) => a + b, 0);
  const span = phrase.end - phrase.start;
  let acc = 0;
  const appear = interpolate(t, [phrase.start - 0.05, phrase.start + 0.1], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});

  return (
    <div
      style={{
        position: 'absolute',
        left: '50%',
        bottom: (square ? 42 : 46) * u,
        translate: '-50% 0',
        width: square ? '90%' : '78%',
        textAlign: 'center',
        textWrap: 'balance',
        opacity: appear,
      }}
    >
      <span
        style={{
          fontFamily: SANS,
          fontSize: (words.length > 9 ? (square ? 40 : 44) : square ? 46 : 50) * u,
          lineHeight: 1.25,
          background: STYLE.caption.bg,
          boxDecorationBreak: 'clone',
          WebkitBoxDecorationBreak: 'clone',
          padding: `${4 * u}px ${16 * u}px`,
          borderRadius: 10 * u,
          boxShadow: `0 ${4 * u}px ${14 * u}px rgba(0,0,0,0.12)`,
        }}
      >
        {words.map((w, i) => {
          const start = phrase.start + (acc / total) * span;
          acc += weights[i];
          const spoken = t >= start;
          return (
            <span key={i} style={{color: spoken ? STYLE.caption.color : STYLE.caption.dim}}>
              {w}
              {i < words.length - 1 ? ' ' : ''}
            </span>
          );
        })}
      </span>
    </div>
  );
};
