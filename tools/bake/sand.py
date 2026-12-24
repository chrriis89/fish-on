# Bakes the beach and seabed sand: fine grain, soft wind ripples, a scatter of shell.
import numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter
S = 1024; r = np.random.default_rng(5)
def nz(s):
    a = gaussian_filter(r.standard_normal((S, S)).astype(np.float32), s, mode='wrap'); return a / a.std()
Y, X = np.meshgrid(np.arange(S) / S, np.arange(S) / S, indexing='ij')
warp = nz(60) * .22 + nz(22) * .05
rip = np.sin(2 * np.pi * (Y * 17 + X * 2 + warp * 1.6)); rip = (rip * .5 + .5) ** 1.5
amp = np.clip(.65 + nz(70) * .35, .12, 1.2)
h = rip * amp * 1.0 + nz(5) * .10 + nz(1.2) * .055 + nz(.6) * .03
shell = nz(1.6); sh = np.clip((shell - 3.1) * 2.5, 0, 1); h += sh * .3
g = nz(.55) * .035 + nz(1.4) * .025 + nz(35) * .03
base = np.array([.80, .725, .585]); c = base[None, None] * (1 + g[..., None]) * (.90 + .13 * rip * amp)[..., None]
dark = np.clip((nz(.8) - 2.3), 0, 1); c = c * (1 - dark[..., None] * .4); c = c * (1 - sh[..., None]) + np.array([.93, .88, .80]) * sh[..., None]
Image.fromarray((np.clip(c, 0, 1) * 255).astype(np.uint8)).save('public/tex/sand_c.jpg', quality=86)
gx = (np.roll(h, -1, 1) - np.roll(h, 1, 1)) * 2.2; gy = (np.roll(h, -1, 0) - np.roll(h, 1, 0)) * 2.2
n = np.stack([-gx, gy, np.ones_like(gx)], -1); n /= np.linalg.norm(n, axis=-1, keepdims=True)
Image.fromarray(((n * .5 + .5) * 255).astype(np.uint8)).save('public/tex/sand_n.jpg', quality=88)
