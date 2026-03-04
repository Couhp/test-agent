#!/usr/bin/env node
// ---------------------------------------------------------------------------
// tools/gen-image.js — AI Image Generator for Turnip Land
//
// Generates ONE image per call.  The caller (agent/developer) decides the
// filename and what to generate via CLI flags.
//
// USAGE:
//   node tools/gen-image.js --name <filename> --brief "description"
//                           [--type icon|background|character]
//                           [--ar   1:1|3:4|4:3|16:9]
//                           [--out  subdirectory]
//                           [--style "one-time art style override"]
//                           [--force]
//
// EXAMPLES:
//   node tools/gen-image.js --name barn --brief "red wooden barn with hay bale" --type icon
//   node tools/gen-image.js --name ui_panel --brief "vine border parchment panel" --type background --ar 4:3
//   node tools/gen-image.js --name hero --brief "cheerful farmer holding a hoe" --type character
//   node tools/gen-image.js --name shop_bg --brief "cosy shop interior" --force  # overwrite
//
// ART STYLE:
//   Configured once in tools/art-style.json.
//   If the file does not exist the tool asks interactively and saves the answer.
//   Override for a single run without changing config: --style "..."
//
// OUTPUT (defaults, override with --out):
//   icon       → public/thumbnails/<name>.png
//   background → public/images/<name>.png
//   character  → public/images/<name>.png
//
// OUTPUT:
//   icons      → public/thumbnails/{id}.png   (served at /thumbnails/{id}.png)
//   background → public/images/{id}.png       (served at /images/{id}.png)
//   character  → public/images/{id}.png       (served at /images/{id}.png)
//
// SETUP:
//   Set GEMINI_API_KEY in .env (see .env.example)
// ---------------------------------------------------------------------------

import fs   from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT      = path.resolve(__dirname, '..');

// ---------------------------------------------------------------------------
// Load .env
// ---------------------------------------------------------------------------
function loadEnv() {
  const envPath = path.join(ROOT, '.env');
  if (!fs.existsSync(envPath)) {
    console.error('[Error] .env not found. Set GEMINI_API_KEY.');
    process.exit(1);
  }
  for (const line of fs.readFileSync(envPath, 'utf-8').split('\n')) {
    const t = line.trim();
    if (!t || t.startsWith('#')) continue;
    const eq = t.indexOf('=');
    if (eq === -1) continue;
    const k = t.slice(0, eq).trim();
    const v = t.slice(eq + 1).trim().replace(/^["']|["']$/g, '');
    process.env[k] = v;
  }
}

// ===========================================================================
// ASSET REGISTRY
// Each entry: { name, brief, aspectRatio }
// `brief` is a concise human description — the prompt agent expands it.
// ===========================================================================

// ---------------------------------------------------------------------------
// ICONS  (public/thumbnails/{id}.png)
// Prompt agent context: front-facing view, grass tile bg, cute cartoon 3D
// ---------------------------------------------------------------------------
const ICONS = {
  turnip_field: {
    name: 'Turnip Field',
    brief: 'A small raised farm planting bed with 6 round purple turnips with curly green leafy tops poking out of dark rich soil, low wooden plank border.',
    aspectRatio: '1:1',
  },
  carrot_field: {
    name: 'Carrot Field',
    brief: 'A small raised farm planting bed with 6 bright orange carrots with bushy feathery green tops sticking out of brown soil, low wooden plank border.',
    aspectRatio: '1:1',
  },
  barn: {
    name: 'Barn',
    brief: 'Classic red wooden barn, large double doors with white X-cross planks, steep triangular roof with a yellow weathervane rooster on the peak, one hay bale beside the door.',
    aspectRatio: '1:1',
  },
  chicken_coop: {
    name: 'Chicken Coop',
    brief: 'Small wooden chicken coop with a peaked shingled roof, tiny round window, wire mesh pen at the front, two fluffy white chickens with red combs standing outside.',
    aspectRatio: '1:1',
  },
  well: {
    name: 'Well',
    brief: 'Stone water well, mossy brick cylinder, slanted wooden roof with curved shingles, wooden crossbar with a hanging rope and metal bucket, shimmering blue water visible inside.',
    aspectRatio: '1:1',
  },
  silo: {
    name: 'Silo',
    brief: 'Tall round grain silo, corrugated silver metal body with horizontal ring bands, domed metal cap, a small ladder on the front face, golden wheat stalks leaning at the base.',
    aspectRatio: '1:1',
  },
  bird_house: {
    name: 'Bird House',
    brief: 'Wooden bird house on a thick post, triangular roof, round entrance hole with a perch stick, two tiny bluebirds with orange bellies perched on the sides, warm honey-brown wood.',
    aspectRatio: '1:1',
  },
};

// ---------------------------------------------------------------------------
// BACKGROUNDS  (public/images/{id}.png)
// Prompt agent context: top-down 2D, Stardew Valley / Animal Crossing style
// ---------------------------------------------------------------------------
const BACKGROUNDS = {
  bird_house_popup_bg: {
    name: 'Bird House Popup Background',
    brief: 'Decorative UI panel background. Rustic weathered wood plank texture filling the frame, warm honey-brown tones. Thin twig-and-leaf border with two small cartoon bluebirds in the corners and scattered feathers. Centre area clear for UI content.',
    aspectRatio: '3:4',
  },
  bird_house_fulfill_btn: {
    name: 'Bird House Fulfill Button',
    brief: 'Wide rectangular UI button texture. Carved wooden plank, rounded corners, honey-brown wood grain, chiseled inner bevel border, soft warm highlight on top edge, slight shadow on bottom. No text, no icons.',
    aspectRatio: '16:9',
  },
  world_bg: {
    name: 'Farm World Background',
    brief: 'Top-down farm world map. Centre 55%: flat plowed dark loamy soil, subtle furrows, NO grid lines or checkerboard. Ring ~8%: sandy dirt path with a rustic post-and-rail fence and a gate at the bottom centre. Outer meadow ~37%: lush green grass with wildflowers (dandelions, daisies, clover). Far edges: dense forest with round dark-green canopies. Soft warm midday sunlight from top-right.',
    aspectRatio: '1:1',
  },
  ui_popup_panel: {
    name: 'UI Popup Panel',
    brief: 'A rectangular UI dialog panel. Background: clean cream-white parchment with very subtle warm paper texture. Border: a lush decorative frame of hand-painted green tree vines with broad leaves, small curling tendrils, and a few tiny white flowers winding all the way around the four edges. Corners are thicker vine clusters. The interior center area is completely empty and clear — solid flat cream-white. Soft outer drop-shadow. NO text, NO characters, NO icons inside.',
    aspectRatio: '4:3',
  },
  ui_confirm_btn: {
    name: 'UI Confirm Button',
    brief: 'A single wide rounded-rectangle game button. Smooth soft gradient fill from bright lime-green (#7ec850) at the top to rich forest-green (#2e7d32) at the bottom. Subtle inner highlight stripe along the top edge. Thin dark-green border outline. Gentle outer glow. Clean beveled pressed-look corners. Sharp and crisp — no noise, no text, no icons, no extra elements. Fill the entire frame.',
    aspectRatio: '16:9',
  },
};

// ---------------------------------------------------------------------------
// CHARACTERS  (public/images/{id}.png)
// Prompt agent context: cute 2D game sprite, full body, front-facing
// ---------------------------------------------------------------------------
const CHARACTERS = {
  farmer: {
    name: 'Farmer',
    brief: 'Cheerful young farmer, faded denim overalls, plain white shirt, dirty brown work boots, wide-brim straw hat, freckled face, big round eyes, holding a small wooden hoe.',
    aspectRatio: '3:4',
  },
  merchant: {
    name: 'Merchant',
    brief: 'Round jolly merchant, forest-green vest over a cream shirt, brown trousers, wide leather belt with a gold buckle, small round spectacles, flat cap, holding a coin pouch.',
    aspectRatio: '3:4',
  },
};

// ---------------------------------------------------------------------------
// Combined registry
// ---------------------------------------------------------------------------
const ALL_ASSETS = {
  ...Object.fromEntries(Object.entries(ICONS).map(      ([id, v]) => [id, { ...v, type: 'icon',       outDir: 'thumbnails' }])),
  ...Object.fromEntries(Object.entries(BACKGROUNDS).map(([id, v]) => [id, { ...v, type: 'background', outDir: 'images'     }])),
  ...Object.fromEntries(Object.entries(CHARACTERS).map( ([id, v]) => [id, { ...v, type: 'character',  outDir: 'images'     }])),
};

// ===========================================================================
// Gemini API helpers
// ===========================================================================
const GEMINI_TEXT_MODEL  = 'gemini-2.5-flash';         // prompt agent
const GEMINI_IMAGE_MODEL = 'gemini-2.5-flash-image';   // image generation
const GEMINI_BASE  = 'https://generativelanguage.googleapis.com/v1beta/models';

// ---------------------------------------------------------------------------
// Type-specific system instructions for the prompt agent
// ---------------------------------------------------------------------------
const TYPE_CONTEXT = {
  icon: `You are an expert game-art prompt engineer for a cute 2D farm simulation game.
Generate image prompts for BUILDING ICONS with these strict rules:
- Front-facing view only (straight-on, no isometric/3D angle)
- Cute cartoon 3D render style, soft cel-shading, thick outlines
- Vibrant saturated colours, cheerful farm aesthetic
- Background: a single flat grass tile — lush green with subtle grass texture filling the entire square
- Subject centred, slightly bottom-anchored on the grass
- Square 1:1 composition, no text, no watermark, no UI elements`,

  background: `You are an expert game-art prompt engineer for a 2D farm simulation game.
Generate image prompts for SCENE BACKGROUNDS / UI PANELS with these rules:
- Art style: Stardew Valley / Animal Crossing — painterly, soft outlines, rich warm palette
- Lush greens, earthy browns, golden yellows
- No UI elements, no text, no characters, no watermarks (unless the brief explicitly requires them as part of the art, e.g. a button texture)
- Fill the full frame`,

  character: `You are an expert game-art prompt engineer for a cute 2D farm simulation game.
Generate image prompts for CHARACTER SPRITES with these rules:
- Full body, front-facing, neutral idle pose
- Cute cartoon style, thick black outlines
- Flat colour shading with soft highlights
- White background, no text, no watermark`,
};

// ---------------------------------------------------------------------------
// Phase 1: Prompt Agent — ask Gemini text to write the image prompt
// ---------------------------------------------------------------------------
async function generatePrompt(asset, apiKey) {
  const systemInstruction = TYPE_CONTEXT[asset.type];
  const userMessage =
    `Asset name: "${asset.name}"\n` +
    `Brief description: ${asset.brief}\n` +
    `Target aspect ratio: ${asset.aspectRatio}\n\n` +
    `Write a single, detailed image-generation prompt for this asset. ` +
    `Return ONLY the prompt text — no explanations, no markdown, no quotes.`;

  const res = await fetch(`${GEMINI_BASE}/${GEMINI_TEXT_MODEL}:generateContent?key=${apiKey}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      system_instruction: { parts: [{ text: systemInstruction }] },
      contents: [{ role: 'user', parts: [{ text: userMessage }] }],
      generationConfig: { temperature: 0.7, maxOutputTokens: 512 },
    }),
  });

  if (!res.ok) throw new Error(`Prompt API ${res.status}: ${await res.text()}`);
  const data = await res.json();
  const text = data?.candidates?.[0]?.content?.parts?.[0]?.text?.trim();
  if (!text) throw new Error('Prompt agent returned no text');
  return text;
}

// ---------------------------------------------------------------------------
// Phase 2: Image Gen — render the image from the generated prompt
// ---------------------------------------------------------------------------
const ASPECT_HINT = {
  '1:1':  'square 1:1 aspect ratio',
  '3:4':  'portrait 3:4 aspect ratio',
  '16:9': 'landscape 16:9 aspect ratio',
};

async function generateImage(prompt, aspectRatio, apiKey) {
  const aspectHint = ASPECT_HINT[aspectRatio] ?? aspectRatio;
  const fullPrompt = `${prompt}. Output image in ${aspectHint}.`;

  const res = await fetch(`${GEMINI_BASE}/${GEMINI_IMAGE_MODEL}:generateContent?key=${apiKey}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      contents: [{ parts: [{ text: fullPrompt }] }],
      generationConfig: {
        responseModalities: ['IMAGE', 'TEXT'],
      },
    }),
  });

  if (!res.ok) throw new Error(`Image API ${res.status}: ${await res.text()}`);
  const data    = await res.json();
  const parts   = data?.candidates?.[0]?.content?.parts ?? [];
  const imgPart = parts.find(p => p.inlineData);
  if (!imgPart) throw new Error('No image data in response');
  return Buffer.from(imgPart.inlineData.data, 'base64');
}

// ---------------------------------------------------------------------------
// CLI argument parsing
// ---------------------------------------------------------------------------
function parseArgs(argv) {
  const args    = argv.slice(2);
  const typeIdx = args.indexOf('--type');
  const filterType = typeIdx !== -1 ? args[typeIdx + 1] : null;
  const ids     = args.filter((a, i) => !a.startsWith('--') && i !== typeIdx + 1);

  let targets = { ...ALL_ASSETS };

  if (filterType) {
    const validTypes = ['icon', 'background', 'character'];
    if (!validTypes.includes(filterType)) {
      console.error(`[Error] Unknown type "${filterType}". Valid: ${validTypes.join(', ')}`);
      process.exit(1);
    }
    targets = Object.fromEntries(
      Object.entries(targets).filter(([, v]) => v.type === filterType)
    );
  }

  if (ids.length > 0) {
    const found = Object.fromEntries(
      ids.map(id => [id, targets[id]]).filter(([, v]) => v)
    );
    if (Object.keys(found).length === 0) {
      console.error(`[Error] No matching IDs. Available: ${Object.keys(targets).join(', ')}`);
      process.exit(1);
    }
    targets = found;
  }

  return targets;
}

// ---------------------------------------------------------------------------
// Main
// ---------------------------------------------------------------------------
async function main() {
  loadEnv();

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey.startsWith('your_')) {
    console.error('[Error] GEMINI_API_KEY not configured in .env');
    process.exit(1);
  }

  const targets = parseArgs(process.argv);
  const total   = Object.keys(targets).length;

  if (total === 0) { console.log('Nothing to generate.'); return; }

  // Print grouped summary
  const byType = {};
  for (const [id, v] of Object.entries(targets)) {
    (byType[v.type] ||= []).push(id);
  }
  console.log('\n🎨 Generating assets:');
  for (const [type, ids] of Object.entries(byType)) {
    console.log(`   ${type.padEnd(12)} ${ids.join(', ')}`);
  }
  console.log();

  let success = 0, failed = 0;

  for (const [id, asset] of Object.entries(targets)) {
    const outDir  = path.join(ROOT, 'public', asset.outDir);
    fs.mkdirSync(outDir, { recursive: true });
    const outPath = path.join(outDir, `${id}.png`);

    const label = `[${asset.type}] ${asset.name}`;
    process.stdout.write(`  → ${label.padEnd(30)} `);

    try {
      // Phase 1 — generate prompt
      process.stdout.write('✍️  ');
      const prompt = await generatePrompt(asset, apiKey);

      // Phase 2 — generate image
      process.stdout.write('🖼️  ');
      const buf = await generateImage(prompt, asset.aspectRatio, apiKey);

      fs.writeFileSync(outPath, buf);
      process.stdout.write(`✅  public/${asset.outDir}/${id}.png\n`);
      success++;
    } catch (err) {
      process.stdout.write(`❌  ${err.message}\n`);
      failed++;
    }

    if (success + failed < total) await new Promise(r => setTimeout(r, 800));
  }

  console.log(`\n✨ Done — ${success} generated, ${failed} failed`);
}

main().catch(err => {
  console.error('[Fatal]', err.message);
  process.exit(1);
});
