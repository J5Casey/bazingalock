# BazingaLock

Deadlock mod where every color texture becomes BAZINGA! and every sound says "bazinga", pitched per kind of sound
(each hero's voice lines get their own pitch).

- **GameBanana:** https://gamebanana.com/mods/753729

`tools/build.sh` builds the mod. The "bazinga" voice is made with piper-tts (`.venv` with piper-tts, the voice in
`voice/`), or drop your own `clip.mkv` and `texture.png` in the repo root (not included). Also needs sox, ffmpeg and node.

`live/` is BazingaLock Live, a personal handicap: once your K/D climbs past a line, bazinga cards start swooping across
your screen and every kill pops one with the clip. The further ahead you are, the more often.

`kit/` is [deadlock-modding-kit](https://github.com/J5Casey/deadlock-modding-kit) as a submodule
(`git submodule update --init`).

License: GPL-3.0 for the code here.
