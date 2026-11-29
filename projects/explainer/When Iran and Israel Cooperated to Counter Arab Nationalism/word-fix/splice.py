"""Replace the last words "the route in." (about 75.7-76.6 s) in voice.wav with the same words from a word-fix take.
DONE on 2026-11-28 with take 2; voice.wav already holds the result and the pre-fix backup was removed. Do not run it again.

uv run --no-project --with numpy --with soundfile --with scipy python word-fix/splice.py <take> [--preview | --apply]
  --preview  writes word-fix/preview-take<N>.wav (74.6-77.3 s, with the new word) and word-fix/preview-original.wav
  --apply    backs up voice.wav as voice-before-word-fix.wav (once), then writes the new voice.wav

The new word goes into the silence after the old one, so nothing else moves and the total length is unchanged.
"""
import os, sys, numpy as np, soundfile as sf
from scipy.signal import resample_poly

HERE = os.path.dirname(os.path.abspath(__file__))
PROJ = os.path.dirname(HERE)
OLD_START, OLD_END = 75.71, 76.62      # old "the route in." (cut at the dip after "was"; silence after)
NEXT_WORD = 77.40                      # the next word ("But") starts after this
WORD = {2: (7.67, 8.64), 3: (7.77, 8.69)}  # "the route in." in each word-fix take (cut at the dip after "was")

def rms(a): return float(np.sqrt(np.mean(a ** 2)) + 1e-12)

def build(take):
    backup = os.path.join(PROJ, "voice-before-word-fix.wav")
    voice, sr = sf.read(backup if os.path.exists(backup) else os.path.join(PROJ, "voice.wav"))  # always splice into the original
    src, ssr = sf.read(os.path.join(HERE, "voice-takes", "en", "wendy", f"take-{take}.wav"))
    a, b = WORD[take]
    word = src[int(a * ssr):int(b * ssr)]
    word = resample_poly(word, sr, ssr)
    old = voice[int(OLD_START * sr):int(OLD_END * sr)]
    loud = lambda x: rms(x[np.abs(x) > 0.25 * np.max(np.abs(x))])  # loudness of the voiced part
    word = word * (loud(old) / loud(word))
    f = int(0.012 * sr)  # 12 ms fades so nothing clicks
    word[:f] *= np.linspace(0, 1, f)
    word[-f:] *= np.linspace(1, 0, f)
    out = voice.copy()
    s = int(OLD_START * sr)
    tail = out[s:s + f].copy() * np.linspace(1, 0, f)  # the old voice fades out under the new start
    out[s:int(OLD_END * sr)] = 0.0
    end = s + len(word)
    assert end < int(NEXT_WORD * sr), "new word would run into the next one"
    out[s:end] = word
    out[s:s + f] += tail
    return out, sr

if __name__ == "__main__":
    take, mode = int(sys.argv[1]), sys.argv[2]
    out, sr = build(take)
    if mode == "--preview":
        cut = lambda x: x[int(74.6 * sr):int(77.3 * sr)]
        sf.write(os.path.join(HERE, f"preview-words-take{take}.wav"), cut(out), sr)
        sf.write(os.path.join(HERE, "preview-original.wav"), cut(sf.read(os.path.join(PROJ, "voice.wav"))[0]), sr)
    elif mode == "--apply":
        backup = os.path.join(PROJ, "voice-before-word-fix.wav")
        if not os.path.exists(backup):
            os.replace(os.path.join(PROJ, "voice.wav"), backup)
        sf.write(os.path.join(PROJ, "voice.wav"), out, sr, subtype="PCM_16")
    print("done", take, mode)
