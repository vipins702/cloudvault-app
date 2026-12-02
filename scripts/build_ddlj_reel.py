#!/usr/bin/env python3
"""Build a premium 9:16 love-story reel for Dilwale Dulhania Le Jayenge.

Inputs : reel-assets/audio/wav/0*.wav  (narration, already atempo 1.25)
         image-search/*, reel-assets/*.jpg (visuals)
Output : output/DDLJ_LoveStory_Reel_9x16.mp4 (1080x1920, 30fps, >=55s)
"""
import glob
import math
import os
import subprocess
import wave

import imageio_ffmpeg
import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageFont

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
A = os.path.join(ROOT, "reel-assets")
OUT = os.path.join(ROOT, "output")
os.makedirs(OUT, exist_ok=True)

W, H, FPS = 1080, 1920, 30
SR = 44100
GOLD = (236, 196, 110)
WHITE = (248, 246, 240)
FONT_SERIF = "/usr/share/fonts/truetype/dejavu/DejaVuSerif-Bold.ttf"
FONT_SANS = "/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf"
FONT_SANS_B = "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf"

# ----------------------------------------------------------------------------
# Scene definitions: image, chapter label, captions (timed inside the scene)
# ----------------------------------------------------------------------------
SCENES = [
    dict(img="reel-assets/train-scene.jpg", chapter="THE HOOK",
         captions=["He crossed half the world", "to steal a bride…", "and won her father’s heart."],
         title=None),
    dict(img="reel-assets/official-poster.jpg", chapter="THE FILM", style="poster",
         captions=["Dilwale Dulhania Le Jayenge", "1995  •  IMDb 8.5  •  U/A 13+", "the love story that changed Bollywood forever."],
         title=None, meta_y=272, meta_tight=True, caption_y=1650),
    dict(img="reel-assets/europe-trip.jpg", chapter="01  •  THE CHANCE MEETING",
         captions=["Raj, a carefree NRI, meets Simran", "on a Europe trip.", "One missed train. One shared journey.", "Two strangers, hopelessly in love."],
         title=None),
    dict(img="reel-assets/mustard-field.jpg", chapter="02  •  PUNJAB",
         captions=["But Simran is promised to another man.", "So Raj follows her to Punjab —", "not to fight her family,", "but to win them."],
         title=None),
    dict(img="reel-assets/wedding-scene.jpg", chapter="03  •  THE WEDDING",
         captions=["He wins over her mother, her sister,", "even the man she must marry.", "But he refuses to elope —", "he wants her father’s blessing."],
         title=None),
    dict(img="image-search/ddlj-mustard-field-raj-simran-scene-1.jpg", chapter="04  •  SACRIFICE",
         captions=["Through wedding songs and mustard fields,", "he proves real love", "is not possession.", "It is sacrifice."],
         title=None),
    dict(img="reel-assets/fathers-blessing.jpg", chapter="05  •  THE BLESSING",
         captions=["And when her father opens his arms:", "“Go, Simran, go… live your life.”", "An entire generation cried."],
         title="JAA, SIMRAN, JAA…"),
    dict(img="reel-assets/train-climax.jpg", chapter="THE LEGEND",
         captions=["Nearly three decades in one Mumbai cinema.", "A world record that still feels unreal.", "Some love stories never end.", "They become legend."],
         title="SOME LOVE STORIES\nNEVER END.", title_y=300),
]

PAUSE = 0.38
HEAD, TAIL = 0.7, 1.0


# ----------------------------------------------------------------------------
# Audio: load narration, assemble timeline, synthesize romantic score
# ----------------------------------------------------------------------------
def read_wav(path):
    with wave.open(path, "rb") as w:
        assert w.getframerate() == SR and w.getsampwidth() == 2 and w.getnchannels() == 1
        return np.frombuffer(w.readframes(w.getnframes()), dtype=np.int16).astype(np.float32) / 32768.0


def write_wav(path, stereo):
    pcm = (np.clip(stereo, -1, 1) * 32767).astype(np.int16)
    with wave.open(path, "wb") as w:
        w.setnchannels(2)
        w.setsampwidth(2)
        w.setframerate(SR)
        w.writeframes(pcm.tobytes())


def midi(n):
    return 440.0 * 2 ** ((n - 69) / 12)


def build_audio():
    clips = [read_wav(p) for p in sorted(glob.glob(os.path.join(A, "audio/wav/0*.wav")))]
    assert len(clips) == len(SCENES), (len(clips), len(SCENES))
    starts, t = [], HEAD
    parts = [np.zeros(int(HEAD * SR), np.float32)]
    for i, c in enumerate(clips):
        starts.append(t)
        parts.append(c)
        t += len(c) / SR
        if i < len(clips) - 1:
            parts.append(np.zeros(int(PAUSE * SR), np.float32))
            t += PAUSE
    parts.append(np.zeros(int(TAIL * SR), np.float32))
    voice = np.concatenate(parts)
    total = len(voice) / SR

    # ---- romantic cinematic score (original, synthesized) ----
    rng = np.random.default_rng(7)
    n = len(voice)
    music = np.zeros(n, np.float32)
    chords = [
        ([57, 60, 64, 71], 45),   # Am(add9)
        ([53, 57, 60, 64], 41),   # Fmaj7
        ([55, 59, 60, 64], 48),   # Cmaj7
        ([55, 59, 62, 67], 43),   # G6
    ]
    chord_len = 4.0
    t_axis = np.arange(n, dtype=np.float32) / SR

    def env_adsr(length, attack=1.2, release=1.6):
        e = np.ones(length, np.float32)
        a, r = int(attack * SR), int(release * SR)
        if a > 0:
            e[:a] = np.linspace(0, 1, a)
        if r > 0:
            e[-r:] = np.linspace(1, 0, r)
        return e

    for ci, start in enumerate(np.arange(0, total, chord_len)):
        notes, bass = chords[ci % len(chords)]
        i0, i1 = int(start * SR), min(n, int((start + chord_len + 1.6) * SR))
        length = i1 - i0
        if length <= 0:
            continue
        tt = np.arange(length, dtype=np.float32) / SR
        env = env_adsr(length)
        pad = np.zeros(length, np.float32)
        for note in notes:
            f = midi(note)
            pad += (np.sin(2 * np.pi * f * tt)
                    + 0.32 * np.sin(2 * np.pi * 2 * f * tt)
                    + 0.12 * np.sin(2 * np.pi * 3 * f * tt)) / len(notes)
        # warm bass root
        fb = midi(bass)
        pad += 0.5 * np.sin(2 * np.pi * fb * tt) * np.minimum(1, tt / 0.4)
        music[i0:i1] += 0.5 * pad * env

        # gentle piano-like arpeggio, two notes per second
        step = 0.5
        for k, onset in enumerate(np.arange(0, chord_len, step)):
            j0 = int((start + onset) * SR)
            if j0 >= n:
                break
            note = notes[(k + ci) % len(notes)] + 12
            f = midi(note)
            dur = 1.8
            ln = min(int(dur * SR), n - j0)
            if ln <= 0:
                continue
            tp = np.arange(ln, dtype=np.float32) / SR
            pluck = (np.sin(2 * np.pi * f * tp) + 0.4 * np.sin(2 * np.pi * 2 * f * tp)
                     + 0.15 * np.sin(2 * np.pi * 3 * f * tp)) * np.exp(-2.6 * tp)
            pluck *= np.minimum(1, tp / 0.015)
            music[j0:j0 + ln] += 0.20 * pluck

    # soft air / tape hiss
    air = rng.standard_normal(n).astype(np.float32)
    air = np.convolve(air, np.ones(64, np.float32) / 64, mode="same")
    music += 0.015 * air

    # ducking under narration
    env_v = np.abs(voice)
    sm = np.convolve(env_v, np.ones(int(0.08 * SR), np.float32) / int(0.08 * SR), mode="same")
    duck = 0.34 - 0.16 * np.clip(sm / 0.16, 0, 1)
    music *= duck

    stereo = np.stack([voice + music, voice + music * 0.96], axis=1)
    stereo *= 0.92 / max(1e-6, np.max(np.abs(stereo)))
    # gentle master fade in/out
    fi, fo = int(0.5 * SR), int(1.2 * SR)
    stereo[:fi] *= np.linspace(0, 1, fi)[:, None]
    stereo[-fo:] *= np.linspace(1, 0, fo)[:, None]
    write_wav(os.path.join(A, "mixed.wav"), stereo)
    return starts, [len(c) / SR for c in clips], total


# ----------------------------------------------------------------------------
# Visual helpers
# ----------------------------------------------------------------------------
def font(path, size):
    return ImageFont.truetype(path, size)


def cover(im, w=W, h=H, scale=1.0):
    iw, ih = im.size
    s = max(w / iw, h / ih) * scale
    nw, nh = int(math.ceil(iw * s)), int(math.ceil(ih * s))
    im = im.resize((nw, nh), Image.LANCZOS)
    x, y = (nw - w) // 2, (nh - h) // 2
    return im.crop((x, y, x + w, y + h))


def contain_on_blur(im, scale=1.0):
    """Landscape-friendly: sharp full image over a blurred, darkened background."""
    bg = cover(im, scale=1.15).filter(ImageFilter.GaussianBlur(46))
    bg = Image.eval(bg, lambda p: int(p * 0.45))
    iw, ih = im.size
    s = min(W / iw, H / ih) * scale
    nw, nh = int(iw * s), int(ih * s)
    fg = im.resize((nw, nh), Image.LANCZOS)
    canvas = bg.copy()
    canvas.paste(fg, ((W - nw) // 2, (H - nh) // 2))
    return canvas


def framed_poster(im, scale=1.0):
    """Show the whole poster at readable size, centred on a soft blurred backdrop."""
    bg = cover(im, scale=1.25).filter(ImageFilter.GaussianBlur(60))
    bg = Image.eval(bg, lambda p: int(p * 0.36))
    iw, ih = im.size
    nw_max = W * 0.84
    target_h = min(H * 0.60 * scale, nw_max * ih / iw)
    s = target_h / ih
    nw, nh = int(iw * s), int(ih * s)
    fg = im.resize((nw, nh), Image.LANCZOS)
    canvas = bg.copy()
    x, y = (W - nw) // 2, int(H * 0.225)
    # soft drop shadow
    sh = Image.new("RGBA", (nw + 60, nh + 60), (0, 0, 0, 0))
    ImageDraw.Draw(sh).rectangle([(30, 30), (30 + nw, 30 + nh)], fill=(0, 0, 0, 170))
    sh = sh.filter(ImageFilter.GaussianBlur(26))
    canvas.paste(sh, (x - 30, y - 30), sh)
    canvas.paste(fg, (x, y))
    d = ImageDraw.Draw(canvas)
    d.rectangle([(x, y), (x + nw - 1, y + nh - 1)], outline=GOLD, width=3)
    return canvas


def make_vignette():
    y, x = np.ogrid[:H, :W]
    d = np.sqrt(((x - W / 2) / (W * 0.62)) ** 2 + ((y - H / 2) / (H * 0.60)) ** 2)
    v = np.clip((d - 0.55) / 0.55, 0, 1) ** 1.6
    alpha = (v * 150).astype(np.uint8)
    layer = Image.new("RGB", (W, H), (8, 6, 4))
    layer.putalpha(Image.fromarray(alpha))
    return layer


def make_gradients():
    ta = np.zeros((H, W), np.uint8)
    ba = np.zeros((H, W), np.uint8)
    ta[:560] = np.linspace(190, 0, 560)[:, None]
    ba[1050:] = np.linspace(0, 225, H - 1050)[:, None]
    black = Image.new("RGB", (W, H), (5, 4, 3))
    g1 = black.copy(); g1.putalpha(Image.fromarray(ta))
    g2 = black.copy(); g2.putalpha(Image.fromarray(ba))
    return g1, g2


def text_center(draw, y, text, fnt, fill, spacing=10, stroke=0):
    lines = text.split("\n")
    heights = []
    for ln in lines:
        b = draw.textbbox((0, 0), ln, font=fnt, stroke_width=stroke)
        heights.append(b[3] - b[1])
    total = sum(heights) + spacing * (len(lines) - 1)
    cy = y - total // 2
    for ln, hh in zip(lines, heights):
        b = draw.textbbox((0, 0), ln, font=fnt, stroke_width=stroke)
        ww = b[2] - b[0]
        draw.text(((W - ww) / 2, cy), ln, font=fnt, fill=fill,
                  stroke_width=stroke, stroke_fill=(20, 14, 8))
        cy += hh + spacing


def text_width(draw, text, fnt):
    b = draw.textbbox((0, 0), text, font=fnt)
    return b[2] - b[0]


def wrap(draw, text, fnt, max_w):
    words, lines, cur = text.split(), [], ""
    for wd in words:
        trial = (cur + " " + wd).strip()
        if text_width(draw, trial, fnt) <= max_w:
            cur = trial
        else:
            if cur:
                lines.append(cur)
            cur = wd
    if cur:
        lines.append(cur)
    return lines


def build_static_overlay(scene):
    """Top brand, chapter label, title and metadata (constant for the scene)."""
    ov = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    d = ImageDraw.Draw(ov)
    f_brand = font(FONT_SANS_B, 27)
    f_chap = font(FONT_SANS_B, 30)
    f_title = font(FONT_SERIF, 84)
    f_meta = font(FONT_SANS, 32)

    brand = "C L O U D V A U L T   •   C I N E M A   S T O R I E S"
    d.text(((W - text_width(d, brand, f_brand)) / 2, 104), brand, font=f_brand, fill=GOLD)
    d.rectangle([(W / 2 - 70, 158), (W / 2 + 70, 162)], fill=GOLD)
    d.text(((W - text_width(d, scene["chapter"], f_chap)) / 2, 205), scene["chapter"],
           font=f_chap, fill=WHITE)

    if scene["title"]:
        text_center(d, scene.get("title_y", 500), scene["title"], f_title, WHITE, spacing=18, stroke=1)
    if scene["chapter"] == "THE FILM":
        meta = "MOVIE   •   HINDI   •   1995   •   U/A 13+"
        genres = "Comedy   •   Drama   •   Romance"
        region = "Netflix Global  +  Netflix India"
        my = scene.get("meta_y", 755)
        gap = 48 if scene.get("meta_tight") else 60
        text_center(d, my, meta, f_meta, GOLD, spacing=6)
        text_center(d, my + gap, genres, f_meta, WHITE, spacing=6)
        text_center(d, my + gap * 2 - 3, region, font(FONT_SANS, 28), (215, 210, 200), spacing=6)
    return ov


def build_caption_overlay(text, cy=1500):
    ov = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    d = ImageDraw.Draw(ov)
    f_cap = font(FONT_SANS_B, 50)
    lines = wrap(d, text, f_cap, W - 190)
    line_h = 66
    y = cy - (len(lines) - 1) * line_h / 2
    d.rectangle([(W / 2 - 52, y - 74), (W / 2 + 52, y - 70)], fill=GOLD)
    for ln in lines:
        ww = text_width(d, ln, f_cap)
        x = (W - ww) / 2
        d.text((x + 3, y + 4), ln, font=f_cap, fill=(0, 0, 0, 200))
        d.text((x, y), ln, font=f_cap, fill=WHITE)
        y += line_h
    f_tag = font(FONT_SANS, 26)
    tag = "DILWALE DULHANIA LE JAYENGE   •   1995   •   IMDb 8.5"
    d.text(((W - text_width(d, tag, f_tag)) / 2, 1760), tag, font=f_tag, fill=(222, 214, 196))
    if text.endswith("legend."):
        f_cta = font(FONT_SANS_B, 34)
        cta = "FOLLOW  FOR  MORE  TIMELESS  CINEMA"
        d.text(((W - text_width(d, cta, f_cta)) / 2, 1832), cta, font=f_cta, fill=GOLD)
    return ov


def main():
    starts, durs, total = build_audio()
    print(f"audio total: {total:.2f}s")
    assert total >= 55, total

    vignette = make_vignette()
    grad_top, grad_bot = make_gradients()
    grain_rng = np.random.default_rng(11)
    grains = []
    for _ in range(6):
        g = grain_rng.integers(0, 255, (H // 4, W // 4), dtype=np.uint8)
        g = np.repeat(np.repeat(g, 4, 0), 4, 1)[:H, :W]
        alpha = np.clip((g.astype(np.int16) - 128) * 0.16, -14, 14).astype(np.int16)
        rgba = np.zeros((H, W, 4), np.uint8)
        rgba[..., 0], rgba[..., 1], rgba[..., 2] = 250, 240, 220
        rgba[..., 3] = np.abs(alpha).astype(np.uint8)
        grains.append(Image.fromarray(rgba, "RGBA"))

    scenes = []
    for sc in SCENES:
        im = Image.open(os.path.join(ROOT, sc["img"])).convert("RGB")
        vertical = im.size[1] > im.size[0] * 1.15
        scenes.append(dict(sc, base=im, vertical=vertical,
                           static=build_static_overlay(sc),
                           caps=[build_caption_overlay(c, sc.get("caption_y", 1500)) for c in sc["captions"]]))

    def render_base(sc, p):
        zoom = 1.0 + (0.085 if sc["vertical"] else 0.0) * p
        if sc.get("style") == "poster":
            frame = framed_poster(sc["base"], scale=1.0 + 0.02 * p)
        elif sc["vertical"]:
            frame = cover(sc["base"], scale=zoom)
        else:
            frame = contain_on_blur(sc["base"], scale=1.0 + 0.06 * p)
        frame = frame.convert("RGBA")
        frame.alpha_composite(grad_top)
        frame.alpha_composite(grad_bot)
        frame.alpha_composite(vignette)
        frame.alpha_composite(sc["static"])
        return frame

    # last frame of each scene, used for soft crossfades
    end_frames = [render_base(sc, 1.0) for sc in scenes]

    ff = imageio_ffmpeg.get_ffmpeg_exe()
    out_path = os.path.join(OUT, "DDLJ_LoveStory_Reel_9x16.mp4")
    cmd = [ff, "-y", "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", f"{W}x{H}",
           "-r", str(FPS), "-i", "-", "-i", os.path.join(A, "mixed.wav"),
           "-c:v", "libx264", "-preset", "medium", "-crf", "19", "-pix_fmt", "yuv420p",
           "-c:a", "aac", "-b:a", "192k", "-shortest", "-movflags", "+faststart", out_path]
    proc = subprocess.Popen(cmd, stdin=subprocess.PIPE)

    n_frames = int(total * FPS)
    fade = 0.45
    for fi in range(n_frames):
        t = fi / FPS
        # find scene
        si = len(SCENES) - 1
        for i in range(len(SCENES)):
            end = starts[i] + durs[i] + (PAUSE if i < len(SCENES) - 1 else TAIL)
            if t < end:
                si = i
                break
        sc = scenes[si]
        local = t - starts[si]
        p = min(1.0, max(0.0, local / (durs[si] + 0.001)))

        frame = render_base(sc, p)
        if local < fade and si > 0:
            frame = Image.blend(end_frames[si - 1], frame, min(1.0, local / fade))

        cap_i = min(len(sc["caps"]) - 1, int(p * len(sc["caps"])))
        frame.alpha_composite(sc["caps"][cap_i])

        # animated film grain
        frame.alpha_composite(grains[fi % len(grains)])

        # progress bar
        d = ImageDraw.Draw(frame)
        d.rectangle([(0, H - 12), (W, H)], fill=(30, 26, 20, 255))
        d.rectangle([(0, H - 12), (int(W * t / total), H)], fill=GOLD + (255,))

        # fades
        if t < 0.6:
            frame = Image.blend(Image.new("RGBA", (W, H), (4, 3, 2, 255)), frame, t / 0.6)
        if t > total - 0.9:
            frame = Image.blend(Image.new("RGBA", (W, H), (4, 3, 2, 255)), frame,
                                max(0.0, (total - t) / 0.9))
        proc.stdin.write(np.asarray(frame.convert("RGB"), dtype=np.uint8).tobytes())
        if fi % 300 == 0:
            print(f"frame {fi}/{n_frames}")
    proc.stdin.close()
    proc.wait()
    print("wrote", out_path)


if __name__ == "__main__":
    main()