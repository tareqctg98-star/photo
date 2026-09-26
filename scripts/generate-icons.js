import fs from 'node:fs';
import zlib from 'node:zlib';

function createPng(width, height, isMaskable = false) {
  // RGBA buffer
  const stride = width * 4 + 1; // 1 filter byte per line
  const raw = Buffer.alloc(stride * height);

  for (let y = 0; y < height; y++) {
    const rowOffset = y * stride;
    raw[rowOffset] = 0; // Filter type None

    for (let x = 0; x < width; x++) {
      const pxOffset = rowOffset + 1 + x * 4;

      // Distance from center
      const cx = width / 2;
      const cy = height / 2;
      const dx = (x - cx) / cx;
      const dy = (y - cy) / cy;
      const d = Math.sqrt(dx * dx + dy * dy);

      // Gold colors
      // Background: Dark luxury black with subtle gold tint (#14120e)
      let r = 20, g = 18, b = 15, a = 255;

      // If maskable, safe zone is inner 80% (d < 0.8)
      // Draw outer gold border ring
      if (d > 0.88 && d < 0.94) {
        r = 255; g = 215; b = 0; // Gold
      } else if (d >= 0.94 && !isMaskable) {
        // Outside border
        r = 10; g = 9; b = 8;
      }

      // Inside: Draw a central camera / crop square
      const boxSize = width * 0.45;
      const inBox = Math.abs(x - cx) < boxSize / 2 && Math.abs(y - cy) < boxSize / 2;
      const onBoxBorder = inBox && (Math.abs(Math.abs(x - cx) - boxSize / 2) < Math.max(2, width * 0.02) || Math.abs(Math.abs(y - cy) - boxSize / 2) < Math.max(2, width * 0.02));

      if (onBoxBorder) {
        r = 255; g = 215; b = 0; // Gold
      } else if (inBox) {
        // Inner photo preview with circle sun
        const sunDist = Math.hypot(x - (cx - boxSize * 0.2), y - (cy - boxSize * 0.2));
        if (sunDist < boxSize * 0.12) {
          r = 255; g = 224; b = 130;
        } else if (y > cy) {
          // Mountain landscape shape
          const mY = cy + Math.sin((x - cx) * 0.05) * 8;
          if (y > mY) {
            r = 217; g = 119; b = 6;
          } else {
            r = 30; g = 26; b = 20;
          }
        } else {
          r = 30; g = 26; b = 20;
        }
      }

      // Crop corner marks (gold accents)
      const cornerD = width * 0.35;
      const onCornerX = Math.abs(Math.abs(x - cx) - cornerD) < width * 0.025;
      const onCornerY = Math.abs(Math.abs(y - cy) - cornerD) < width * 0.025;
      const inCornerZoneX = Math.abs(x - cx) > width * 0.25 && Math.abs(x - cx) < width * 0.38;
      const inCornerZoneY = Math.abs(y - cy) > width * 0.25 && Math.abs(y - cy) < width * 0.38;

      if ((onCornerX && inCornerZoneY) || (onCornerY && inCornerZoneX)) {
        r = 255; g = 215; b = 0;
      }

      raw[pxOffset] = r;
      raw[pxOffset + 1] = g;
      raw[pxOffset + 2] = b;
      raw[pxOffset + 3] = a;
    }
  }

  const compressed = zlib.deflateSync(raw);

  // PNG Signature
  const signature = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);

  // IHDR chunk
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8; // Bit depth
  ihdr[9] = 6; // RGBA color type
  ihdr[10] = 0; // Compression
  ihdr[11] = 0; // Filter
  ihdr[12] = 0; // Interlace

  const ihdrChunk = createChunk('IHDR', ihdr);
  const idatChunk = createChunk('IDAT', compressed);
  const iendChunk = createChunk('IEND', Buffer.alloc(0));

  return Buffer.concat([signature, ihdrChunk, idatChunk, iendChunk]);
}

function createChunk(type, data) {
  const len = data.length;
  const buf = Buffer.alloc(12 + len);
  buf.writeUInt32BE(len, 0);
  buf.write(type, 4);
  data.copy(buf, 8);

  const crc = crc32(buf.subarray(4, 8 + len));
  buf.writeUInt32BE(crc, 8 + len);
  return buf;
}

// CRC32 table
const crcTable = new Uint32Array(256);
for (let n = 0; n < 256; n++) {
  let c = n;
  for (let k = 0; k < 8; k++) {
    c = ((c & 1) ? (0xedb88320 ^ (c >>> 1)) : (c >>> 1));
  }
  crcTable[n] = c;
}

function crc32(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) {
    c = crcTable[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  }
  return (c ^ 0xffffffff) >>> 0;
}

if (!fs.existsSync('./public')) {
  fs.mkdirSync('./public', { recursive: true });
}

fs.writeFileSync('./public/pwa-192x192.png', createPng(192, 192, false));
fs.writeFileSync('./public/pwa-512x512.png', createPng(512, 512, false));
fs.writeFileSync('./public/pwa-maskable-512x512.png', createPng(512, 512, true));
fs.writeFileSync('./public/apple-touch-icon.png', createPng(180, 180, false));
fs.writeFileSync('./public/favicon.ico', createPng(64, 64, false));
console.log('PWA icons created successfully.');
