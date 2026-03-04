#!/usr/bin/env node
// ---------------------------------------------------------------------------
// tools/gen-thumbnails.js — AI Thumbnail Generator (Dev Tool)
// Calls Gemini Imagen 4 Fast API to generate building thumbnail images.
//
// USAGE:
//   node tools/gen-thumbnails.js              — generate all buildings
//   node tools/gen-thumbnails.js barn well    — generate specific buildings
//
// SETUP:
//   1. Copy .env.example to .env and fill in GEMINI_API_KEY
//   2. npm run gen:thumbnails
//
// OUTPUT:
//   Saves PNG files to assets/thumbnails/{building_id}.png
//   These are automatically picked up by the game's building menu.
// ---------------------------------------------------------------------------

import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');

// ---------------------------------------------------------------------------
// Load .env manually (no dotenv dependency needed)
// ---------------------------------------------------------------------------
function loadEnv() {
  const envPath = path.join(ROOT, '.env');
  if (!fs.existsSync(envPath)) {
    console.error('[Error] .env file not found. Copy .env.example to .env and set GEMINI_API_KEY.');
    process.exit(1);
  }
  const lines = fs.readFileSync(envPath, 'utf-8').split('\n');
  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    const eq = trimmed.indexOf('=');
    if (eq === -1) continue;
    const key = trimmed.slice(0, eq).trim();
    const val = trimmed.slice(eq + 1).trim().replace(/^["']|["']$/g, '');
    process.env[key] = val;
  }
}

// ---------------------------------------------------------------------------
// Building definitions with image generation prompts
// ---------------------------------------------------------------------------
const STYLE = 'cartoon style, simple 3D render, cute farm game icon, soft shadows, vibrant colors, white background, square thumbnail 512x512';

const BUILDINGS = {
  turnip_field: {
    name: 'Turnip Field',
    prompt: `Cartoon simple 3D farm game icon of a small turnip field, rows of round purple turnips with green leafy tops growing in rich brown soil, wooden border fence, cheerful and cute, ${STYLE}`,
  },
  carrot_field: {
    name: 'Carrot Field',
    prompt: `Cartoon simple 3D farm game icon of a small carrot field, rows of bright orange carrots with bushy green tops poking out of brown soil, wooden border fence, cheerful and cute, ${STYLE}`,
  },
  barn: {
    name: 'Barn',
    prompt: `Cartoon simple 3D farm game icon of a classic red wooden barn, big X-cross doors, triangular roof with a small weathervane on top, hay bale beside it, cheerful country style, ${STYLE}`,
  },
  chicken_coop: {
    name: 'Chicken Coop',
    prompt: `Cartoon simple 3D farm game icon of a small wooden chicken coop, two fluffy white chickens with red combs pecking outside, wire fence enclosure, yellow straw on the ground, cute and cheerful, ${STYLE}`,
  },
  well: {
    name: 'Well',
    prompt: `Cartoon simple 3D farm game icon of a stone water well, wooden roof with curved shingles, metal bucket hanging from a rope, sparkling blue water visible inside, ${STYLE}`,
  },
  silo: {
    name: 'Silo',
    prompt: `Cartoon simple 3D farm game icon of a tall round grain silo, silver metallic body with horizontal ring details, domed cap on top, wheat stalks leaning against the base, ${STYLE}`,
  },
  bird_house: {
    name: 'Bird House',
    prompt: `Cartoon simple 3D farm game icon of a large decorative bird house on a thick wooden post, round entrance hole, multiple perch sticks, two cute blue cartoon birds sitting on perches, warm brown wood texture, ${STYLE}`,
  },
};

// ---------------------------------------------------------------------------
// Gemini Imagen 3 API call
// ---------------------------------------------------------------------------
const IMAGEN_ENDPOINT =
  'https://generativelanguage.googleapis.com/v1beta/models/imagen-4.0-fast-generate-001:predict';

async function generateImage(prompt, apiKey) {
  const url = `${IMAGEN_ENDPOINT}?key=${apiKey}`;
  const body = {
    instances: [{ prompt }],
    parameters: {
      sampleCount: 1,
      aspectRatio: '1:1',
      outputMimeType: 'image/png',
    },
  };

  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });

  if (!res.ok) {
    const err = await res.text();
    throw new Error(`API error ${res.status}: ${err}`);
  }

  const data = await res.json();
  const b64 = data?.predictions?.[0]?.bytesBase64Encoded;
  if (!b64) throw new Error('No image data in response');

  return Buffer.from(b64, 'base64');
}

// ---------------------------------------------------------------------------
// Main
// ---------------------------------------------------------------------------
async function main() {
  loadEnv();

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'your_gemini_api_key_here') {
    console.error('[Error] GEMINI_API_KEY is not set in .env');
    process.exit(1);
  }

  // Output directory (public/ is served at root by Vite)
  const outDir = path.join(ROOT, 'public', 'thumbnails');
  fs.mkdirSync(outDir, { recursive: true });

  // Filter to only requested buildings (or all)
  const args = process.argv.slice(2).filter(a => !a.startsWith('-'));
  const targets = args.length > 0
    ? Object.fromEntries(args.map(id => [id, BUILDINGS[id]]).filter(([, v]) => v))
    : BUILDINGS;

  if (Object.keys(targets).length === 0) {
    console.error('[Error] No matching building IDs. Valid IDs:', Object.keys(BUILDINGS).join(', '));
    process.exit(1);
  }

  console.log(`\n🎨 Generating thumbnails for: ${Object.keys(targets).join(', ')}\n`);

  let success = 0;
  let failed = 0;

  for (const [id, config] of Object.entries(targets)) {
    const outPath = path.join(outDir, `${id}.png`);
    process.stdout.write(`  → ${config.name.padEnd(16)} `);

    try {
      const imageBuffer = await generateImage(config.prompt, apiKey);
      fs.writeFileSync(outPath, imageBuffer);
      process.stdout.write(`✅ saved to public/thumbnails/${id}.png\n`);
      success++;
    } catch (err) {
      process.stdout.write(`❌ failed: ${err.message}\n`);
      failed++;
    }

    // Brief pause to avoid rate limiting
    if (Object.keys(targets).indexOf(id) < Object.keys(targets).length - 1) {
      await new Promise(r => setTimeout(r, 500));
    }
  }

  console.log(`\n✨ Done — ${success} generated, ${failed} failed`);
  if (success > 0) {
    console.log('   Thumbnails saved to: public/thumbnails/');
    console.log('   Images are served at: /thumbnails/{id}.png');
  }
}

main().catch(err => {
  console.error('[Fatal]', err.message);
  process.exit(1);
});
