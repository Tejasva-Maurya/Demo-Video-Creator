import React from 'react';
import {Composition, Folder, Still} from 'remotion';
import {DoodleSheet} from './dev/DoodleSheet';
import {Thumbnail} from './thumbs/Thumbnail';
import {SAMPLE_THUMB, SampleStory} from './videos/sample';
import './theme';

// Register every video twice (16:9 for YouTube/decks, 1:1 for the LinkedIn feed) and every thumbnail twice.
// Ids: <Video>-16x9 / <Video>-1x1 and Thumb-<Video>-16x9 / Thumb-<Video>-1x1 (tools/render.mjs relies on the suffixes).
const EMPTY = {scenes: [], hasVoiceover: false, music: null};

export const RemotionRoot: React.FC = () => (
  <>
    <Folder name="Sample">
      <Composition id="SampleStory-16x9" component={SampleStory.Component} calculateMetadata={SampleStory.calculateMetadata}
        width={1920} height={1080} fps={30} durationInFrames={300} defaultProps={EMPTY} />
      <Composition id="SampleStory-1x1" component={SampleStory.Component} calculateMetadata={SampleStory.calculateMetadata}
        width={1080} height={1080} fps={30} durationInFrames={300} defaultProps={EMPTY} />
    </Folder>
    <Folder name="Thumbnails">
      <Still id="Thumb-SampleStory-16x9" component={Thumbnail} width={1920} height={1080} defaultProps={SAMPLE_THUMB} />
      <Still id="Thumb-SampleStory-1x1" component={Thumbnail} width={1080} height={1080} defaultProps={SAMPLE_THUMB} />
    </Folder>
    <Folder name="Dev">
      <Still id="DoodleSheet" component={DoodleSheet} width={1920} height={1080} />
    </Folder>
  </>
);
