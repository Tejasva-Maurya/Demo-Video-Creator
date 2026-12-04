import {staticFile} from 'remotion';
import {OUTRO_LINE} from '../theme';

// Scene timing. Uses real voiceover timings (public/vo/<video>/timings.json, written by tools/tts.py) when they
// exist; otherwise estimates from word count so drafts can be previewed before the voiceover is generated.

// `minSeconds` (optional) keeps a scene on screen at least that long - e.g. to let footage play out. It can also be
// given per video in the spec (spec.minSeconds wins). tools/scene_frames.mjs reads it from here.
export type ScriptScene = {id: string; visual: string; onscreen: string[]; phrases: string[]; minSeconds?: number};
export type Script = {title: string; voice: string; scenes: ScriptScene[]};

export type Phrase = {text: string; start: number; end: number}; // seconds, relative to the scene's VO start
export type TimedScene = {
  id: string;
  onscreen: string[];
  phrases: Phrase[];
  voDuration: number; // seconds of narration (incl. phrase gaps)
  audio: string | null; // staticFile path of the scene's VO wav
  durationInFrames: number;
};

export const VO_LEAD_S = 0.35; // narration starts this long after the scene begins
const TAIL_S = 0.55; // breathing room after narration before the next scene
const WPS = 2.55; // estimated words per second when no VO exists
const GAP_S = 0.18;
// Floors so scenes never just flash by: a visual-only beat (no phrases) and the outro (links fade in after ~1.3 s).
export const MIN_SILENT_S = 2.5;
export const MIN_OUTRO_S = 3.5;
export const MIN_ANY_S = 1.6; // longer than two transitions, so every scene is visible on its own

type Timings = {scenes: {id: string; file: string; duration: number; phrases: Phrase[]}[]};

const estimate = (phrases: string[]): {phrases: Phrase[]; duration: number} => {
  let t = 0;
  const out = phrases.map((text) => {
    const dur = Math.max(text.split(/\s+/).length / WPS, 0.9);
    const p = {text, start: t, end: t + dur};
    t += dur + GAP_S;
    return p;
  });
  return {phrases: out, duration: t};
};

export async function timeScript(
  videoId: string,
  script: Script,
  fps: number,
  minSeconds: Record<string, number> = {},
): Promise<{scenes: TimedScene[]; hasVoiceover: boolean}> {
  let timings: Timings | null = null;
  try {
    const res = await fetch(staticFile(`vo/${videoId}/timings.json`));
    if (res.ok) timings = (await res.json()) as Timings;
  } catch {
    timings = null;
  }
  const scenes = script.scenes.map((s) => {
    const real = timings?.scenes.find((t) => t.id === s.id);
    const {phrases, duration} = real ? {phrases: real.phrases, duration: real.duration} : estimate(s.phrases);
    const floor = s.id === 'outro' ? MIN_OUTRO_S : s.phrases.length === 0 ? MIN_SILENT_S : MIN_ANY_S;
    const seconds = Math.max(VO_LEAD_S + duration + TAIL_S, minSeconds[s.id] ?? s.minSeconds ?? 0, floor);
    return {
      id: s.id,
      // "{creator}" in a script becomes "Built by <name>" from demo.config.json (or disappears when no name is set).
      onscreen: s.onscreen.map((line) => line.replace('{creator}', OUTRO_LINE)).filter((line) => line.trim() !== ''),
      phrases,
      voDuration: duration,
      audio: real ? real.file : null,
      durationInFrames: Math.round(seconds * fps),
    };
  });
  return {scenes, hasVoiceover: Boolean(timings)};
}

/** Frame at which phrase `i` of a scene starts (relative to the scene). */
export const phraseFrame = (scene: TimedScene, i: number, fps: number) =>
  Math.round((VO_LEAD_S + (scene.phrases[i]?.start ?? 0)) * fps);
