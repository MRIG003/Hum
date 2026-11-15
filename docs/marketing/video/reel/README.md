# Instagram Reel

1080×1920, 30 fps, 27.9 s, H.264, with captions. Three versions:

| File | Audio | Use |
|---|---|---|
| `engage-reel.mp4` | Soft electric piano and warm pads, no drums | Default for Instagram, YouTube Shorts and LinkedIn |
| `engage-reel-ambient.mp4` | Pads and very sparse notes, even calmer | If the piano is still too busy |
| `engage-reel-no-music.mp4` | None | Upload to Instagram and add a trending song inside the app (see below) |

`cover.jpg` is the cover frame.

## Music and copyright

Both tracks are generated from scratch by `music_soft.py`: no samples, no recordings, no existing melody, so there's nothing to claim. A plain chord loop (I–vi–IV–V) isn't something anyone owns.

Trending songs are different: they're copyrighted. Don't download one and bake it into a file, because YouTube and LinkedIn will mute or claim it. To use a trending track on Instagram, upload `engage-reel-no-music.mp4` and pick the song from Instagram's own audio picker, which is licensed for use inside Instagram. Business accounts may see a smaller library, and the song only plays there. Don't reuse that exported file on other platforms.

Every Engage screen is the real app (scaled 2×) running a live meeting. Nothing is mocked or AI-generated.

## Caption

> You ask "any questions?" and the room goes quiet.
>
> I built Engage to help, from inside Google Meet™. Poll the room in one tap, play a one-minute game, and see when people go quiet. Nothing is recorded. It's free.
>
> Search "Engage" in Meet add-ons. Link in bio.
>
> Google Meet™ is a trademark of Google LLC.
>
> #googlemeet #googleworkspace #edtech #teachers #onlinelearning #remotework #meetings #studentfounder

## Posting

1. Upload as a Reel, choose `cover.jpg`, and make sure the link in your bio is the Marketplace link.
2. Share the Reel to your Story and add a link sticker. Stories are the one place on Instagram where a link is clickable.
3. Reply to every comment in the first hour.
4. Post the same file as a YouTube Short, and as a native vertical video on LinkedIn.

## Re-recording

Run the app locally (`PORT=3100 ENGAGE_SAMPLE_MS=2000 node server/index.js`), then `node recordR.mjs raw.mp4` (needs Playwright and ffmpeg; fix the import path at the top). Cut with `cutR.txt` (a list of segments), then add music with `python3 music_soft.py music.wav <seconds> piano 72` (or `ambient 66`) and mix it in at about -21 LUFS. The quiet-list beat needs 3 minutes of real inactivity. The script waits that out and pauses the recording while it does.
