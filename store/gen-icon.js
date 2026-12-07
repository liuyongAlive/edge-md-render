// 从最终版 icon-300.png 缩放生成 icon-128.png（零依赖 Node）
// 运行：node store/gen-icon.js
// 说明：icon-300.png 是用户手工编辑后的最终版本（黑底白图），
//       本脚本只负责按比例缩小到 128，保证两个尺寸视觉一致。
const fs = require('fs');
const path = require('path');
const zlib = require('zlib');

const dir = __dirname;
const SRC = path.join(dir, 'icon-300.png');
const DST = path.join(dir, 'icon-128.png');

// ── PNG 解码（8-bit RGBA / RGB，非隔行）─────────────────────
function decodePNG(file) {
  const b = fs.readFileSync(file);
  let off = 8, w = 0, h = 0, bd = 0, ct = 0, interlace = 0;
  const idat = [];
  while (off < b.length) {
    const len = b.readUInt32BE(off);
    const type = b.toString('ascii', off + 4, off + 8);
    const data = b.slice(off + 8, off + 8 + len);
    if (type === 'IHDR') {
      w = data.readUInt32BE(0); h = data.readUInt32BE(4);
      bd = data[8]; ct = data[9]; interlace = data[12];
    } else if (type === 'IDAT') idat.push(data);
    else if (type === 'IEND') break;
    off += 12 + len;
  }
  if (bd !== 8 || interlace !== 0 || (ct !== 6 && ct !== 2)) {
    throw new Error(`unsupported PNG: bitDepth=${bd} colorType=${ct} interlace=${interlace}`);
  }
  const channels = ct === 6 ? 4 : 3;
  const raw = zlib.inflateSync(Buffer.concat(idat));
  const stride = 1 + w * channels;
  const px = Buffer.alloc(w * h * 4); // 统一 RGBA
  let prev = Buffer.alloc(w * channels);
  for (let y = 0; y < h; y++) {
    const ft = raw[y * stride];
    const line = Buffer.from(raw.slice(y * stride + 1, y * stride + 1 + w * channels));
    for (let i = 0; i < line.length; i++) {
      const a = i >= channels ? line[i - channels] : 0;
      const bb = prev[i];
      const c = i >= channels ? prev[i - channels] : 0;
      let v = line[i];
      if (ft === 1) v += a;
      else if (ft === 2) v += bb;
      else if (ft === 3) v += Math.floor((a + bb) / 2);
      else if (ft === 4) {
        const p = a + bb - c;
        const pa = Math.abs(p - a), pb = Math.abs(p - bb), pc = Math.abs(p - c);
        v += pa <= pb && pa <= pc ? a : (pb <= pc ? bb : c);
      } else if (ft !== 0) throw new Error('unknown filter ' + ft);
      line[i] = v & 255;
    }
    for (let x = 0; x < w; x++) {
      const s = x * channels, d = (y * w + x) * 4;
      px[d] = line[s]; px[d + 1] = line[s + 1]; px[d + 2] = line[s + 2];
      px[d + 3] = channels === 4 ? line[s + 3] : 255;
    }
    prev = line;
  }
  return { w, h, px };
}

// ── 区域平均下采样（box filter，适合缩小且保留抗锯齿）───────
function resize(px, sw, sh, dw, dh) {
  const out = Buffer.alloc(dw * dh * 4);
  for (let y = 0; y < dh; y++) {
    const y0 = Math.floor(y * sh / dh), y1 = Math.max(y0 + 1, Math.ceil((y + 1) * sh / dh));
    for (let x = 0; x < dw; x++) {
      const x0 = Math.floor(x * sw / dw), x1 = Math.max(x0 + 1, Math.ceil((x + 1) * sw / dw));
      let r = 0, g = 0, b = 0, a = 0;
      for (let sy = y0; sy < y1; sy++) {
        for (let sx = x0; sx < x1; sx++) {
          const i = (sy * sw + sx) * 4;
          r += px[i]; g += px[i + 1]; b += px[i + 2]; a += px[i + 3];
        }
      }
      const n = (x1 - x0) * (y1 - y0), o = (y * dw + x) * 4;
      out[o] = Math.round(r / n);
      out[o + 1] = Math.round(g / n);
      out[o + 2] = Math.round(b / n);
      out[o + 3] = Math.round(a / n);
    }
  }
  return out;
}

// ── PNG 编码 ────────────────────────────────────────────────
let crcTable = null;
function getCrcTable() {
  if (crcTable) return crcTable;
  crcTable = new Int32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = (c & 1) ? (0xEDB88320 ^ (c >>> 1)) : (c >>> 1);
    crcTable[n] = c;
  }
  return crcTable;
}
function crc32(buf) {
  const t = getCrcTable(); let c = 0xFFFFFFFF;
  for (let i = 0; i < buf.length; i++) c = t[(c ^ buf[i]) & 0xFF] ^ (c >>> 8);
  return (c ^ 0xFFFFFFFF) >>> 0;
}
function chunk(type, data) {
  const len = Buffer.alloc(4); len.writeUInt32BE(data.length, 0);
  const tb = Buffer.from(type, 'ascii'), crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(Buffer.concat([tb, data])), 0);
  return Buffer.concat([len, tb, data, crc]);
}
function writePNG(file, size, rgba) {
  const sig = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(size, 0); ihdr.writeUInt32BE(size, 4);
  ihdr[8] = 8; ihdr[9] = 6; ihdr[10] = 0; ihdr[11] = 0; ihdr[12] = 0;
  const stride = 1 + size * 4, raw = Buffer.alloc(size * stride);
  for (let y = 0; y < size; y++) {
    raw[y * stride] = 0;
    rgba.copy(raw, y * stride + 1, y * size * 4, (y + 1) * size * 4);
  }
  fs.writeFileSync(file, Buffer.concat([
    sig, chunk('IHDR', ihdr), chunk('IDAT', zlib.deflateSync(raw, { level: 9 })), chunk('IEND', Buffer.alloc(0))
  ]));
}

const src = decodePNG(SRC);
if (src.w !== 300 || src.h !== 300) throw new Error(`source must be 300x300, got ${src.w}x${src.h}`);
writePNG(DST, 128, resize(src.px, src.w, src.h, 128, 128));
console.log(`generated icon-128.png from ${path.basename(SRC)} (${src.w}x${src.h})`);
