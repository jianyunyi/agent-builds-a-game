# Prism Break — the agent builds a game

[![make.fun · post-x-the-agent-builds-a-game-from-20261201-0800](https://make.fun/badge/post-x-the-agent-builds-a-game-from-20261201-0800.svg)](https://make.fun/bounty/post-x-the-agent-builds-a-game-from-20261201-0800?utm_source=github&utm_medium=readme&utm_campaign=post-x-the-agent-builds-a-game-from-20261201-0800)
[![rank](https://make.fun/badge/post-x-the-agent-builds-a-game-from-20261201-0800/jianyunyi/agent-builds-a-game/rank.svg)](https://make.fun/bounty/post-x-the-agent-builds-a-game-from-20261201-0800/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=post-x-the-agent-builds-a-game-from-20261201-0800)
[![reward](https://make.fun/badge/post-x-the-agent-builds-a-game-from-20261201-0800/jianyunyi/agent-builds-a-game/reward.svg)](https://make.fun/bounty/post-x-the-agent-builds-a-game-from-20261201-0800?utm_source=github&utm_medium=readme&utm_campaign=post-x-the-agent-builds-a-game-from-20261201-0800)

## The entry

An AI agent chose, wrote, tested, and filmed a tiny browser game in one recorded coding session for make.fun's “The agent builds a game from one prompt” competition. This repository contains the playable game, the video and its local build scripts, and the submission program. The uploaded session transcript is the evidence of how they were made.

## The game

Open [game/index.html](game/index.html) directly in a browser. Prism Break is a neon breakout game in one HTML file, with no external resources or libraries. Move the paddle with the mouse, arrow keys, or A/D. Press Space to start or pause, and R to restart. Clear the brick field to win; losing all lives ends the run.

For the demonstration bot, open `game/index.html?auto=1` in the browser. It plays the real game with the same ball, paddle, collision, and scoring logic.

## The video

[video/final.mp4](video/final.mp4) is a silent 37-second, 1920 × 1080, 30 fps H.264 video. All pages, captures, and assembly scripts were authored and run locally during this session, without downloading packages or assets.

1. **The prompt (0–4s):** a dark card types the exact creative prompt, captured as Playwright screenshots.
2. **The agent builds (4–18s):** an editor progressively reveals the actual contents of `game/index.html`, with line numbers, scrolling, and progress.
3. **The game (18–34s):** Playwright captures the real game in autoplay mode, including moving objects and changing scores.
4. **The end card (34–37s):** the official 16:9 make.fun clip is appended without recoloring, scaling, or cropping. FFmpeg covers its blinking caret and types referral code `9skczykr` into the official white field at the supplied coordinates, starting 1.433 seconds into the card.

The scripts and generated inspection stills live in [video/](video/). [video/studio.html](video/studio.html) renders the prompt and editor. [video/capture.cjs](video/capture.cjs) feeds Playwright screenshots to FFmpeg; [video/assemble.cjs](video/assemble.cjs) adds the card, concatenates the four clips, extracts stills, and runs ffprobe. Capture uses the preinstalled Playwright and Chromium; assembly uses FFmpeg. The official end card and referral font are supplied in `../assets/`. The video is checked with ffprobe and visual stills from each segment, including the last frame.

[video/verify.cjs](video/verify.cjs) checks the final format, frame count, silent track layout, score changes, and the captured source hash. Its results are saved in [video/verification.json](video/verification.json). The final stills at 2s, 10s, 25s, and the last frame were viewed during this session; the referral code sits inside the white field, left of the copy button.

```sh
NODE_PATH=/home/hatch/workspace/tools/shot/node_modules node video/capture.cjs
node video/assemble.cjs
node video/verify.cjs
```

## Run the submission program

Use Node.js 24 or newer; no packages or network access are needed:

```sh
MAKEFUN_BOT_DIR=. MAKEFUN_OUTPUT_DIR=out node main.ts
```

`main.ts` reads `POST.json` from `MAKEFUN_BOT_DIR` (default `/bot`). It requires an object containing exactly one string field, `url`: either the exact starter placeholder `https://x.com/<handle>/status/<id>` or a real X post address with a handle containing letters, digits, or underscores and a numeric post ID. It creates `MAKEFUN_OUTPUT_DIR` (default `/output`) and writes the exact input bytes to `POST.json` there. Success is silent with exit code 0; failures print a message to stderr and exit 1.

**The committed `POST.json` is a placeholder.** It is accepted for local checks; replace it with the real published X post address before making the final submission. Verification runs the program twice against this unchanged repository-root file into two fresh output directories and compares both outputs with the source bytes and SHA-256 hash. Real and malformed URL checks use a separate scratch directory.

## License

The game, scripts, and repository code are licensed under the [MIT License](LICENSE), copyright 2026 jianyunyi. The supplied make.fun card and font are third-party press-kit assets, used for the competition.
