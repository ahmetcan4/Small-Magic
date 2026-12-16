# One low note pressed out of a recording, for a sound the game plays slowed and falling (Blue's burst: lsnote.ogg).
# tools/sounds.mjs runs it for a table entry with `note: true`:
#   python tools/sound-note.py <recording> <out.ogg> <from, s> <length, s> [low Hz] [high Hz] [drive]
# The stretch is kept only between `low` and `high` (the note's fundamental: 50 to 105 Hz), its loudness is made level
# from end to end, and it is pressed against a ceiling so that it has the odd overtones that let a small speaker say
# it (the third about 11 dB under the fundamental, the fifth about 19). Needs Python with numpy and scipy, and ffmpeg
# with libvorbis on the path. The recording is from Sonniss's bundles: not in this repo (MISSING_ASSETS.md).
import subprocess, sys
import numpy as np
from scipy.signal import butter, sosfiltfilt, hilbert

src, out, start, length = sys.argv[1], sys.argv[2], sys.argv[3], sys.argv[4]
low, high, drive = (float(sys.argv[i]) if len(sys.argv) > i else d for i, d in ((5, 50.0), (6, 105.0), (7, 5.0)))
sr = 48000
raw = subprocess.run(['ffmpeg', '-v', 'error', '-ss', start, '-t', length, '-i', src, '-ac', '1', '-ar', str(sr), '-f', 'f64le', '-'], capture_output=True, check=True).stdout
x = np.frombuffer(raw, dtype=np.float64).copy()
x = sosfiltfilt(butter(4, [low, high], btype='band', fs=sr, output='sos'), x)        # the note itself
env = np.abs(hilbert(x)); env = sosfiltfilt(butter(2, 12, btype='low', fs=sr, output='sos'), env)
x = x / np.maximum(env, env.max() * 0.05)                                           # level: one loudness from end to end
y = np.tanh(drive * x)                                                              # pressed: odd overtones
y = sosfiltfilt(butter(2, 900, btype='low', fs=sr, output='sos'), y)
n = len(y); fi, fo = int(0.03 * sr), int(0.12 * sr)
y[:fi] *= np.linspace(0, 1, fi) ** 2; y[n - fo:] *= np.linspace(1, 0, fo) ** 2
y = y / np.abs(y).max() * 10 ** (-1.5 / 20)
subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f64le', '-ar', str(sr), '-ac', '1', '-i', '-', '-ac', '2', '-c:a', 'libvorbis', '-q:a', '6', out], input=np.stack([y]).T.astype(np.float64).tobytes(), check=True)
