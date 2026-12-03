import React, {useEffect, useMemo, useState} from 'react';
import {staticFile, useDelayRender} from 'remotion';
import rough from 'roughjs';
import {getStroke} from 'perfect-freehand';
import {STYLE} from '../style';

// Renders an item from an Excalidraw library (.excalidrawlib) as SVG, using Rough.js with each element's own seed
// and roughness (as Excalidraw does), so drawings look identical to the editor. `progress` (0..1) draws the
// strokes on one element after another, frame-deterministically.

type El = {
  type: string;
  x: number;
  y: number;
  width: number;
  height: number;
  angle?: number;
  strokeColor?: string;
  backgroundColor?: string;
  fillStyle?: string;
  strokeWidth?: number;
  strokeStyle?: string;
  roughness?: number;
  opacity?: number;
  seed?: number;
  points?: [number, number][];
  pressures?: number[];
  simulatePressure?: boolean;
  roundness?: unknown;
  text?: string;
  fontSize?: number;
  textAlign?: string;
  isDeleted?: boolean;
};

type Lib = {libraryItems: {name: string; elements: El[]}[]};

const cache = new Map<string, Promise<Lib>>();
const loadLib = (name: string) => {
  if (!cache.has(name)) {
    cache.set(name, fetch(staticFile(`doodles/${name}.excalidrawlib`)).then((r) => r.json()));
  }
  return cache.get(name)!;
};

const gen = rough.generator();

type Shape = {d: string; stroke?: string; fill?: string; strokeWidth: number; dash?: string; filled?: boolean};

const roughOpts = (e: El) => {
  const sw = e.strokeWidth ?? 2;
  const bg = e.backgroundColor && e.backgroundColor !== 'transparent' ? e.backgroundColor : undefined;
  return {
    seed: e.seed ?? 1,
    roughness: STYLE.roughness ?? e.roughness ?? 1, // clean presets redraw doodles as line art
    stroke: e.strokeColor ?? '#1e1e1e',
    strokeWidth: sw,
    fill: bg,
    fillStyle: e.fillStyle ?? 'hachure',
    fillWeight: sw / 2,
    hachureGap: sw * 4,
    bowing: 1,
    disableMultiStroke: e.strokeStyle !== 'solid' && e.strokeStyle !== undefined,
    preserveVertices: (e.roughness ?? 1) < 2,
  };
};

const toShapes = (drawable: ReturnType<typeof gen.rectangle>, e: El): Shape[] =>
  gen.toPaths(drawable).map((p) => ({
    d: p.d,
    stroke: p.stroke && p.stroke !== 'none' ? p.stroke : undefined,
    fill: p.fill && p.fill !== 'none' ? p.fill : undefined,
    strokeWidth: p.strokeWidth,
    dash: e.strokeStyle === 'dashed' ? '12 8' : e.strokeStyle === 'dotted' ? '3 6' : undefined,
  }));

const freedrawPath = (e: El): string => {
  const pts = (e.points ?? []).map(([x, y], i) => [x, y, e.pressures?.[i] ?? 0.5]);
  const outline = getStroke(pts, {
    size: (e.strokeWidth ?? 2) * 4.25,
    thinning: 0.6,
    smoothing: 0.5,
    streamline: 0.5,
    simulatePressure: e.simulatePressure ?? true,
    last: true,
  });
  if (!outline.length) return '';
  const [first, ...rest] = outline;
  return `M${first[0]},${first[1]} ` + rest.map(([x, y]) => `L${x},${y}`).join(' ') + ' Z';
};

const elementShapes = (e: El): Shape[] => {
  const o = roughOpts(e);
  const w = e.width;
  const h = e.height;
  switch (e.type) {
    case 'rectangle':
      return toShapes(gen.rectangle(0, 0, w, h, o), e);
    case 'ellipse':
      return toShapes(gen.ellipse(w / 2, h / 2, w, h, {...o, curveFitting: 1}), e);
    case 'diamond':
      return toShapes(gen.polygon([[w / 2, 0], [w, h / 2], [w / 2, h], [0, h / 2]], o), e);
    case 'line':
    case 'arrow': {
      const pts = e.points ?? [];
      if (pts.length < 2) return [];
      const closed = pts.length > 2 && pts[0][0] === pts.at(-1)![0] && pts[0][1] === pts.at(-1)![1];
      const d = e.roundness
        ? gen.curve(pts, {...o, fill: closed ? o.fill : undefined})
        : closed && o.fill
          ? gen.polygon(pts, o)
          : gen.linearPath(pts, o);
      return toShapes(d, e);
    }
    case 'freedraw':
      return [{d: freedrawPath(e), fill: e.strokeColor ?? '#1e1e1e', strokeWidth: 0, filled: true}];
    default:
      return [];
  }
};

export const ExcalidrawDrawing: React.FC<{
  lib: string;
  item: string;
  width?: number; // give width OR height; the other follows the drawing's aspect ratio
  height?: number;
  progress?: number;
  color?: string; // optional override for black strokes, e.g. to tint a character
  style?: React.CSSProperties;
}> = ({lib, item, width: widthProp, height: heightProp, progress = 1, color, style}) => {
  const {delayRender, continueRender, cancelRender} = useDelayRender();
  const [handle] = useState(() => delayRender(`Loading doodle ${lib}/${item}`));
  const [elements, setElements] = useState<El[] | null>(null);

  useEffect(() => {
    loadLib(lib)
      .then((l) => {
        const found = l.libraryItems.find((i) => i.name === item);
        if (!found) throw new Error(`Doodle "${item}" not found in ${lib}`);
        setElements(found.elements.filter((e) => !e.isDeleted));
        continueRender(handle);
      })
      .catch((err) => cancelRender(err));
  }, [lib, item, handle, continueRender, cancelRender]);

  const prepared = useMemo(() => {
    if (!elements) return null;
    const minX = Math.min(...elements.map((e) => e.x));
    const minY = Math.min(...elements.map((e) => e.y));
    const maxX = Math.max(...elements.map((e) => e.x + Math.max(e.width, 1)));
    const maxY = Math.max(...elements.map((e) => e.y + Math.max(e.height, 1)));
    return {
      box: {x: minX - 8, y: minY - 8, w: maxX - minX + 16, h: maxY - minY + 16},
      items: elements.map((e) => ({e, shapes: elementShapes(e)})),
    };
  }, [elements]);

  if (!prepared) return null;
  const {box, items} = prepared;
  const width = widthProp ?? ((heightProp ?? 300) * box.w) / box.h;
  const height = heightProp ?? (width * box.h) / box.w;
  const n = items.length;
  const ink = color ?? STYLE.doodleInk;
  const tint = (c?: string) => (ink && c && /^#(1e1e1e|000000?)$/i.test(c) ? ink : c);

  return (
    <svg width={width} height={height} viewBox={`${box.x} ${box.y} ${box.w} ${box.h}`} style={style}>
      {items.map(({e, shapes}, i) => {
        // Each element gets an equal slice of the progress, drawn in library order.
        const local = Math.min(Math.max(progress * n - i, 0), 1);
        if (local <= 0) return null;
        const cx = e.x + e.width / 2;
        const transform = `translate(${e.x} ${e.y})` + (e.angle ? ` rotate(${(e.angle * 180) / Math.PI} ${e.width / 2} ${e.height / 2})` : '');
        if (e.type === 'text') {
          return (
            <text key={i} x={e.textAlign === 'center' ? cx : e.x} y={e.y + (e.fontSize ?? 20)} fontSize={e.fontSize ?? 20}
              fontFamily="Excalifont, Virgil" fill={tint(e.strokeColor)} textAnchor={e.textAlign === 'center' ? 'middle' : 'start'}
              opacity={local}>
              {e.text}
            </text>
          );
        }
        return (
          <g key={i} transform={transform} opacity={(e.opacity ?? 100) / 100}>
            {shapes.map((s, j) =>
              s.filled || (s.fill && !s.stroke) ? (
                <path key={j} d={s.d} fill={tint(s.fill)} opacity={local} />
              ) : (
                <path key={j} d={s.d} fill="none" stroke={tint(s.stroke)} strokeWidth={s.strokeWidth}
                  strokeLinecap="round" strokeLinejoin="round" pathLength={1}
                  strokeDasharray={s.dash ? undefined : 1} strokeDashoffset={s.dash ? undefined : 1 - local}
                  opacity={s.dash ? local : 1} />
              ),
            )}
          </g>
        );
      })}
    </svg>
  );
};
