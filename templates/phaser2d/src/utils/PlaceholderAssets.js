// ---------------------------------------------------------------------------
// PlaceholderAssets.js
// Generates runtime canvas textures so the game runs with zero external files.
// Replace calls to these helpers with real asset loads once art is ready.
// ---------------------------------------------------------------------------

/**
 * Draw a labelled placeholder sprite into Phaser's texture cache.
 * @param {Phaser.Scene} scene
 * @param {string}  key     Texture key used in create()
 * @param {number}  w       Width in pixels
 * @param {number}  h       Height in pixels
 * @param {number}  color   Fill color (hex)
 * @param {string}  [label] Text drawn in the centre
 */
export function generatePlaceholderSprite(scene, key, w, h, color, label = key) {
  if (scene.textures.exists(key)) return;

  const g = scene.make.graphics({ x: 0, y: 0, add: false });

  // Background rectangle
  g.fillStyle(color, 1);
  g.fillRect(0, 0, w, h);

  // Border
  g.lineStyle(2, 0xffffff, 0.8);
  g.strokeRect(0, 0, w, h);

  // Diagonal cross (placeholder mark)
  g.lineStyle(1, 0xffffff, 0.4);
  g.lineBetween(0, 0, w, h);
  g.lineBetween(w, 0, 0, h);

  g.generateTexture(key, w, h);
  g.destroy();

  // Stamp label with Phaser's built-in bitmap — fall back to a small canvas label
  const rt = scene.textures.get(key).getSourceImage();
  const ctx = rt.getContext ? rt.getContext('2d') : null;
  if (ctx) {
    const fontSize = Math.max(10, Math.min(14, w / 6));
    ctx.font       = `bold ${fontSize}px monospace`;
    ctx.fillStyle  = 'rgba(255,255,255,0.9)';
    ctx.textAlign  = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, w / 2, h / 2);
  }
}

/**
 * Generate a simple spritesheet of N frames, each frame slightly lighter.
 * Useful as a placeholder walk/run cycle.
 */
export function generatePlaceholderSpritesheet(scene, key, frameW, frameH, frameCount, color) {
  if (scene.textures.exists(key)) return;

  const g = scene.make.graphics({ x: 0, y: 0, add: false });
  for (let i = 0; i < frameCount; i++) {
    const brightness = 0.6 + (i / frameCount) * 0.4;
    const c = Phaser.Display.Color.IntegerToColor(color);
    c.r = Math.min(255, c.r * brightness);
    c.g = Math.min(255, c.g * brightness);
    c.b = Math.min(255, c.b * brightness);
    g.fillStyle(Phaser.Display.Color.GetColor(c.r, c.g, c.b), 1);
    g.fillRect(i * frameW, 0, frameW, frameH);
    g.lineStyle(1, 0xffffff, 0.4);
    g.strokeRect(i * frameW, 0, frameW, frameH);
  }
  g.generateTexture(key, frameW * frameCount, frameH);
  g.destroy();

  scene.textures.get(key).add('__BASE', 0, 0, 0, frameW * frameCount, frameH);
  scene.anims.create({
    key,
    frames: scene.anims.generateFrameNumbers(key, { start: 0, end: frameCount - 1 }),
    frameRate: 8,
    repeat: -1
  });
}

// Palette shortcuts
export const COLORS = {
  player:      0x4CAF50,
  enemy:       0xF44336,
  platform:    0x2196F3,
  collectible: 0xFFC107,
  background:  0x37474F,
  ui:          0x7E57C2,
};
