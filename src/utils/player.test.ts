import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildEqCurvePaths,
  buildM3uPlaylist,
  cycleLoopMode,
  DSP_PRESETS,
  extractYouTubeVideoId,
  findActiveSponsorSegment,
  formatDb,
  formatDuration,
  matchDspPresetId,
  matchEqPresetId,
  resolveNextQueueIndex,
  resolvePrevQueueIndex,
} from './player';

test('formats durations cleanly with hours and zero padding', () => {
  assert.equal(formatDuration(0), '0:00');
  assert.equal(formatDuration(65), '1:05');
  assert.equal(formatDuration(3661), '1:01:01');
  assert.equal(formatDuration(-5), '0:00');
});

test('formats dB labels accurately', () => {
  assert.equal(formatDb(0), '0 dB');
  assert.equal(formatDb(6), '+6 dB');
  assert.equal(formatDb(-4), '−4 dB');
});

test('extracts YouTube video IDs from all common URL shapes', () => {
  assert.equal(extractYouTubeVideoId('jfKfPfyJRdk'), 'jfKfPfyJRdk');
  assert.equal(extractYouTubeVideoId('https://www.youtube.com/watch?v=jfKfPfyJRdk&t=10s'), 'jfKfPfyJRdk');
  assert.equal(extractYouTubeVideoId('https://youtu.be/5qap5aO4i9A'), '5qap5aO4i9A');
  assert.equal(extractYouTubeVideoId('https://www.youtube.com/shorts/4xDzrJKXOOY'), '4xDzrJKXOOY');
  assert.equal(extractYouTubeVideoId('https://www.youtube-nocookie.com/embed/M7lc1UVf-VE'), 'M7lc1UVf-VE');
  assert.equal(extractYouTubeVideoId('https://example.com/not-youtube'), null);
});

test('matches EQ presets accurately and detects custom bands', () => {
  assert.equal(matchEqPresetId([0, 0, 0, 0, 0, 0, 0, 0, 0, 0]), 'flat');
  assert.equal(matchEqPresetId([6, 5, 3, 1, 0, 0, 0, 0, 0, 0]), 'bass');
  assert.equal(matchEqPresetId([9, 1, 0, 0, 0, 0, 0, 0, 0, 0]), 'custom');
});

test('handles queue navigation, looping, and shuffle', () => {
  assert.equal(resolveNextQueueIndex(0, 3, 'none', false), 1);
  assert.equal(resolveNextQueueIndex(2, 3, 'none', false), -1);
  assert.equal(resolveNextQueueIndex(2, 3, 'all', false), 0);
  assert.equal(resolveNextQueueIndex(1, 3, 'one', false), 1);
  assert.equal(resolveNextQueueIndex(1, 3, 'none', true, () => 0.4), 2);
  assert.equal(resolvePrevQueueIndex(0, 3, 'all'), 2);
  assert.equal(resolvePrevQueueIndex(0, 3, 'none'), 0);
  assert.equal(cycleLoopMode('none'), 'all');
  assert.equal(cycleLoopMode('all'), 'one');
  assert.equal(cycleLoopMode('one'), 'none');
});

test('finds active SponsorBlock segment for enabled categories', () => {
  const segs = [
    { startTime: 10, endTime: 30, category: 'sponsor', videoDuration: 300 },
    { startTime: 60, endTime: 80, category: 'intro', videoDuration: 300 },
  ];
  assert.equal(findActiveSponsorSegment(segs, 15, ['sponsor'])?.category, 'sponsor');
  assert.equal(findActiveSponsorSegment(segs, 15, ['intro']), null);
  assert.equal(findActiveSponsorSegment(segs, 29.9, ['sponsor']), null);
});

test('builds valid M3U playlist export', () => {
  const m3u = buildM3uPlaylist('Chill Mix', [
    {
      id: 'jfKfPfyJRdk',
      title: 'Lofi Radio',
      channel: 'Lofi Girl',
      durationSec: 120,
      durationLabel: '2:00',
      viewsLabel: '',
      publishedLabel: '',
      thumbnail: '',
      category: 'Lo-fi',
      source: 'youtube',
    },
  ]);
  assert.match(m3u, /^#EXTM3U/);
  assert.match(m3u, /#PLAYLIST:Chill Mix/);
  assert.match(m3u, /https:\/\/www\.youtube\.com\/watch\?v=jfKfPfyJRdk/);
});

test('builds clamped smooth EQ frequency curve paths', () => {
  const flat = buildEqCurvePaths([0, 0, 0, 0, 0, 0, 0, 0, 0, 0], 600, 120, 16, 16);
  assert.equal(flat.points.length, 10);
  assert.ok(flat.points.every((p) => p.y === 60));
  assert.match(flat.linePath, /^M 16 60 /);
  assert.match(flat.areaPath, /Z$/);

  const clamped = buildEqCurvePaths([20, -25, 0, 0, 0, 0, 0, 0, 0, 0], 600, 120, 16, 16);
  assert.equal(clamped.points[0]?.db, 12);
  assert.equal(clamped.points[0]?.y, 16);
  assert.equal(clamped.points[1]?.db, -12);
  assert.equal(clamped.points[1]?.y, 104);
});

test('matches 6-channel DSP presets accurately and detects custom mixes', () => {
  assert.equal(DSP_PRESETS.length, 5);
  assert.equal(
    matchDspPresetId({
      clarity: 100,
      ambience: 0,
      surround: 10,
      stereoMotion: 100,
      dynamicBoost: 100,
      bassBoost: 0,
    }),
    'event_speaker'
  );
  assert.equal(
    matchDspPresetId({
      clarity: 0,
      ambience: 0,
      surround: 0,
      stereoMotion: 0,
      dynamicBoost: 0,
      bassBoost: 0,
    }),
    'flat'
  );
  assert.equal(
    matchDspPresetId({
      clarity: 55,
      ambience: 22,
      surround: 44,
      stereoMotion: 12,
      dynamicBoost: 66,
      bassBoost: 77,
    }),
    'custom'
  );
});
