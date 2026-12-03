import React, {useMemo} from 'react';
import rough from 'roughjs';
import {STYLE} from '../style';

// Hand-drawn primitives (Rough.js) with frame-driven draw-on. Coordinates are in the parent SVG/box's pixels.
// For annotations wrapped around TEXT, prefer @remotion/rough-notation; these are for free-standing shapes.

const gen = rough.generator();

type Common = {
  progress?: number; // 0..1 draw-on
  color?: string;
  strokeWidth?: number;
  roughness?: number;
  seed?: number;
  fill?: string;
  fillStyle?: 'hachure' | 'solid' | 'zigzag' | 'cross-hatch' | 'dots';
};

type Drawable = ReturnType<typeof gen.rectangle>;

const Paths: React.FC<{drawables: Drawable[]; progress: number}> = ({drawables, progress}) => {
  const paths = useMemo(() => drawables.flatMap((d) => gen.toPaths(d)), [drawables]);
  const n = paths.length;
  return (
    <>
      {paths.map((p, i) => {
        const local = Math.min(Math.max(progress * n - i, 0), 1);
        const isFill = p.fill && p.fill !== 'none' && (!p.stroke || p.stroke === 'none');
        return isFill ? (
          <path key={i} d={p.d} fill={p.fill} opacity={local} />
        ) : (
          <path key={i} d={p.d} fill="none" stroke={p.stroke} strokeWidth={p.strokeWidth} strokeLinecap="round"
            strokeLinejoin="round" pathLength={1} strokeDasharray={1} strokeDashoffset={1 - local} />
        );
      })}
    </>
  );
};

const opts = (c: Common) => ({
  seed: c.seed ?? 3,
  roughness: STYLE.roughness ?? c.roughness ?? 1.4,
  disableMultiStroke: STYLE.roughness === 0,
  stroke: c.color ?? STYLE.ink,
  strokeWidth: c.strokeWidth ?? 3.5,
  fill: c.fill,
  fillStyle: c.fillStyle ?? 'hachure',
  hachureGap: 10,
  fillWeight: 2,
  bowing: 1.2,
});

/** Full-size SVG layer to place rough shapes on top of anything (pointer-events off). */
export const RoughLayer: React.FC<{width: number; height: number; children: React.ReactNode; style?: React.CSSProperties}> = ({
  width,
  height,
  children,
  style,
}) => (
  <svg width={width} height={height} viewBox={`0 0 ${width} ${height}`} style={{position: 'absolute', left: 0, top: 0, pointerEvents: 'none', overflow: 'visible', ...style}}>
    {children}
  </svg>
);

export const RoughBox: React.FC<Common & {x: number; y: number; w: number; h: number}> = ({x, y, w, h, progress = 1, ...c}) => {
  const d = useMemo(() => [gen.rectangle(x, y, w, h, opts(c))], [x, y, w, h, c.seed, c.color, c.strokeWidth, c.fill, c.roughness]);
  return <Paths drawables={d} progress={progress} />;
};

export const RoughEllipse: React.FC<Common & {cx: number; cy: number; w: number; h: number}> = ({cx, cy, w, h, progress = 1, ...c}) => {
  const d = useMemo(() => [gen.ellipse(cx, cy, w, h, opts(c))], [cx, cy, w, h, c.seed, c.color, c.strokeWidth, c.fill, c.roughness]);
  return <Paths drawables={d} progress={progress} />;
};

export const RoughLine: React.FC<Common & {points: [number, number][]; curve?: boolean}> = ({points, curve, progress = 1, ...c}) => {
  const key = JSON.stringify(points);
  const d = useMemo(() => [curve ? gen.curve(points, opts(c)) : gen.linearPath(points, opts(c))], [key, curve, c.seed, c.color, c.strokeWidth]);
  return <Paths drawables={d} progress={progress} />;
};

/** Curved hand-drawn arrow from -> to. `bend` pushes the midpoint sideways (px). Head draws after the shaft. */
export const RoughArrow: React.FC<Common & {from: [number, number]; to: [number, number]; bend?: number; head?: number}> = ({
  from,
  to,
  bend = 60,
  head = 26,
  progress = 1,
  ...c
}) => {
  const [x1, y1] = from;
  const [x2, y2] = to;
  const mx = (x1 + x2) / 2;
  const my = (y1 + y2) / 2;
  const len = Math.hypot(x2 - x1, y2 - y1) || 1;
  const nx = -(y2 - y1) / len;
  const ny = (x2 - x1) / len;
  const ctrl: [number, number] = [mx + nx * bend, my + ny * bend];
  // Head direction: tangent at the end of the quadratic curve.
  const ang = Math.atan2(y2 - ctrl[1], x2 - ctrl[0]);
  const a1: [number, number] = [x2 - head * Math.cos(ang - 0.45), y2 - head * Math.sin(ang - 0.45)];
  const a2: [number, number] = [x2 - head * Math.cos(ang + 0.45), y2 - head * Math.sin(ang + 0.45)];
  const shaft = useMemo(() => [gen.curve([from, ctrl, to], opts(c))], [x1, y1, x2, y2, bend, c.seed, c.color, c.strokeWidth]);
  const tip = useMemo(() => [gen.linearPath([a1, to, a2], opts({...c, seed: (c.seed ?? 3) + 1}))], [x1, y1, x2, y2, bend, head, c.seed, c.color, c.strokeWidth]);
  return (
    <>
      <Paths drawables={shaft} progress={Math.min(progress / 0.8, 1)} />
      <Paths drawables={tip} progress={Math.max((progress - 0.8) / 0.2, 0)} />
    </>
  );
};
