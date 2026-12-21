"""Render the original music loop 'Between Showers'.

Optional, the encoded mix is already part of the production assets.
Requires Python 3.10+, NumPy, SciPy and FFmpeg with libmp3lame.
"""
from pathlib import Path
import subprocess
import numpy as np
from scipy.signal import butter, sosfilt, fftconvolve

OUT = Path(__file__).resolve().parents[1] / "public" / "audio" / "between-showers.mp3"
SR = 32000
BEAT = 1.10
BAR = 4 * BEAT
# Each measure pairs a sustained string voicing with a hand-scored upper line.
# Notes are MIDI numbers. Fractional onsets are in beats.
score = [
    ([38,45,57,64], [(0,62), (1.5,69), (2,76), (3.5,73)]),
    ([37,45,57,64], [(.5,69), (1,64), (3,71)]),
    ([35,42,54,62], [(0,69), (2,64), (2.5,66)]),
    ([31,43,59,62], [(.5,62), (1.5,57), (2.5,59)]),
    ([38,45,57,66], [(0,50), (.5,57), (2.5,76), (3,78)]),
    ([42,49,61,64], [(.5,73), (2,69), (3.5,71)]),
    ([40,47,55,62], [(1,66), (1.5,64), (3,62)]),
    ([33,45,57,64], [(.5,59), (1,57), (2.5,64)]),
    ([35,42,57,62], [(0,59), (.5,62), (1.5,69), (2,76)]),
    ([31,43,59,66], [(0,74), (1.5,69), (2.5,71), (3,78)]),
    ([38,45,57,64], [(0,76), (2,73), (3,69)]),
    ([37,45,57,64], [(.5,64), (2,62), (2.5,61)]),
    ([40,47,59,62], [(0,55), (1,59), (1.5,62), (3,69)]),
    ([31,43,59,66], [(.5,71), (1.5,69), (2,66)]),
    ([33,45,57,62], [(0,64), (1.5,62), (3,57)]),
    ([33,45,52,61], [(1,52), (2,57)]),
]
n = round(BAR * len(score) * SR)
rng = np.random.default_rng(2408)
mix = np.zeros((n,2),dtype=np.float32)

def add(wave, t, gain, pan):
    i = round(t * SR) % n
    stereo = wave[:,None] * gain * np.sqrt([.5-.5*pan, .5+.5*pan])
    end = min(n-i,len(wave))
    mix[i:i+end] += stereo[:end]
    if end < len(wave):
        mix[:len(wave)-end] += stereo[end:]

def hz(note):
    return 440*2**((note-69)/12)

def felt(at, note, strength):
    """Short hammer noise, stretched partials and a lightly beating unison."""
    f = hz(note)
    t = np.arange(7*SR)/SR
    pitch = f * 2*np.pi*t
    rise = 1 - np.exp(-t*148)
    y = np.zeros_like(t)
    for j,level in enumerate([1,.48,.31,.105,.067,.043,.02,.017],1):
        phase = j*pitch*(1+.000095*j*j)
        decay = np.exp(-t*(.43+f/1850 + j*.29))
        y += (np.sin(phase)+np.sin(phase*1.00183)*.52)*level*decay
    noise = rng.standard_normal(len(t))
    knock = sosfilt(butter(2,1550,fs=SR,output='sos'),noise)
    y += knock*np.exp(-t*39)*.54
    y *= rise
    y[-SR:] *= np.linspace(1,0,SR)
    add(y, at + rng.uniform(-.019,.019), strength, (note-63)/42)

def strings(at, notes):
    t = np.arange(round(BAR*1.8*SR))/SR
    swell = np.sin(np.linspace(0,np.pi,len(t)))**1.7
    for i,note in enumerate(notes):
        f = hz(note)
        for side in (-1,1):
            pitch = f * rng.uniform(.997,1.0027)
            angle = 2*np.pi*pitch*t + .28*np.sin(2*np.pi*.32*t) + rng.uniform(0,6)
            tone = np.sin(angle) + .146*np.sin(2*angle) + .061*np.sin(3*angle)
            add(swell*tone,at-1.79+rng.uniform(-.27,.21),[.24,.147,.121,.095][i],side*(.27+.127*i))

for bar,(voicing, melody) in enumerate(score):
    start = bar * BAR
    strings(start,voicing)
    for k,(beat,note) in enumerate(melody):
        felt(start+beat*BEAT, note, (.76 if k==0 else .55)*rng.uniform(.8,1))
    if bar in (0,4,6,8,12,14):
        felt(start,voicing[0]+12,.42)
    if bar in (2,5,9,11):
        felt(start+2.97*BEAT,voicing[1]+12,.28)

# Fold the tails back onto the start for a continuous loop, including reverb.
for ch in range(2):
    t = np.arange(6*SR)/SR
    noise = rng.standard_normal(len(t))*np.exp(-t*1.31)*(1-np.exp(-t*8))
    impulse = sosfilt(butter(2,3700,fs=SR,output='sos'),noise)
    impulse[:1111]=0
    impulse *= .41/np.linalg.norm(impulse)
    for ms,level in [(61,.113),(133,.078),(201,.049),(363,.085),(712,.058)]:
        impulse[int(SR*.001*(ms+ch*11))] += level
    wet = fftconvolve(np.concatenate([mix[-len(impulse):,ch],mix[:,ch]]),impulse)
    mix[:,ch] += wet[len(impulse):n+len(impulse)]
mix = np.tanh(mix * (.118/np.sqrt(np.mean(mix**2))))
OUT.parent.mkdir(exist_ok=True)
subprocess.run([
    "ffmpeg","-v","error","-y","-f","f32le","-ar",str(SR),"-ac","2","-i","-",
    "-codec:a","libmp3lame","-b:a","112k",str(OUT)
],input=mix.astype('<f4').tobytes(), check=True)
print(f"Wrote {OUT.name}, {len(mix)/SR:.1f}s, peak {20*np.log10(np.max(np.abs(mix))):.1f} dBFS.")

