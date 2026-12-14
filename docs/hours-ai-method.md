# Hours ink stills: the local AI method

This file records how the AI ink stills in `public/lab/hours-character-ai/` were made, on 2026-12-14.
`docs/theme-workflow.md` is not on `main` yet. Move this section into it when it lands.

The owner approved local AI for the Hours theme only (2026-12-14, item 15). A hand-drawn version of
the same character is on the branch `theme/hours-character`. The owner picks one.

## Stack

All files stay outside the repo. Do not commit a model or LoRA file.

| Part | Where | Notes |
|---|---|---|
| ComfyUI (GPL-3.0) | `~/Code/vendor/ComfyUI`, venv `~/comfy-venv` | PyTorch nightly with MPS. Server on 127.0.0.1:8188 only |
| Illustrious XL v2.0 (CreativeML OpenRAIL-M) | `models/checkpoints/` | From Hugging Face, no login |
| Sumi-e Ink Wash Style (public-domain trained) by Tsumugi_Lab, civitai 3057577 | `models/loras/` | SHA256 `1B809553292B44074D1D914620F19EC0FE6F748D368F4C0B60F132C352D549A4`, checked |

No ControlNet, IP-Adapter, custom node, account or hosted service was used.
The helper scripts are in `~/Code/vendor/hours-ai-work/scripts/` (local, not in the repo).

## Pipeline

The owner's photo is a head-and-shoulders shot, so img2img on the photo alone cannot give a full body.
Each still goes through these steps:

1. Build a pose init image (`make_init.py`). Paste the head from `public/profile-cutout.webp`, in greyscale,
   onto a rough figure on paper: a white t-shirt, indigo jeans, grey arms. Draw the desk, chair and ground
   as flat shapes.
2. Body pass: img2img on the init image. This gives the pose and the ink style. The face it draws is a
   generic cartoon.
3. Head portrait pass, once for all three poses: img2img on the greyscale photo head at 1024x1216.
   At this size the model keeps the likeness.
4. Harmonize pass: paste the inked head on the body render (`swaphead.py`), then img2img the whole image.
   This turns the body into dry-brush strokes and puts the indigo wash on the jeans.
5. Face detail pass (`detail.py`): paste the inked head again, crop a square round the head, upscale it to
   1024, img2img it, and paste it back with a feathered mask. This joins the head to the body.
6. Light cleanup by hand (`finish.py`): crop to the figure, set the paper to `#f1ebdf`, flatten the
   faint paper speckle, and save as WebP at quality 82.

## Settings that worked best

Sampler `euler_ancestral`, scheduler `normal`, 24 steps, CFG 6 for every pass.

| Pass | Size | Denoise | LoRA weight | Seed |
|---|---|---|---|---|
| Body (step 2) | 896x1152 | 0.72 | 0.7 | 404 |
| Head portrait (step 3) | 1024x1216 | 0.45 | 0.7 | 505 |
| Harmonize (step 4) | 896x1152 | 0.5 | 0.95 | 808 (fall, land), 909 (desk) |
| Face detail (step 5) | 1024 crop | 0.4 | 0.7 | same as step 4 |

Positive prompt (the framing term is `full body`, or `portrait, close-up, head and shoulders` in steps 3 and 5):

```
sumi-e, ink wash painting, traditional media, bold black brushwork, (dry brush strokes:1.3),
rough brush texture, monochrome, greyscale, on warm off-white paper, 1boy, solo, full body,
south asian man, short beard, goatee, mustache, (wide smile, open mouth, teeth:1.2),
short black hair, fade haircut, spiky comb-over hair, white t-shirt, blue jeans,
indigo wash on jeans, <pose>, simple background, masterpiece, best quality
```

Pose terms:

- Desk: `sitting on a chair at a desk with a laptop, morning, side view`
- Fall: `falling through the air, arms raised, legs bent, dynamic pose, wind in hair`
- Land: `landing in a crouch on the ground, knees bent, hand touching the ground`

Negative prompt:

```
holding, paintbrush, brush, holding object, color, colorful, brown, wood, orange, skin color,
blush, flat color, vector, clean lineart, chibi, photo, photorealistic, 3d, red, green, yellow,
text, signature, watermark, extra limbs, extra fingers, bad hands, deformed, blurry, lowres,
worst quality, female, long hair, frame, border
```

## Time

On an Apple M4 with 16 GB, one pass at 896x1152 and 24 steps takes about 150 to 160 seconds
(about 5.3 seconds a step). A pass at 1024x1216 takes about 190 seconds. The first pass after a start
takes about 210 seconds, because the model loads.

One finished still takes three passes (body, harmonize, face detail), about 8 minutes. The head
portrait pass is shared. In total, 39 renders were made for this set, about 1 hour 45 minutes of
render time.

## What worked and what failed

Worked:

- A greyscale head and grey arms in the init image. With skin colour in the init, the model painted
  a coloured anime figure.
- The head portrait pass at full size. It kept the beard, the smile and the hair line of the photo.
- The harmonize pass at LoRA 0.95. At 0.6 the body stayed a flat cartoon. At 0.95 it became dry-brush ink.

Failed:

- img2img of the full figure at denoise 0.6. The result kept the flat init shapes and had no ink texture.
- `black ink brush` in the prompt. The model drew a paintbrush in the figure's hand. The fix was
  `bold black brushwork` and `paintbrush, holding` in the negative prompt.
- Weighted colour terms in the negative prompt, `(color, brown, red:1.3)`. They gave the whole image a
  cyan cast.
- A second full-image pass to restore the face, at denoise 0.25 to 0.5. At 896x1152 the face is about
  100 pixels wide. The model drew wide eyes and a stretched mouth. The face detail crop fixed this.
- `ink splatter` in the prompt. It added red-brown dots.

## Limits

- The three stills share one head, from one photo, at one angle and with one expression. The head
  does not turn with the pose.
- The head reads as a painted portrait on a looser brush body. The big head is closer to caricature
  than to the reference's even silhouette.
- The landing is a wide squat with an arm out. The hand does not touch the ground.
- There is no neck line in the fall pose. The head sits between the raised arms.
