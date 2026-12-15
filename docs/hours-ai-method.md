# Hours ink silhouettes: the local AI method

This file records how the AI ink stills in `public/lab/hours-character-ai/` were made, on 2026-12-14.
`docs/theme-workflow.md` is not on `main` yet. Move this section into it when it lands.

The owner approved local AI for the Hours theme only (2026-12-14, item 15). A hand-drawn version of
the same character is on the branch `theme/hours-character`. The owner picks one.

## History

The first pass pasted an inked photo head on a sketched body. The owner rejected it as hideous on
2026-12-14: the detailed face did not belong on the sketch body. This second pass draws no face at all.
It follows the language of the reference reel (instagram.com/reel/DgxhyCZIc4C): a near-solid black
silhouette, small in a large ink composition on warm paper.

## Stack

All files stay outside the repo. Do not commit a model or LoRA file.

| Part | Where | Notes |
|---|---|---|
| ComfyUI (GPL-3.0) | `~/Code/vendor/ComfyUI`, venv `~/comfy-venv` | PyTorch nightly with MPS. Server on 127.0.0.1:8188 only |
| Illustrious XL v2.0 (CreativeML OpenRAIL-M) | `models/checkpoints/` | From Hugging Face, no login |
| Sumi-e Ink Wash Style (public-domain trained) by Tsumugi_Lab, civitai 3057577 | `models/loras/` | SHA256 `1B809553292B44074D1D914620F19EC0FE6F748D368F4C0B60F132C352D549A4`, checked |

No ControlNet, IP-Adapter, custom node, face pass, account or hosted service was used.
The helper scripts are in `~/Code/vendor/hours-ai-work/scripts/` (local, not in the repo).

## Pipeline

1. Draw a rough pose sketch in code (`make_sil.py`). It has a solid black figure with a profile head,
   spiky hair and a beard wedge, plus the scene in a few strokes: a desk and window, sky streaks, or a
   dark sky over a wash ground. No photo pixels go into the sketch.
2. Run img2img on the sketch at high denoise (`run2.py`). The sketch only fixes the pose and the layout.
   The text prompt describes the hair, the beard and the build from the owner's photo.
3. Render 8 candidates per pose. Reject any with a face drawing, extra limbs, held objects or text.
   Pick 2 per pose.
4. Light cleanup by hand (`tone.py`): map the paper to `#f1ebdf` with a per-channel gain. Do not crop:
   the empty paper is part of the composition. Save as WebP at quality 80.

## Settings that worked best

768x1344, sampler `euler_ancestral`, scheduler `normal`, 24 steps, CFG 6.5, LoRA weight 0.9
(model and clip), denoise 0.74 or 0.8.

| Pose | Chosen | Second pick |
|---|---|---|
| Desk | seed 107, denoise 0.8 | seed 102, denoise 0.74 |
| Fall | seed 106, denoise 0.8 | seed 105, denoise 0.8 |
| Land | seed 108, denoise 0.8 | seed 102, denoise 0.74 |

Positive prompt, scene terms first:

```
<scene>, sumi-e, ink wash painting, traditional media, minimalist,
(solid black silhouette of a man:1.3), backlit, figure entirely black, no facial features,
side profile, (spiky hair:1.2), short undercut, spiky comb-over on top, faded sides,
short beard along the jaw, slim build, black t-shirt and black jeans, small figure,
vast negative space, (sweeping bold dry brush strokes:1.2), expressive black ink brushwork,
warm off-white paper, monochrome, masterpiece, best quality
```

Scene terms:

- Desk: `sitting on a chair at a desk, working on a laptop, morning, window drawn in a few brush strokes, desk drawn in one bold stroke`
- Fall: `falling through open sky, arms flung up, legs bent, body tilted, golden hour, long thin sweeping ink streaks across the sky, wind`
- Land: `(superhero landing:1.2), crouching, one knee on the ground, one hand on the ground, head turned in profile, night, dark ink wash sky, ink wash ground, horizon`

Negative prompt:

```
paintbrush, brush, bowl cut, bangs, hair over eyes, sitting on ground, blue, denim color,
long hair, messy hair, ponytail, holding, holding object, weapon, calligraphy,
chinese characters, kanji, seal, red stamp, face, eyes, mouth, detailed face,
facial features, white face, skin, color, colorful, red, orange, yellow, text, signature,
watermark, seal, stamp, letters, extra limbs, extra arms, extra legs, bad hands, deformed,
multiple people, 2boys, frame, border, photo, 3d, lowres, worst quality, blurry, anime,
chibi, vector, flat color, clean lineart, punk, mohawk
```

## Time

On an Apple M4 with 16 GB, one 768x1344 render takes about 145 to 155 seconds. This pass made
40 renders: 16 to tune the prompt and 24 candidates. That is about 1 hour 40 minutes of render time.

## What worked and what failed

Worked:

- img2img of a solid black sketch at denoise 0.74 to 0.8. The figure stays a silhouette with no face,
  and the pose holds.
- `(solid black silhouette of a man:1.3)`, `backlit` and `black t-shirt and black jeans`. Without them
  the model drew a face and blue jeans.
- Profile heads in the sketch with spikes on top. The hair and the beard tip read in silhouette.

Failed:

- Pure txt2img. The figures were anime men in colour, with no silhouette and random poses.
- Denoise 0.85. The figures grew long hair and held objects such as nets and fans, and the model
  added calligraphy and red seals.
- Thick grey bars in the sketch for wind. The model drew them as paintbrushes. Thin curved strokes fixed it.
- `clean plain paper background` and negatives for paper texture. The result was flat clip art with no
  brush feel.

## Limits

- The set is black ink only. The indigo jeans wash was not tried in this pass, so that the figure stays
  one solid shape.

- The scene strokes follow the sketch closely. The desk and window are stiff and even, not the loose
  sweeping masses of the reference.
- The hair reads as a spiky crown, more cartoon than the owner's real comb-over. The beard shows only
  as a small point at the chin.
- The night sky is a light grey wash, not dark. Prompts for a dark sky did not override the sketch.
- The fall figure faces front. The desk and land figures are in profile.
