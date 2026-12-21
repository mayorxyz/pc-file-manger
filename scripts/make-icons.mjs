import fs from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';
import pngToIco from 'png-to-ico';

const BUILD_DIR = path.resolve('build');
const ICONS_DIR = path.join(BUILD_DIR, 'icons');
const PUBLIC_DIR = path.resolve('public');

const MAIN_SVG = fs.existsSync(path.join(BUILD_DIR, 'icon.svg'))
  ? path.join(BUILD_DIR, 'icon.svg')
  : path.join(PUBLIC_DIR, 'icon.svg');
const SMALL_SVG = fs.existsSync(path.join(BUILD_DIR, 'icon-small.svg'))
  ? path.join(BUILD_DIR, 'icon-small.svg')
  : path.join(PUBLIC_DIR, 'icon-small.svg');

const ALL_SIZES = [16, 24, 32, 48, 64, 128, 256, 512, 1024];
const ICO_SIZES = [16, 24, 32, 48, 64, 128, 256];
const PREVIEW_SIZES = [16, 32, 64, 256];

if (!fs.existsSync(MAIN_SVG)) {
  throw new Error(`Missing source icon SVG: ${MAIN_SVG}`);
}
if (!fs.existsSync(SMALL_SVG)) {
  throw new Error(`Missing simplified icon SVG: ${SMALL_SVG}`);
}

fs.mkdirSync(ICONS_DIR, { recursive: true });
fs.mkdirSync(PUBLIC_DIR, { recursive: true });

// Keep public/ and build/ SVG copies synced
const publicMain = path.join(PUBLIC_DIR, 'icon.svg');
const publicSmall = path.join(PUBLIC_DIR, 'icon-small.svg');
if (MAIN_SVG !== publicMain) fs.copyFileSync(MAIN_SVG, publicMain);
else fs.copyFileSync(MAIN_SVG, path.join(BUILD_DIR, 'icon.svg'));
if (SMALL_SVG !== publicSmall) fs.copyFileSync(SMALL_SVG, publicSmall);
else fs.copyFileSync(SMALL_SVG, path.join(BUILD_DIR, 'icon-small.svg'));

const mainSvgBuf = fs.readFileSync(MAIN_SVG);
const smallSvgBuf = fs.readFileSync(SMALL_SVG);

const renderedPaths = new Map();

for (const size of ALL_SIZES) {
  const srcBuf = size <= 32 ? smallSvgBuf : mainSvgBuf;
  const outPath = path.join(ICONS_DIR, `${size}x${size}.png`);
  // Render small sizes from a clean high-density SVG rasterization for crisp edges
  await sharp(srcBuf, { density: Math.max(72, Math.round((size / 1024) * 300)) })
    .resize(size, size, { fit: 'contain', kernel: sharp.kernel.lanczos3 })
    .png({ compressionLevel: 9 })
    .toFile(outPath);

  const meta = await sharp(outPath).metadata();
  if (meta.width !== size || meta.height !== size) {
    throw new Error(`Icon ${outPath} has wrong dimensions: ${meta.width}x${meta.height} (expected ${size}x${size})`);
  }
  renderedPaths.set(size, outPath);
}

// Primary PNG (512x512) and tray variants (32x32 + 16x16)
const iconPngPath = path.join(BUILD_DIR, 'icon.png');
const tray32Path = path.join(BUILD_DIR, 'tray.png');
const tray16Path = path.join(BUILD_DIR, 'tray-16.png');

fs.copyFileSync(renderedPaths.get(512), iconPngPath);
fs.copyFileSync(renderedPaths.get(32), tray32Path);
fs.copyFileSync(renderedPaths.get(16), tray16Path);

// Multi-size Windows ICO (16, 24, 32, 48, 64, 128, 256)
const icoBuffers = ICO_SIZES.map((s) => fs.readFileSync(renderedPaths.get(s)));
const icoBuf = await pngToIco(icoBuffers);
const icoPath = path.join(BUILD_DIR, 'icon.ico');
fs.writeFileSync(icoPath, icoBuf);

// Verify ICO header (reserved=0, type=1, count=ICO_SIZES.length)
if (icoBuf.length < 6 + ICO_SIZES.length * 16) {
  throw new Error(`Generated icon.ico is unexpectedly small: ${icoBuf.length} bytes`);
}
const icoType = icoBuf.readUInt16LE(2);
const icoCount = icoBuf.readUInt16LE(4);
if (icoType !== 1 || icoCount !== ICO_SIZES.length) {
  throw new Error(`Invalid ICO header: type=${icoType}, count=${icoCount} (expected ${ICO_SIZES.length})`);
}

// Build contact sheet preview: 16, 32, 64, 256 on dark (#0F172A) and light (#F1F5F9) backgrounds
const pad = 40;
const gap = 44;
const labelHeight = 32;
const colWidths = PREVIEW_SIZES.map((s) => Math.max(s, 72));
const rowContentHeight = 256;
const rowHeight = rowContentHeight + labelHeight + pad;
const sheetWidth = pad * 2 + colWidths.reduce((a, b) => a + b, 0) + gap * (PREVIEW_SIZES.length - 1);
const headerHeight = 56;
const sheetHeight = headerHeight + rowHeight * 2 + pad;

const darkBg = '#0F172A';
const lightBg = '#F1F5F9';

const labelSvgs = [];
const composites = [];

const rows = [
  { name: 'DARK BACKGROUND (#0F172A)', bg: darkBg, fg: '#E2E8F0', muted: '#94A3B8', y: headerHeight },
  { name: 'LIGHT BACKGROUND (#F1F5F9)', bg: lightBg, fg: '#0F172A', muted: '#475569', y: headerHeight + rowHeight },
];

for (const row of rows) {
  composites.push({
    input: await sharp({
      create: { width: sheetWidth, height: rowHeight, channels: 4, background: row.bg },
    }).png().toBuffer(),
    left: 0,
    top: row.y,
  });

  labelSvgs.push(
    `<text x="${pad}" y="${row.y + 28}" fill="${row.muted}" font-family="sans-serif" font-size="13" font-weight="600" letter-spacing="1">${row.name}</text>`,
  );

  let x = pad;
  for (let i = 0; i < PREVIEW_SIZES.length; i++) {
    const size = PREVIEW_SIZES[i];
    const colW = colWidths[i];
    const iconLeft = x + Math.round((colW - size) / 2);
    const iconTop = row.y + 44 + Math.round((rowContentHeight - 28 - size) / 2);
    composites.push({
      input: renderedPaths.get(size),
      left: iconLeft,
      top: iconTop,
    });
    labelSvgs.push(
      `<text x="${x + colW / 2}" y="${row.y + rowHeight - 16}" fill="${row.fg}" font-family="monospace" font-size="13" text-anchor="middle">${size}×${size}</text>`,
    );
    x += colW + gap;
  }
}

const overlaySvg = Buffer.from(
  `<svg width="${sheetWidth}" height="${sheetHeight}" viewBox="0 0 ${sheetWidth} ${sheetHeight}" xmlns="http://www.w3.org/2000/svg">
    <text x="${pad}" y="34" fill="#F8FAFC" font-family="sans-serif" font-size="14" font-weight="700">DiskPilot Icon Preview — 16/32 (icon-small.svg) · 64/256 (icon.svg)</text>
    ${labelSvgs.join('\n')}
  </svg>`,
);

const previewPath = path.join(BUILD_DIR, 'icons-preview.png');
await sharp({
  create: { width: sheetWidth, height: sheetHeight, channels: 4, background: '#020617' },
})
  .composite([...composites, { input: overlaySvg, left: 0, top: 0 }])
  .png()
  .toFile(previewPath);

console.log(`Generated ${ALL_SIZES.length} PNGs in build/icons/, build/icon.png (512x512), build/tray.png (32x32), build/tray-16.png (16x16), build/icon.ico (${icoCount} sizes, ${icoBuf.length} bytes), and build/icons-preview.png (${sheetWidth}x${sheetHeight})`);
