import React, {useEffect, useState} from 'react';
import {AbsoluteFill, staticFile, useDelayRender} from 'remotion';
import {ExcalidrawDrawing} from '../doodle/Excalidraw';
import {HAND, INK, PAPER} from '../theme';

// Browse a doodle library: 24 characters per page with their names (use the exact name in specs).
// Render: node tools/render.mjs --still DoodleSheet out/_plan/doodles.png --props='{"lib":"simple-characters","page":0}'
// Bundled libraries: simple-characters (49), stick-figures (9), stick-figures-collaboration (6), stick-people (7).
export const DoodleSheet: React.FC<{lib?: string; page?: number}> = ({lib = 'simple-characters', page = 0}) => {
  const {delayRender, continueRender, cancelRender} = useDelayRender();
  const [handle] = useState(() => delayRender(`Listing ${lib}`));
  const [names, setNames] = useState<string[]>([]);
  useEffect(() => {
    fetch(staticFile(`doodles/${lib}.excalidrawlib`))
      .then((r) => r.json())
      .then((j: {libraryItems: {name: string}[]}) => {
        setNames(j.libraryItems.map((i) => i.name).slice(page * 24, page * 24 + 24));
        continueRender(handle);
      })
      .catch((e) => cancelRender(e));
  }, [lib, page, handle, continueRender, cancelRender]);
  return (
    <AbsoluteFill style={{backgroundColor: PAPER, fontFamily: HAND, color: INK, padding: 30}}>
      <div style={{fontSize: 40, marginBottom: 10}}>{lib} · page {page + 1}</div>
      <div style={{display: 'grid', gridTemplateColumns: 'repeat(8, 1fr)', gap: 14}}>
        {names.map((name) => (
          <div key={name} style={{display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 4}}>
            <div style={{height: 250, display: 'flex', alignItems: 'center'}}>
              <ExcalidrawDrawing lib={lib} item={name} height={230} />
            </div>
            <div style={{fontSize: 22}}>{name}</div>
          </div>
        ))}
      </div>
    </AbsoluteFill>
  );
};
