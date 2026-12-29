const fs = require('fs');
const path = require('path');
const sharp = require('sharp');

const svgDir = path.resolve(__dirname, '../public/assets/game/tiles/Tiles_svgs');
const outDir = path.resolve(__dirname, '../public/assets/game/tiles/svg-generated');

if (!fs.existsSync(outDir)) {
  fs.mkdirSync(outDir, { recursive: true });
}

// Fixed list of all 50 tile names in canonical Mahjong order
const tileNames = [
  // Bams (1-9)
  'bam_1', 'bam_2', 'bam_3', 'bam_4', 'bam_5', 'bam_6', 'bam_7', 'bam_8', 'bam_9',
  // Chars (1-9)
  'char_1', 'char_2', 'char_3', 'char_4', 'char_5', 'char_6', 'char_7', 'char_8', 'char_9',
  // Dots (1-9)
  'dot_1', 'dot_2', 'dot_3', 'dot_4', 'dot_5', 'dot_6', 'dot_7', 'dot_8', 'dot_9',
  // Winds (E, S, W, N)
  'wind_e', 'wind_s', 'wind_w', 'wind_n',
  // Dragons (Red, Green, White)
  'dragon_red', 'dragon_green', 'dragon_white',
  // Flowers (1-8)
  'flower_1', 'flower_2', 'flower_3', 'flower_4', 'flower_5', 'flower_6', 'flower_7', 'flower_8',
  // Jokers (1-8)
  'joker_1', 'joker_2', 'joker_3', 'joker_4', 'joker_5', 'joker_6', 'joker_7', 'joker_8'
];

async function generateAtlas(scale, tileW, tileH, suffix, outputBaseName) {
  console.log(`Generating ${scale}x atlas (${tileW}x${tileH} per tile)...`);
  const cols = 10;
  const rows = Math.ceil(tileNames.length / cols);
  const atlasWidth = cols * tileW;
  const atlasHeight = rows * tileH;

  const composites = [];
  const frames = {};

  for (let i = 0; i < tileNames.length; i++) {
    const name = tileNames[i];
    const svgPath = path.join(svgDir, `${name}.svg`);
    if (!fs.existsSync(svgPath)) {
      console.warn(`Warning: Missing SVG file for ${name} at ${svgPath}`);
      continue;
    }

    const col = i % cols;
    const row = Math.floor(i / cols);
    const x = col * tileW;
    const y = row * tileH;

    let svgContent = fs.readFileSync(svgPath, 'utf8');
    // Crop the square 256x256 artboard down to the exact tile shell bounds (44.45 13.4 166.8 229.2)
    svgContent = svgContent.replace('viewBox="0 0 256 256"', 'viewBox="44.45 13.4 166.8 229.2"');

    const tileBuffer = await sharp(Buffer.from(svgContent))
      .resize(tileW, tileH, { fit: 'fill' })
      .png()
      .toBuffer();

    composites.push({
      input: tileBuffer,
      left: x,
      top: y
    });

    const frameKey = `${name}${suffix}.png`;
    frames[frameKey] = {
      frame: { x, y, w: tileW, h: tileH },
      rotated: false,
      trimmed: false,
      spriteSourceSize: { x: 0, y: 0, w: tileW, h: tileH },
      sourceSize: { w: tileW, h: tileH }
    };
  }

  // Create canvas and composite all tiles onto it
  const atlasImageBuffer = await sharp({
    create: {
      width: atlasWidth,
      height: atlasHeight,
      channels: 4,
      background: { r: 0, g: 0, b: 0, alpha: 0 }
    }
  })
    .composite(composites)
    .png({ compressionLevel: 9 })
    .toBuffer();

  const imageFileName = `${outputBaseName}.png`;
  const jsonFileName = `${outputBaseName}.json`;

  fs.writeFileSync(path.join(outDir, imageFileName), atlasImageBuffer);

  const atlasJson = {
    frames,
    meta: {
      app: "Mahjfit SVG Atlas Generator",
      version: "1.0",
      image: imageFileName,
      format: "RGBA8888",
      size: { w: atlasWidth, h: atlasHeight },
      scale: `${scale}`
    }
  };

  fs.writeFileSync(path.join(outDir, jsonFileName), JSON.stringify(atlasJson, null, 2));
  console.log(`Successfully generated ${imageFileName} (${atlasImageBuffer.length} bytes) and ${jsonFileName}`);
}

async function run() {
  // 1x Atlas: 84x115px (1:1 physical OLED subpixel match for 28px slot on mobile screens with DPR 3x), suffix: ""
  await generateAtlas(1, 84, 115, '', 'tiles_1x');
  // 2x Atlas: 168x230, suffix: "@2x"
  await generateAtlas(2, 168, 230, '@2x', 'tiles_2x');
}

run().catch((err) => {
  console.error('Atlas generation failed:', err);
  process.exit(1);
});
