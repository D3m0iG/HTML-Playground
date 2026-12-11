"""Generate sprites with the local ComfyUI (SDXL) and key out the black background.
Usage: python tools/gen.py [name ...]   (no names = all jobs)
"""
import json, sys, time, io, urllib.request, urllib.parse, pathlib
from PIL import Image, ImageChops

HOST = "http://127.0.0.1:8188"
OUT = pathlib.Path(__file__).resolve().parent.parent / "assets"
STYLE = "flat vector neon game art, clean geometric shapes, glowing outlines, vivid cyan and magenta"
NEG = "white background, body, arms, legs, text, watermark, logo, signature, photo, realistic, 3d render, blurry, noisy, people, face, cluttered"
BLACK = ", isolated, centered, solid pure black background"

# name: (prompt, width, height, seed, transparent, output size)
JOBS = {
    "player": ("app icon of a single perfectly square robot head, thick glowing square frame, one wide horizontal visor eye strip, small chevron mouth, no body, no limbs, front view, symmetrical, simple emblem, " + STYLE + BLACK, 1024, 1024, 11, True, 256),
    "crystal": ("a single glowing neon crystal shard cluster, " + STYLE + BLACK, 1024, 1024, 22, True, 256),
    "portal": ("a single tall glowing oval energy ring portal, hollow center, " + STYLE + BLACK, 768, 1344, 33, True, 384),
    "bg": ("abstract futuristic night skyline of geometric towers and triangles, dark navy and purple, subtle glow, wide panoramic game background, minimal, " + STYLE, 1344, 768, 44, False, 0),
    "player2": ("app icon of a single perfectly square cyclops monster head, thick glowing square frame, one big round eye, zigzag teeth, no body, no limbs, front view, symmetrical, simple emblem, flat vector neon game art, clean geometric shapes, glowing outlines, vivid lime green and yellow" + BLACK, 1024, 1024, 101, True, 256),
    "player3": ("app icon of a single perfectly square owl head, thick glowing square frame, two large round eyes, small triangular beak, no body, no limbs, front view, symmetrical, simple emblem, flat vector neon game art, clean geometric shapes, glowing outlines, vivid orange and gold" + BLACK, 1024, 1024, 102, True, 256),
    "player4": ("app icon of a single perfectly square ghost mask, thick glowing square frame, two hollow diamond eyes, stitched mouth, no body, no limbs, front view, symmetrical, simple emblem, flat vector neon game art, clean geometric shapes, glowing outlines, vivid violet and white" + BLACK, 1024, 1024, 103, True, 256),
    "bg2": ("vast crystal cavern with huge geometric stalactites and floating shards, dark teal and emerald green, subtle glow, wide panoramic game background, minimal, flat vector neon game art, clean geometric shapes", 1344, 768, 201, False, 0),
    "bg3": ("deep space with floating geometric islands and a giant ringed planet, dark crimson and orange, subtle glow, wide panoramic game background, minimal, flat vector neon game art, clean geometric shapes", 1344, 768, 202, False, 0),
    "player5": ("app icon of a single perfectly square fox head with two pointed ears and narrow eyes, thick glowing square frame, no body, no limbs, front view, symmetrical, simple emblem, flat vector neon game art, clean geometric shapes, glowing outlines, vivid red and pink" + BLACK, 1024, 1024, 105, True, 256),
    "player6": ("app icon of a single perfectly square alien head with three round eyes and a tiny mouth, thick glowing square frame, no body, no limbs, front view, symmetrical, simple emblem, flat vector neon game art, clean geometric shapes, glowing outlines, vivid teal and purple" + BLACK, 1024, 1024, 106, True, 256),
    "player7": ("app icon of a single perfectly square knight helmet with a horizontal visor slit, thick glowing square frame, no body, no limbs, front view, symmetrical, simple emblem, flat vector neon game art, clean geometric shapes, glowing outlines, vivid electric blue and silver" + BLACK, 1024, 1024, 107, True, 256),
    "player8": ("app icon of a single perfectly square dragon head with two small horns and slanted eyes, thick glowing square frame, no body, no limbs, front view, symmetrical, simple emblem, flat vector neon game art, clean geometric shapes, glowing outlines, vivid crimson and gold" + BLACK, 1024, 1024, 108, True, 256),
    "ball": ("a single perfectly round gear wheel ring emblem, circular, hollow dark center, flat vector neon game art, clean geometric shapes, glowing outlines, white and cyan" + BLACK, 1024, 1024, 302, True, 256),
    "bg4": ("giant clockwork factory hall with huge geometric gears and pipes, dark amber and bronze, subtle glow, wide panoramic game background, minimal, flat vector neon game art, clean geometric shapes", 1344, 768, 204, False, 0),
    "bg5": ("inside an endless tall tower shaft with geometric balconies and light beams, dark blue and icy white, subtle glow, wide panoramic game background, minimal, flat vector neon game art, clean geometric shapes", 1344, 768, 205, False, 0),
    "bg6": ("geometric storm clouds with angular lightning bolts over a dark sea, dark indigo and electric magenta, subtle glow, wide panoramic game background, minimal, flat vector neon game art, clean geometric shapes", 1344, 768, 206, False, 0),
}


def post(path, data):
    req = urllib.request.Request(HOST + path, json.dumps(data).encode(), {"Content-Type": "application/json"})
    return json.load(urllib.request.urlopen(req))


def workflow(prompt, w, h, seed, name):
    return {
        "1": {"class_type": "CheckpointLoaderSimple", "inputs": {"ckpt_name": "sd_xl_base_1.0.safetensors"}},
        "2": {"class_type": "CLIPTextEncode", "inputs": {"text": prompt, "clip": ["1", 1]}},
        "3": {"class_type": "CLIPTextEncode", "inputs": {"text": NEG, "clip": ["1", 1]}},
        "4": {"class_type": "EmptyLatentImage", "inputs": {"width": w, "height": h, "batch_size": 1}},
        "5": {"class_type": "KSampler", "inputs": {"model": ["1", 0], "positive": ["2", 0], "negative": ["3", 0],
              "latent_image": ["4", 0], "seed": seed, "steps": 28, "cfg": 7.0,
              "sampler_name": "dpmpp_2m", "scheduler": "karras", "denoise": 1.0}},
        "6": {"class_type": "VAEDecode", "inputs": {"samples": ["5", 0], "vae": ["1", 2]}},
        "7": {"class_type": "SaveImage", "inputs": {"images": ["6", 0], "filename_prefix": "dashgame/" + name}},
    }


def key_black(img):
    """Alpha = brightest channel, colour un-premultiplied: keeps neon glow, drops black."""
    img = img.convert("RGB")
    r, g, b = img.split()
    a = ImageChops.lighter(ImageChops.lighter(r, g), b)
    a = a.point(lambda v: 0 if v < 48 else min(255, int((v - 48) * 2)))  # shortcut: fixed threshold, tune per asset if halos show
    out = Image.merge("RGBA", (r, g, b, a))
    box = a.getbbox()
    return out.crop(box) if box else out


def run(name):
    prompt, w, h, seed, transparent, size = JOBS[name]
    t0 = time.time()
    pid = post("/prompt", {"prompt": workflow(prompt, w, h, seed, name)})["prompt_id"]
    while True:
        hist = json.load(urllib.request.urlopen(f"{HOST}/history/{pid}"))
        if pid in hist:
            break
        time.sleep(2)
    entry = hist[pid]
    if entry.get("status", {}).get("status_str") == "error":
        raise SystemExit(f"{name}: ComfyUI error: {json.dumps(entry['status'])[:800]}")
    info = entry["outputs"]["7"]["images"][0]
    raw = urllib.request.urlopen(f"{HOST}/view?" + urllib.parse.urlencode(info)).read()
    img = Image.open(io.BytesIO(raw))
    if transparent:
        img = key_black(img)
        img.thumbnail((size, size), Image.LANCZOS)
    OUT.mkdir(exist_ok=True)
    if transparent:
        img.save(OUT / f"{name}.png")
    else:   # backgrounds as JPEG: about 10x smaller than PNG
        img.convert("RGB").save(OUT / f"{name}.jpg", quality=86)
    print(f"{name}: {img.size} em {time.time() - t0:.0f}s")


if __name__ == "__main__":
    for n in sys.argv[1:] or JOBS:
        run(n)
