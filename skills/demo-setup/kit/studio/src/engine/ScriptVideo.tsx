import React, {useMemo} from 'react';
import {Audio} from '@remotion/media';
import {TransitionSeries, linearTiming} from '@remotion/transitions';
import {AbsoluteFill, Sequence, staticFile, useVideoConfig, type CalculateMetadataFunction} from 'remotion';
import type {TransitionPresentation} from '@remotion/transitions';
import {SceneCaptions} from '../components/Captions';
import {timeScript, VO_LEAD_S, type Script, type TimedScene} from './timing';
import {sketchWipe} from './SketchWipe';
import {fade} from '@remotion/transitions/fade';
import {slide} from '@remotion/transitions/slide';
import {STYLE} from '../style';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const presentation = (): TransitionPresentation<any> => (STYLE.transition === 'fade' ? fade() : STYLE.transition === 'slide' ? slide({direction: 'from-right'}) : sketchWipe());

// Generic video built from a narration script: one TransitionSeries.Sequence per script scene, rendered by the
// video's own `renderScene` (its visual spec), with VO audio, burned-in captions and a music bed that ducks
// under the voice.

export const TRANSITION_FRAMES = 12;

// Music levels (linear gain) for tracks pre-normalised to about -20 LUFS (public/music/norm/).
const MUSIC_UNDER_VOICE = 0.16; // ~ -16 dB: sits well below speech
const MUSIC_IN_GAPS = 0.3; // ~ -10 dB: lifts in pauses and on visual-only beats
const DUCK_RAMP_FRAMES = 9; // smooth the dips so they don't pump
const FADE_IN_S = 1.0;
const FADE_OUT_S = 1.8;

export type ScriptVideoProps = {
  scenes: TimedScene[];
  hasVoiceover: boolean;
  music: string | null;
  musicStart?: number; // seconds into the track
};

export type VideoSpec = {
  videoId: string; // matches scripts/<videoId>.json and public/vo/<videoId>/
  script: Script;
  minSeconds?: Record<string, number>; // minimum scene lengths (e.g. to let footage play out)
  music?: {src: string; startFrom?: number}; // path under public/ (e.g. music/norm/<track>.mp3); none = no music
  renderScene: (scene: TimedScene) => React.ReactNode;
};

/** Per-frame music gain: ducked while any phrase is spoken, smoothed, with fade in/out. */
const useMusicGains = (scenes: TimedScene[], fps: number, total: number) =>
  useMemo(() => {
    const speaking = new Uint8Array(total);
    let start = 0;
    scenes.forEach((s, i) => {
      if (i > 0) start -= TRANSITION_FRAMES; // scenes overlap during each transition
      for (const p of s.phrases) {
        const a = Math.max(0, Math.floor(start + (VO_LEAD_S + p.start) * fps));
        const b = Math.min(total, Math.ceil(start + (VO_LEAD_S + p.end) * fps));
        for (let f = a; f < b; f++) speaking[f] = 1;
      }
      start += s.durationInFrames;
    });
    const raw = Array.from(speaking, (v) => (v ? MUSIC_UNDER_VOICE : MUSIC_IN_GAPS));
    const window = (f: number, fn: (k: number) => void) => {
      for (let k = Math.max(0, f - DUCK_RAMP_FRAMES); k <= Math.min(total - 1, f + DUCK_RAMP_FRAMES); k++) fn(k);
    };
    // Pass 1: lowest level within the window, so the music is fully down before a phrase starts.
    const held = raw.map((_, f) => {
      let m = Infinity;
      window(f, (k) => (m = Math.min(m, raw[k])));
      return m;
    });
    // Pass 2: moving average of that, for gentle ramps; then the fade in/out.
    const gains = new Float32Array(total);
    for (let f = 0; f < total; f++) {
      let sum = 0;
      let n = 0;
      window(f, (k) => {
        sum += held[k];
        n++;
      });
      const fade = Math.min(1, f / (FADE_IN_S * fps), (total - 1 - f) / (FADE_OUT_S * fps));
      gains[f] = (sum / n) * Math.max(0, fade);
    }
    return gains;
  }, [scenes, fps, total]);

/** Shown when renderScene has no case for a scene id - loud on purpose so stills catch it. */
const MissingVisual: React.FC<{id: string}> = ({id}) => (
  <AbsoluteFill style={{backgroundColor: '#fff4f4', alignItems: 'center', justifyContent: 'center', border: '12px dashed #e03131'}}>
    <div style={{fontFamily: 'sans-serif', fontSize: 54, color: '#c92a2a', textAlign: 'center', padding: 40}}>
      No visual for scene “{id}”<br />
      <span style={{fontSize: 34}}>add a case for it in the video spec’s renderScene</span>
    </div>
  </AbsoluteFill>
);

// null, undefined and false (e.g. `cond && <Scene/>`) all mean "nothing to show" -> the loud placeholder.
const visualOrPlaceholder = (v: React.ReactNode, id: string) => (v === null || v === undefined || v === false ? <MissingVisual id={id} /> : v);

export const makeVideo = (spec: VideoSpec) => {
  const Component: React.FC<ScriptVideoProps> = ({scenes, music, musicStart = 0}) => {
    const {fps, durationInFrames} = useVideoConfig();
    const gains = useMusicGains(scenes, fps, durationInFrames);
    return (
      <AbsoluteFill style={{backgroundColor: STYLE.bg}}>
        <TransitionSeries>
          {scenes.flatMap((scene, i) => {
            const seq = (
              <TransitionSeries.Sequence key={scene.id} name={scene.id} durationInFrames={scene.durationInFrames}>
                {visualOrPlaceholder(spec.renderScene(scene), scene.id)}
                <SceneCaptions scene={scene} />
                {scene.audio ? (
                  <Sequence from={Math.round(VO_LEAD_S * fps)} layout="none" name={`VO ${scene.id}`}>
                    <Audio src={staticFile(scene.audio)} />
                  </Sequence>
                ) : null}
              </TransitionSeries.Sequence>
            );
            return i === 0
              ? [seq]
              : [
                  <TransitionSeries.Transition key={`t-${scene.id}`} presentation={presentation()}
                    timing={linearTiming({durationInFrames: TRANSITION_FRAMES})} />,
                  seq,
                ];
          })}
        </TransitionSeries>
        {music ? (
          <Audio src={staticFile(music)} loop name="Music bed" trimBefore={Math.round(musicStart * fps)}
            volume={(f) => gains[Math.min(Math.max(f, 0), gains.length - 1)] ?? 0} />
        ) : null}
      </AbsoluteFill>
    );
  };

  const exists = async (path: string) => {
    try {
      return (await fetch(staticFile(path), {method: 'HEAD'})).ok;
    } catch {
      return false;
    }
  };

  const calculateMetadata: CalculateMetadataFunction<ScriptVideoProps> = async ({props}) => {
    const fps = 30;
    const {scenes, hasVoiceover} = await timeScript(spec.videoId, spec.script, fps, spec.minSeconds);
    let music: string | null = null;
    let musicStart = 0;
    if (spec.music && (await exists(spec.music.src))) {
      music = spec.music.src;
      musicStart = spec.music.startFrom ?? 0;
    } else if (spec.music) {
      console.warn(`[${spec.videoId}] music file not found: public/${spec.music.src} - rendering without music`);
    }
    const total = scenes.reduce((a, s) => a + s.durationInFrames, 0) - TRANSITION_FRAMES * (scenes.length - 1);
    return {durationInFrames: total, fps, props: {...props, scenes, hasVoiceover, music, musicStart}};
  };

  return {Component, calculateMetadata};
};
