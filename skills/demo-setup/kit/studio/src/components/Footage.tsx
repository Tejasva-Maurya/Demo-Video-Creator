import React, {useMemo} from 'react';
import {Video} from '@remotion/media';
import {Easing, Freeze, interpolate, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';
import clipDurations from '../data/clipDurations.json';
import rough from 'roughjs';
import {RoughArrow, RoughBox, RoughEllipse, RoughLayer} from '../doodle/Rough';
import {HAND} from '../theme';
import {STYLE} from '../style';

// A screen recording (1920x1080 source) inside a hand-drawn browser window, with optional slow zoom keyframes and
// timed hand-drawn annotations placed in SOURCE pixel coordinates (so they stick to the UI while zooming).

export type Zoom = {at: number; x: number; y: number; scale: number}; // seconds (scene time); focus point in source px
type Timed = {at: number; until?: number}; // seconds (scene time); annotation hides after `until`
export type Annotation = Timed &
  (
    | {kind: 'circle'; x: number; y: number; w: number; h: number; color?: string; seed?: number}
    | {kind: 'box'; x: number; y: number; w: number; h: number; color?: string; seed?: number}
    | {kind: 'arrow'; from: [number, number]; to: [number, number]; bend?: number; color?: string; seed?: number}
    | {kind: 'label'; x: number; y: number; text: string; color?: string; size?: number; rotate?: number}
  );

const SRC_W = 1920;
const SRC_H = 1080;
const gen = rough.generator();

const FrameOutline: React.FC<{w: number; h: number; bar: number; color: string}> = ({w, h, bar, color}) => {
  const paths = useMemo(
    () =>
      [
        gen.rectangle(2, 2, w - 4, h - 4, {seed: 11, roughness: 1.1, stroke: color, strokeWidth: 3.5, bowing: 0.6}),
        gen.line(2, bar, w - 2, bar, {seed: 12, roughness: 1.1, stroke: color, strokeWidth: 3}),
        gen.circle(bar * 0.55, bar / 2, bar * 0.36, {seed: 13, roughness: 1, stroke: color, strokeWidth: 2.5, fill: '#ff6b6b', fillStyle: 'solid'}),
        gen.circle(bar * 1.05, bar / 2, bar * 0.36, {seed: 14, roughness: 1, stroke: color, strokeWidth: 2.5, fill: '#ffd43b', fillStyle: 'solid'}),
        gen.circle(bar * 1.55, bar / 2, bar * 0.36, {seed: 15, roughness: 1, stroke: color, strokeWidth: 2.5, fill: '#69db7c', fillStyle: 'solid'}),
        gen.rectangle(w * 0.29, bar * 0.22, w * 0.42, bar * 0.56, {seed: 16, roughness: 1, stroke: color, strokeWidth: 2}),
      ].flatMap((d) => gen.toPaths(d)),
    [w, h, bar, color],
  );
  return (
    <svg width={w} height={h} style={{position: 'absolute', left: 0, top: 0, overflow: 'visible', pointerEvents: 'none'}}>
      {paths.map((p, i) => (
        <path key={i} d={p.d} fill={p.fill && p.fill !== 'none' ? p.fill : 'none'} stroke={p.stroke && p.stroke !== 'none' ? p.stroke : 'none'}
          strokeWidth={p.strokeWidth} strokeLinecap="round" />
      ))}
    </svg>
  );
};

/** Title bar for the clean / glow frames: three dots + an address pill. */
const CleanBar: React.FC<{w: number; bar: number; dark: boolean}> = ({w, bar, dark}) => (
  <div style={{position: 'absolute', left: 0, top: 0, width: w, height: bar, display: 'flex', alignItems: 'center', gap: bar * 0.22,
    paddingLeft: bar * 0.4, borderBottom: `1px solid ${dark ? '#1f2937' : '#eef0f3'}`}}>
    {['#ff5f57', '#febc2e', '#28c840'].map((c) => (
      <span key={c} style={{width: bar * 0.32, height: bar * 0.32, borderRadius: 99, background: c, opacity: dark ? 0.85 : 1}} />
    ))}
    <span style={{position: 'absolute', left: w * 0.29, width: w * 0.42, height: bar * 0.56, borderRadius: 99, background: dark ? '#111827' : '#f3f4f6'}} />
  </div>
);

const zoomAt = (zooms: Zoom[], t: number) => {
  if (!zooms.length) return {x: SRC_W / 2, y: SRC_H / 2, scale: 1};
  const all = zooms[0].at > 0 ? [{at: 0, x: SRC_W / 2, y: SRC_H / 2, scale: 1}, ...zooms] : zooms;
  const ease = Easing.bezier(0.45, 0, 0.2, 1);
  const pick = (k: 'x' | 'y' | 'scale') =>
    all.length === 1
      ? all[0][k]
      : interpolate(t, all.map((z) => z.at), all.map((z) => z[k]), {extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: ease});
  return {x: pick('x'), y: pick('y'), scale: pick('scale')};
};

export const Footage: React.FC<{
  clip: string; // path under public/, e.g. footage/<tool>/dashboard.mp4
  trimBefore?: number; // seconds into the clip
  playbackRate?: number;
  width: number; // on-screen width of the browser window (px)
  x: number;
  y: number;
  zooms?: Zoom[];
  annotations?: Annotation[];
  url?: string;
  ink?: string;
  accent?: string; // tool colour, used by the dark-tech glow frame
  /** Window shape (width / height of the visible area). Default 16/9 shows the whole recording; a narrower window (e.g. 4/3
   *  in 1:1 videos) shows a crop around the current zoom focus at a larger size, so UI text stays readable on phones. */
  aspect?: number;
}> = ({clip, trimBefore = 0, playbackRate = 1, width, x, y, zooms = [], annotations = [], url = '', ink = STYLE.ink, accent = '#38bdf8',
  aspect = SRC_W / SRC_H}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const t = frame / fps;
  const bar = Math.round(width * 0.03);
  const innerW = width - 8;
  const win = Math.min(aspect, SRC_W / SRC_H); // never wider than the recording
  const innerH = innerW / win;
  const k = innerW / SRC_W; // source px -> screen px at zoom 1
  const z = zoomAt(zooms, t);
  // A narrower window needs a base zoom so the recording still fills it; scene zooms only add once they exceed it.
  const S = Math.max(z.scale, SRC_W / SRC_H / win);
  // Keep the focus point centred, but never pan past the source edges.
  const vw = SRC_W / S;
  const vh = innerH / k / S;
  const cx = Math.min(Math.max(z.x, vw / 2), SRC_W - vw / 2);
  const cy = Math.min(Math.max(z.y, vh / 2), SRC_H - vh / 2);
  const tx = -(cx - vw / 2) * S * k;
  const ty = -(cy - vh / 2) * S * k;
  const toScreen = (sx: number, sy: number): [number, number] => [sx * S * k + tx, sy * S * k + ty];
  const drawP = (at: number) => interpolate(t, [at, at + 0.55], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
  const height = bar + innerH + 8;
  const known = Object.prototype.hasOwnProperty.call(clipDurations, clip);
  const clipSeconds = known ? (clipDurations as Record<string, number>)[clip] : 0;
  const freezeAt = Math.floor(((clipSeconds - trimBefore) / playbackRate - 0.15) * fps); // last safe frame of the clip

  return (
    <div style={{position: 'absolute', left: x, top: y, width, height}}>
      <div style={{position: 'absolute', inset: 0, ...(STYLE.frame === 'glow'
        ? {background: '#0d1117', borderRadius: 14, border: `1.5px solid ${accent}`, boxShadow: `0 0 0 1px ${accent}33, 0 0 46px ${accent}55`}
        : STYLE.frame === 'clean'
          ? {background: '#ffffff', borderRadius: 14, border: '1px solid #e5e7eb', boxShadow: '0 24px 60px rgba(17,24,39,0.16)'}
          : {background: '#fff', borderRadius: 8, boxShadow: '0 22px 50px rgba(0,0,0,0.18)'})}} />
      <div style={{position: 'absolute', left: 4, top: bar, width: innerW, height: innerH, overflow: 'hidden',
        borderRadius: STYLE.frame === 'rough' ? 0 : '0 0 10px 10px'}}>
        <div style={{position: 'absolute', left: tx, top: ty, width: innerW * S, height: (innerW * S * SRC_H) / SRC_W}}>
          {/* If the scene outlasts the clip, hold its last frame instead of going blank. */}
          {known ? (
            <Freeze frame={Math.max(freezeAt, 0)} active={frame >= freezeAt}>
              <Video src={staticFile(clip)} trimBefore={Math.round(trimBefore * fps)} playbackRate={playbackRate} muted
                style={{width: '100%', height: '100%'}} />
            </Freeze>
          ) : null}
        </div>
        {known ? null : (
          // Loud on purpose (stills catch it): the clip is not in clipDurations.json - missing file, wrong path, or not scanned.
          <div style={{position: 'absolute', inset: 0, background: '#fff4f4', border: `${Math.max(4, innerW / 160)}px dashed #e03131`,
            display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', textAlign: 'center',
            fontFamily: 'sans-serif', color: '#c92a2a', fontSize: innerW / 30, padding: innerW / 24, overflowWrap: 'anywhere'}}>
            <div>Missing clip: public/{clip}</div>
            <div style={{fontSize: innerW / 44, marginTop: innerW / 60}}>record it or fix the path, then run node tools/clip_durations.mjs</div>
          </div>
        )}
        <RoughLayer width={innerW} height={innerH}>
          {annotations.map((a, i) => {
            const p = drawP(a.at);
            if (p <= 0 || a.kind === 'label' || (a.until !== undefined && t > a.until)) return null;
            if (a.kind === 'arrow') {
              return <RoughArrow key={i} from={toScreen(...a.from)} to={toScreen(...a.to)} bend={a.bend ?? 50} color={a.color ?? '#e03131'}
                strokeWidth={4} seed={a.seed ?? i + 20} progress={p} />;
            }
            const [x1, y1] = toScreen(a.x, a.y);
            const [x2, y2] = toScreen(a.x + a.w, a.y + a.h);
            return a.kind === 'circle' ? (
              <RoughEllipse key={i} cx={(x1 + x2) / 2} cy={(y1 + y2) / 2} w={(x2 - x1) * 1.18} h={(y2 - y1) * 1.35}
                color={a.color ?? '#e03131'} strokeWidth={4.5} seed={a.seed ?? i + 30} progress={p} />
            ) : (
              <RoughBox key={i} x={x1 - 8} y={y1 - 8} w={x2 - x1 + 16} h={y2 - y1 + 16} color={a.color ?? '#e03131'} strokeWidth={4.5}
                seed={a.seed ?? i + 40} progress={p} />
            );
          })}
        </RoughLayer>
        {annotations.map((a, i) => {
          if (a.kind !== 'label' || (a.until !== undefined && t > a.until)) return null;
          const [lx, ly] = toScreen(a.x, a.y);
          const p = drawP(a.at);
          return (
            <div key={i} style={{position: 'absolute', left: lx, top: ly, fontFamily: HAND, fontSize: a.size ?? 40, color: a.color ?? '#e03131',
              whiteSpace: 'nowrap', rotate: `${a.rotate ?? -3}deg`, clipPath: `inset(-30% ${100 - p * 100}% -30% -5%)`,
              textShadow: STYLE.frame === 'glow' ? '0 0 6px #000, 0 0 2px #000' : '0 0 6px #fff, 0 0 2px #fff'}}>
              {a.text}
            </div>
          );
        })}
      </div>
      {STYLE.frame === 'rough' ? (
        <FrameOutline w={width} h={height} bar={bar} color={ink} />
      ) : (
        <CleanBar w={width} bar={bar} dark={STYLE.frame === 'glow'} />
      )}
      {url ? (
        // The address bar sits in the middle of the title bar (like a browser), clear of the sticky notes in the corners.
        <div style={{position: 'absolute', left: width * 0.29 + bar * 0.35, top: bar * 0.24, height: bar * 0.56, display: 'flex', alignItems: 'center',
          fontFamily: STYLE.bodyFont, fontSize: bar * 0.4, color: STYLE.frame === 'glow' ? '#8b98a5' : '#555'}}>
          {url}
        </div>
      ) : null}
    </div>
  );
};
