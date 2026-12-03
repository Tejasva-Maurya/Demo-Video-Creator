import React from 'react';
import {Composition, Folder, Still} from 'remotion';
import {DoodleSheet} from './dev/DoodleSheet';
import {Thumbnail} from './thumbs/Thumbnail';
import {SAMPLE_THUMB, SampleStory} from './videos/sample'; // SAMPLE (node tools/remove_sample.mjs removes the SAMPLE lines)
import './theme';

// Register every video twice (16:9 for YouTube/decks, 1:1 for the LinkedIn feed) and every thumbnail twice.
// Ids: <Video>-16x9 / <Video>-1x1 and Thumb-<Video>-16x9 / Thumb-<Video>-1x1 (tools/render.mjs and tools/thumbs.mjs rely on
// the suffixes; output files are named after the id, e.g. MyToolStory-16x9 -> out/draft-my-tool-story-16x9.mp4).
// Copy a block below for each new video:
//   <Composition id="MyToolStory-16x9" component={MyToolStory.Component} calculateMetadata={MyToolStory.calculateMetadata}
//     width={1920} height={1080} fps={30} durationInFrames={300} defaultProps={EMPTY} />
//   <Composition id="MyToolStory-1x1" ... width={1080} height={1080} ... />
//   <Still id="Thumb-MyToolStory-16x9" component={Thumbnail} width={1920} height={1080} defaultProps={MYTOOL_STORY_THUMB} />
//   <Still id="Thumb-MyToolStory-1x1" component={Thumbnail} width={1080} height={1080} defaultProps={MYTOOL_STORY_THUMB} />
// fps is fixed at 30 throughout the kit; durationInFrames is replaced by calculateMetadata (narration length).
const EMPTY = {scenes: [], hasVoiceover: false, music: null};

export const RemotionRoot: React.FC = () => (
  <>
    {/* SAMPLE:start */}
    <Folder name="Sample">
      <Composition id="SampleStory-16x9" component={SampleStory.Component} calculateMetadata={SampleStory.calculateMetadata}
        width={1920} height={1080} fps={30} durationInFrames={300} defaultProps={EMPTY} />
      <Composition id="SampleStory-1x1" component={SampleStory.Component} calculateMetadata={SampleStory.calculateMetadata}
        width={1080} height={1080} fps={30} durationInFrames={300} defaultProps={EMPTY} />
      <Still id="Thumb-SampleStory-16x9" component={Thumbnail} width={1920} height={1080} defaultProps={SAMPLE_THUMB} />
      <Still id="Thumb-SampleStory-1x1" component={Thumbnail} width={1080} height={1080} defaultProps={SAMPLE_THUMB} />
    </Folder>
    {/* SAMPLE:end */}
    <Folder name="Videos">
      {/* your <Composition> pairs go here */}
      <></>
    </Folder>
    <Folder name="Thumbnails">
      {/* your Thumb-* <Still> pairs go here */}
      <></>
    </Folder>
    <Folder name="Dev">
      <Still id="DoodleSheet" component={DoodleSheet} width={1920} height={1080} />
    </Folder>
  </>
);
