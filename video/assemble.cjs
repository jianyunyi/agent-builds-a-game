'use strict';
// Run after capture.cjs. No scaling or cropping is applied to the official card.
const { spawnSync } = require('node:child_process');
const path = require('node:path');
const fs = require('node:fs');
const dir = __dirname;
const assets = path.resolve(dir, '../../assets');
function run(command, args) {
  const result = spawnSync(command, args, { stdio: 'inherit' });
  if (result.status !== 0) throw new Error(`${command} failed with ${result.status}`);
}
const font = path.join(assets, 'JetBrainsMono-Bold.ttf');
const card = path.join(assets, 'makefun-card-16x9.mp4');
// Card begins at t=34 in the final timeline. Locally, t=1.433 is final t=35.433.
const filter = [
  "drawbox=x=430:y=692:w=9:h=81:color=white:t=fill:enable='gte(t,1.433)'",
  `drawtext=fontfile='${font}':text='9skczykr':fontsize=62:fontcolor=0x191419:x=432:y=733-(ascent-descent)/2:enable='gte(t,1.433)'`,
  'fps=30,format=yuv420p'
].join(',');
run('ffmpeg', ['-hide_banner', '-loglevel', 'warning', '-y', '-i', card,
  '-vf', filter, '-t', '3', '-an', '-c:v', 'libx264', '-preset', 'fast', '-crf', '18',
  '-pix_fmt', 'yuv420p', '-r', '30', '-video_track_timescale', '15360',
  path.join(dir, 'card.mp4')]);
// This generated manifest is authored here so a clean local rebuild is repeatable.
fs.writeFileSync(path.join(dir, 'segments.ffconcat'), "ffconcat version 1.0\nfile 'prompt.mp4'\nfile 'editor.mp4'\nfile 'game.mp4'\nfile 'card.mp4'\n");
run('ffmpeg', ['-hide_banner', '-loglevel', 'warning', '-y', '-f', 'concat', '-safe', '0',
  '-i', path.join(dir, 'segments.ffconcat'), '-map', '0:v:0',
  '-vf', 'scale=in_range=auto:out_range=tv,format=yuv420p',
  '-c:v', 'libx264', '-preset', 'fast', '-crf', '18', '-pix_fmt', 'yuv420p', '-color_range', 'tv', '-r', '30', '-an',
  '-movflags', '+faststart', path.join(dir, 'final.mp4')]);
fs.mkdirSync(path.join(dir, 'check'), { recursive: true });
for (const [label, time] of [['prompt', 2], ['source', 10], ['game', 25], ['last', 36.966]]) {
  run('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-y', '-ss', String(time),
    '-i', path.join(dir, 'final.mp4'), '-frames:v', '1', '-update', '1', path.join(dir, `check/${label}.png`)]);
}
run('ffprobe', ['-v', 'error', '-show_entries', 'stream=codec_name,width,height,pix_fmt,r_frame_rate,nb_frames:format=duration,size', '-of', 'json', path.join(dir, 'final.mp4')]);
