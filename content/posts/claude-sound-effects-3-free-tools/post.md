---
title: Fix Claude's Sound Effects With 3 Free Tools
date: 2026-12-13
series: tech-news
tags: [claude-code, sound-design, video-editing, mcp, earshot, openverse]
summary: Claude edits video well, but its sound effects land in the wrong place at the wrong level. Three free tools fix it, with the full setup for Earshot, Real SFX and Openverse and how to wire them into Claude.
linkedin: https://lnkd.in/p/gV5eMhn3
instagram: https://www.instagram.com/reel/Dg5Peq1hvjW/
youtube: https://youtube.com/shorts/PtISnU56rfs
---

Claude Code can now build motion graphics and cut video. Then it ruins the edit with sound effects. A "boing" lands a few frames late. A whoosh sits louder than your voice. A "ding" sounds like a 2009 ringtone.

The reason is simple: **Claude cannot hear.** It writes the code that places a sound, but it never listens to the result. So it guesses at *where* the sound goes, *how loud* it should be, and *what* it should sound like.

Three free tools fix exactly that, and they split the job cleanly:

- **Earshot** gives Claude ears. It measures loudness, finds silent cuts and makes new sounds in code. Fixes: right level, right place.
- **Real SFX** is a Claude Code skill that puts real recordings on the exact frame. Fixes: exact frame.
- **Openverse** is a free search API for millions of openly licensed sounds. Fixes: never short of real sounds.

Workflow order: **Openverse finds the sound, Real SFX places it, Earshot checks it (and makes one when nothing fits).**

> Prices and rate limits change. Everything below was checked in December 2026. Re-check the linked pages before you rely on a number.

## Before you start

You need:

- **Claude Code** installed and working in a terminal
- **Python 3.10 or newer** (Real SFX needs 3.9+, Earshot needs 3.10+, so 3.10+ covers both)
- **FFmpeg** on your PATH
- **Git**
- About **2.2 GB of free disk** if you want Earshot's listening models (1.1 GB download)

Install the basics:

```bash
# macOS
brew install python ffmpeg git

# Windows (PowerShell)
winget install Python.Python.3.12
winget install Gyan.FFmpeg
```

Check them:

```bash
python --version
ffmpeg -version
claude --version
```

## Tool 1: Earshot (gives Claude ears)

**What it is:** an open-source tool that lets a coding agent listen. It turns audio into words and numbers Claude can reason about: what a sound is, how loud it is (LUFS), and exactly when it happens. It also checks sync between sound and picture cuts, and it can render new sound effects in code. It runs on your CPU, no GPU and no audio model needed for the sound-making side. The code is MIT licensed, and sounds you render belong to you.

**Link:** [github.com/Leonxlnx/earshot](https://github.com/Leonxlnx/earshot) (site: [leonxlnx.github.io/earshot-site](https://leonxlnx.github.io/earshot-site/))

**Why it fixes "right place, right level":** by default it keeps a single sound at a true peak of -1 dBFS and no louder than -14 LUFS momentary (ambience beds -22, music loops -16). You can override with `--lufs`. It also reports which cuts in your video have no sound under them.

### Step 1: Install

Pick **one** of these.

**Option A: from source (best if you want the skills and plugin files)**

```bash
git clone https://github.com/Leonxlnx/earshot && cd earshot
python -m venv .venv
.venv/bin/python -m pip install torch --index-url https://download.pytorch.org/whl/cpu
.venv/bin/python -m pip install -e ".[all,dev]"
.venv/bin/python -m earshot doctor --load
```

On Windows use `.venv/Scripts/python` instead of `.venv/bin/python`.

**Option B: no clone, just the command**

```bash
pip install "earshot @ git+https://github.com/Leonxlnx/earshot"
earshot make "a soft success sound" -o success.wav
```

**Option C: as a uv tool (with MCP)**

```bash
uv tool install "earshot[mcp] @ git+https://github.com/Leonxlnx/earshot"
```

### Step 2: Download the listening models (optional but recommended)

The listening part (naming sounds, scoring a video) needs models. First run downloads about 1.1 GB, 2.2 GB on disk, then it works offline.

```bash
pip install "earshot[listen,mcp] @ git+https://github.com/Leonxlnx/earshot"
earshot doctor --fetch
```

### Step 3: Connect it to Claude Code (MCP server)

This is the key integration step. It exposes Earshot's tools directly to Claude.

```bash
# if you installed with pip or uv (earshot is on your PATH)
claude mcp add earshot --scope user -e EARSHOT_THREADS=3 -- earshot mcp

# if you cloned the repo, point at the venv python
claude mcp add earshot --scope user -e EARSHOT_THREADS=3 -- /full/path/to/earshot/.venv/bin/python -m earshot mcp
```

`EARSHOT_THREADS=3` limits CPU use so your machine stays usable. Restart Claude Code, then run `/mcp` inside it. You should see `earshot` listed as connected.

### Step 4 (optional): Plugin and skills

Install the tool with the `mcp` extra first, then inside Claude Code:

```
/plugin marketplace add Leonxlnx/earshot
/plugin install earshot@earshot
```

To add the agent skills (they teach Claude *when* to use each tool):

```bash
npx skills add Leonxlnx/earshot
```

Or copy the repo's `skills/` contents into `~/.claude/skills/` (all projects) or `.claude/skills/` (one project).

### Step 5: Use it

Give Claude your exported video and ask it to listen:

```
@reel.mp4 Listen to this with Earshot, find the cuts that have no sound,
add sound effects for them, keep the voice clearest, and give me a new copy.
```

Useful commands you can also run yourself:

```bash
earshot timeline reel.mp4 --video reel.mp4     # listening transcript: events, loudness, beat grid, sync to cuts
earshot sheet reel.mp4 -o sheet.png            # one annotated image Claude can read (frames, waveform, spectrogram, loudness)
earshot forge --list                           # list the sounds it can build
earshot sfx render whoosh_fast/crisp -o w.wav --dur 0.8 --apex 0.32
earshot kit init --preset launch -o audio/kit.json
earshot kit render audio/kit.json --out audio/kit
```

Kit presets are `calm`, `crisp`, `minimal` and `launch`. `launch` suits product films cut to music.

## Tool 2: Real SFX (puts real sounds on the exact frame)

**What it is:** a free Claude Code skill from Clipwing. Claude studies your video, finds the moments that need a sound (a transition, text appearing, a click), puts a real recording from *your* library on each one, keeps your voice and music, and hands back a new MP4, a separate SFX track (WAV) and a cue report.

**Important:** Real SFX does **not** make sounds. It places recordings that already exist in your library. That is why it pairs with Openverse and Earshot.

**Links:** [github.com/Clipwing/skills](https://github.com/Clipwing/skills) (skill folder: `skills/real-sfx`) and [clipwing.pro/skills/real-sfx](https://clipwing.pro/skills/real-sfx)

### Step 1: Install the skill

Copy the whole `skills/real-sfx` folder from the repo into your Claude Code skills folder:

```bash
git clone https://github.com/Clipwing/skills
mkdir -p ~/.claude/skills
cp -r skills/skills/real-sfx ~/.claude/skills/real-sfx
```

On Windows the target is `%USERPROFILE%\.claude\skills\real-sfx`. You can also grab the `.skill` package from the Clipwing page and save it from the Claude app.

**Restart Claude Code** after copying.

### Step 2: Point it at a sound library

Run this inside the `real-sfx` folder. Replace the path with a folder of sounds you have rights to use:

```bash
cd ~/.claude/skills/real-sfx
python scripts/setup.py init --library main="/path/to/Sounds/SFX" --uisfx --index
python scripts/setup.py check
```

`--uisfx` adds 78 free CC0 interface sounds, handy if you have no library yet. `--index` builds the searchable index. `check` confirms everything is wired.

No library yet? Fill one with Openverse (Tool 3 below), or use free sources the README suggests: Freesound (use the CC0 filter), Sonniss GDC bundles, Mixkit and Pixabay. Check each licence.

### Step 3: Use it

```
Use real-sfx to sound-design out/my-video.mp4:
keep the voice clear and the music in,
put every cut, card drop and text reveal on its frame,
then give me the cue report and tell me which spots I should listen to myself.
```

Short version that also works: *"add sound design to this render."*

**You get:** a new MP4, a separate SFX WAV, and a cue report.

> Note: the Real SFX GitHub page blocked my automated reader, so the install steps above come from the project's own page snippets plus an independent write-up of its README. Open the README once and confirm the folder path matches your version.

## Tool 3: Openverse (millions of free sounds, searchable by Claude)

**What it is:** a search engine for openly licensed media, run by WordPress. Its audio API pulls from sources like Freesound, Jamendo and Wikimedia Commons, and returns each result with its licence and attribution. Reports put the audio catalogue at over 5 million records. That includes music, not only sound effects.

**Links:** API base [api.openverse.org/v1/audio/](https://api.openverse.org/v1/audio/) and docs [docs.openverse.org](https://docs.openverse.org/)

### Step 1: Test it in your terminal (no key needed)

```bash
curl "https://api.openverse.org/v1/audio/?q=whoosh&page_size=5"
```

If you get JSON back with titles, creators and licences, you are set. Anonymous calls work with no key, at lower rate limits. One write-up measured about 20 requests per minute and 200 per day anonymous in late October 2026. Treat that as approximate and check the docs.

### Step 2 (optional): Register for higher limits

Register an app with name, description and email, then exchange the credentials for a bearer token:

```bash
curl -X POST https://api.openverse.org/v1/auth_tokens/register/ \
  -H "Content-Type: application/json" \
  -d '{"name":"my-sfx-tool","description":"SFX search for my video edits","email":"you@example.com"}'
```

Save the `client_id` and `client_secret` it returns, because you cannot see the secret again. Then:

```bash
curl -X POST https://api.openverse.org/v1/auth_tokens/token/ \
  -d "grant_type=client_credentials&client_id=YOUR_ID&client_secret=YOUR_SECRET"
```

Send the token as `Authorization: Bearer YOUR_TOKEN`. The tokens expire, so refresh when you get a 401. Never paste your secret into a prompt or commit it to git. Export it as an environment variable instead.

### Step 3: Let Claude use it

There is nothing to install. Claude Code can call the API itself. Use a prompt like this:

```
Use the Openverse API (https://api.openverse.org/v1/audio/) to find a whoosh for the logo reveal,
CC0 only, under 1 second. List 5 candidates: title, creator, licence, length, link.
Once I pick one, download it and keep the source in a credits.txt in the project.
```

For repeat use, put the endpoint and your rules in your project `CLAUDE.md` so you do not retype them:

```markdown
## Sound effects
- Search sounds with the Openverse API: https://api.openverse.org/v1/audio/
- Filter with license=cc0 unless I say otherwise
- Always log creator, licence and URL in credits.txt
- Save downloads into ./sfx/ so real-sfx can index them
```

### Licence cheat sheet (read this before you publish)

- **CC0:** no credit needed. Safest for reels.
- **CC BY:** you must credit the creator.
- **CC BY-NC:** non-commercial only. Do not use on monetised or brand content.
- Ask Claude to add `license=cc0` to the search to filter down to CC0.
- Always keep the `credits.txt` log. If a licence is ever questioned, you have the source.

## Put it all together: one workflow

1. **Export your video** (no sound effects yet, voice and music in).
2. **Ask Earshot to listen:** it reports cuts with nothing under them and the current loudness.
3. **Ask Claude to find sounds with Openverse:** CC0, short, one per moment. Downloads land in your `sfx/` folder and get logged in `credits.txt`.
4. **Re-index and run Real SFX:** `python scripts/setup.py init ... --index`, then ask it to sound-design the video. Each sound lands on its frame.
5. **Gaps left?** Ask Earshot to forge a sound in code (a riser, a whoosh, a whole kit).
6. **Ask Earshot to listen again:** check no clipping, voice stays clearest, effects sit under it. A common target for phone video is around -16 LUFS overall.
7. **Listen yourself** at the spots Real SFX flags in the cue report. No tool replaces your own ears for the final pass.

One combined prompt for steps 2 to 6:

```
Edit @reel.mp4. First use Earshot to listen and list cuts with no sound.
Find real CC0 sounds on Openverse for each and log credits.txt.
Then use real-sfx to place them on the exact frames, keep the voice clearest,
make anything missing with Earshot, and check the final loudness.
Give me the new MP4, the SFX WAV and the cue report.
```

## Troubleshooting

- **Claude does not see Earshot:** run `claude mcp list`, then restart Claude Code. If you cloned the repo, make sure the MCP command uses the full path to the venv python.
- **Earshot is slow or hot:** keep `EARSHOT_THREADS=3` or lower. The first model use is the slowest.
- **Real SFX finds no sounds:** run `python scripts/setup.py check`, confirm the library path, and re-run with `--index`.
- **Real SFX does not trigger:** the skill folder must be named `real-sfx` and contain `SKILL.md`. Restart Claude Code.
- **Openverse returns a 401:** your bearer token expired. Request a new one.
- **Openverse returns a 429:** you hit the rate limit. Slow down or register for a token.
- **ffmpeg errors:** some builds lack the `drawtext` and `rubberband` filters Real SFX uses for frame sheets and pitch shifts. Install a full FFmpeg build.

## Links

- Earshot: <https://github.com/Leonxlnx/earshot>
- Earshot site: <https://leonxlnx.github.io/earshot-site/>
- Real SFX (repo): <https://github.com/Clipwing/skills>
- Real SFX (page): <https://clipwing.pro/skills/real-sfx>
- Openverse audio API: <https://api.openverse.org/v1/audio/>
- Openverse docs: <https://docs.openverse.org/>

Watch the 50-second version on the reel, and follow for more free Claude tools.
