'use strict';
const fs = require('node:fs');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const { createHash } = require('node:crypto');
const assert = require('node:assert/strict');
const movie = path.join(__dirname, 'final.mp4');
const result = spawnSync('ffprobe', ['-v', 'error', '-show_streams', '-show_format', '-of', 'json', movie], { encoding: 'utf8' });
assert.equal(result.status, 0, result.stderr);
const probe = JSON.parse(result.stdout);
assert.equal(probe.streams.length, 1, 'The movie must have one video stream and no audio');
const video = probe.streams[0];
assert.equal(video.codec_name, 'h264');
assert.equal(video.width, 1920); assert.equal(video.height, 1080);
assert.equal(video.pix_fmt, 'yuv420p');
assert.equal(video.r_frame_rate, '30/1');
assert.equal(Number(video.nb_frames), 1110);
assert.ok(Number(probe.format.duration) >= 35 && Number(probe.format.duration) <= 55);
const capture = JSON.parse(fs.readFileSync(path.join(__dirname, 'capture-report.json'), 'utf8'));
const source = fs.readFileSync(path.join(__dirname, '../game/index.html'));
assert.equal(capture.sourceSHA256, createHash('sha256').update(source).digest('hex'), 'The editor must show the current actual game source');
assert.deepEqual(capture.errors, []);
assert.ok(capture.samples.at(-1).score > capture.samples[0].score);
const report = {
  file: 'video/final.mp4', codec: video.codec_name, width: video.width, height: video.height,
  fps: video.r_frame_rate, pixelFormat: video.pix_fmt, duration: Number(probe.format.duration),
  frames: Number(video.nb_frames), audioStreams: 0, bytes: Number(probe.format.size),
  sha256: createHash('sha256').update(fs.readFileSync(movie)).digest('hex'),
  sourceSHA256: capture.sourceSHA256, scoreStart: capture.samples[0].score,
  scoreEnd: capture.samples.at(-1).score, inspectionStills: ['prompt.png', 'source.png', 'game.png', 'last.png']
};
fs.writeFileSync(path.join(__dirname, 'verification.json'), JSON.stringify(report, null, 2) + '\n');
console.log(JSON.stringify(report, null, 2));
