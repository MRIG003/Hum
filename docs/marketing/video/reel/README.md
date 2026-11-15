# Instagram Reel

`engage-reel.mp4`: 1080×1920, 30 fps, 27.9 s, H.264 and AAC, with captions and a synthesized music track (`music_r.py`, so no licensing questions). Also fits YouTube Shorts and a vertical LinkedIn video. `cover.jpg` is the cover frame.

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

Run the app locally (`PORT=3100 ENGAGE_SAMPLE_MS=2000 node server/index.js`), then `node recordR.mjs raw.mp4` (needs Playwright and ffmpeg; fix the import path at the top). Cut with `cutR.txt` (a list of segments), then add music with `python3 music_r.py music.wav <seconds> 108`. The quiet-list beat needs 3 minutes of real inactivity. The script waits that out and pauses the recording while it does.
