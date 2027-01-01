#!/usr/bin/env python3
"""Step 2 of a trip: records every track in trips/<id>/trip.json with Kokoro, a free natural voice that runs on the computer.
Only records lines that are new or changed (the file name carries a fingerprint of the words). Writes trips/<id>/audio/*.mp3 and audio/index.json.
Setup, once: pip install kokoro-onnx soundfile, install ffmpeg, and download kokoro-v1.0.onnx and voices-v1.0.bin
from github.com/thewh1teagle/kokoro-onnx (release model-files-v1.0). The "Build trips" Action does all this by itself.
Run: python3 tools/trips/voice.py <trip id> <model.onnx> <voices.bin>
Words it says wrong: add a respelling to "say" in the trip (or tools/trips/defaults.json). Only the voice sees it."""
import hashlib, json, pathlib, re, subprocess, sys, tempfile
here = pathlib.Path(__file__).resolve().parent
root = here.parent.parent / "trips" / sys.argv[1]
base, trip = json.loads((here / "defaults.json").read_text()), json.loads((root / "trip.json").read_text())
voice, speed = trip.get("voice", base["voice"]), trip.get("speed", base["speed"])
say = {**base["say"], **trip.get("say", {})}
lines = {t["id"]: t["text"] for t in trip["tracks"]}
lines["off-track"] = trip.get("offTrack", base["offTrack"])
ONES = "zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen".split()
TENS = "_ _ twenty thirty forty fifty sixty seventy eighty ninety".split()
def two(n): return ONES[n] if n < 20 else TENS[n // 10] + (" " + ONES[n % 10] if n % 10 else "")
def year(m):                                             # 1776 is "seventeen seventy six", 1870s is "eighteen seventies"
    hi, lo, s = int(m[1]), int(m[2]), m[3]
    w = two(hi) + " " + ("hundred" if lo == 0 else "oh " + ONES[lo] if lo < 10 else two(lo))
    return (w[:-1] + "ies" if w.endswith("y") else w + "s") if s else w
def road(m): return m[1] + two(int(m[2][0])) + " " + (("oh " + ONES[int(m[2][1:])]) if 0 < int(m[2][1:]) < 10 else two(int(m[2][1:])))   # exit 182 is "one eighty two"
def spoken(t):
    for a in sorted(say, key=len, reverse=True): t = t.replace(a, say[a])
    t = re.sub(r"\b(1[5-9])(\d\d)(s?)\b", year, t)
    return re.sub(r"((?:[Ee]xit|U\.S\.|Route) )(\d{3})\b", road, t)
out = root / "audio"; out.mkdir(exist_ok=True)
if "--words" in sys.argv:                                # just show what the voice will be given, and how it will say it
    from kokoro_onnx.tokenizer import Tokenizer
    tk = Tokenizer()
    for i, t in lines.items(): print(f"[{i}] {spoken(t)}\n    {tk.phonemize(spoken(t), 'en-us')}")
    sys.exit()
index, kokoro, made = {}, None, 0
for id_, text in lines.items():
    words = spoken(text)
    key = hashlib.sha1(f"{voice}|{speed}|{words}".encode()).hexdigest()[:8]
    f = out / f"{id_}-{key}.mp3"
    if not f.exists():
        import numpy as np, soundfile as sf
        if kokoro is None:
            from kokoro_onnx import Kokoro
            kokoro = Kokoro(sys.argv[2], sys.argv[3])
        parts = []
        for p in [p for p in words.split("\n") if p.strip()]:          # a breath between paragraphs
            audio, rate = kokoro.create(p.strip(), voice=voice, speed=speed, lang="en-us")
            if parts: parts.append(np.zeros(int(rate * 0.55), dtype=audio.dtype))
            parts.append(audio)
        with tempfile.NamedTemporaryFile(suffix=".wav") as t:
            sf.write(t.name, np.concatenate(parts), rate)
            trim = "silenceremove=start_periods=1:start_threshold=-48dB,areverse,silenceremove=start_periods=1:start_threshold=-48dB,areverse,adelay=250,apad=pad_dur=0.4,loudnorm=I=-15:TP=-1.5"
            subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-i", t.name, "-af", trim, "-ar", "24000", "-ac", "1", "-b:a", "48k", "-map_metadata", "-1", str(f)], check=True)
        made += 1; print("recorded", id_, flush=True)
    secs = float(subprocess.check_output(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", str(f)]))
    index[id_] = {"file": f.name, "secs": round(secs, 1), "bytes": f.stat().st_size}
for old in out.glob("*.mp3"):
    if old.name not in {x["file"] for x in index.values()}: old.unlink()
(out / "index.json").write_text(json.dumps(index, indent=1) + "\n")
print(sys.argv[1], "recorded", made, "of", len(lines), "-", round(sum(x["secs"] for x in index.values()) / 60), "minutes in all")
