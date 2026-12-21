#!/usr/bin/env node
'use strict';

// Writes the small PDF files the features add (tests/assets/), with pdf-lib: `npm run fixtures`.
// They are the pack's own, made here from nothing; they are committed, so a run needs no build of them.
//
//   three-pages.pdf  3 pages, A4 portrait (595 x 842 points), each saying "Page n of 3"
//   one-page.pdf     1 page, US Letter portrait (612 x 792 points), saying "A single page"
//   two-pages.pdf    2 pages, A5 landscape (595 x 420 points), each saying "Landscape page n"
//   pictures.pdf     2 pages, A4 portrait, each with a large noisy picture (a file that compression can shrink)
//   not-a-pdf.pdf    a text file named .pdf (a file the tools refuse)
//
// The page sizes differ from file to file, so a merged or split result says by its pages which file each came from.

const fs = require('fs');
const path = require('path');
const zlib = require('zlib');
const { PDFDocument, StandardFonts, rgb } = require('pdf-lib');

const DIR = path.join(__dirname, '..', 'tests', 'assets');
// A fixed date, so the files are the same at every run of this script.
const DATE = new Date('2026-12-21T00:00:00Z');

async function document(title) {
  const pdf = await PDFDocument.create();
  pdf.setTitle(title);
  pdf.setAuthor('Webship.co');
  pdf.setProducer('webship-js stirling-pdf-steps fixtures');
  pdf.setCreator('pdf-lib');
  pdf.setCreationDate(DATE);
  pdf.setModificationDate(DATE);
  return pdf;
}

async function textPages(file, title, size, texts) {
  const pdf = await document(title);
  const font = await pdf.embedFont(StandardFonts.Helvetica);
  for (const text of texts) {
    const page = pdf.addPage(size);
    page.drawText(text, { x: 50, y: size[1] - 80, size: 28, font, color: rgb(0.1, 0.1, 0.1) });
  }
  fs.writeFileSync(path.join(DIR, file), await pdf.save({ useObjectStreams: false }));
}

// A PNG of w x h pixels of colour waves in bands (the seed shifts them): drawn small on the page, so its resolution is
// far above what a compression level keeps, and a level that resamples pictures shrinks the file a lot.
function wavesPng(w, h, seed) {
  const raw = Buffer.alloc((w * 3 + 1) * h);
  for (let y = 0; y < h; y += 1) {
    raw[y * (w * 3 + 1)] = 0;
    for (let x = 0; x < w; x += 1) {
      for (let c = 0; c < 3; c += 1) {
        const wave = 128 + 100 * Math.sin((x * (c + 1)) / 37 + seed) * Math.cos((y * (3 - c)) / 53);
        raw[y * (w * 3 + 1) + 1 + x * 3 + c] = Math.max(0, Math.min(255, Math.round(wave / 24) * 24));
      }
    }
  }
  const crcTable = Array.from({ length: 256 }, (_, n) => {
    let c = n;
    for (let k = 0; k < 8; k += 1) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    return c >>> 0;
  });
  const crc = (buf) => {
    let c = 0xffffffff;
    for (const b of buf) c = crcTable[(c ^ b) & 0xff] ^ (c >>> 8);
    return (c ^ 0xffffffff) >>> 0;
  };
  const chunk = (type, data) => {
    const len = Buffer.alloc(4); len.writeUInt32BE(data.length);
    const body = Buffer.concat([Buffer.from(type), data]);
    const sum = Buffer.alloc(4); sum.writeUInt32BE(crc(body));
    return Buffer.concat([len, body, sum]);
  };
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(w, 0); ihdr.writeUInt32BE(h, 4);
  ihdr[8] = 8; ihdr[9] = 2; ihdr[10] = 0; ihdr[11] = 0; ihdr[12] = 0;
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk('IHDR', ihdr), chunk('IDAT', zlib.deflateSync(raw, { level: 9 })), chunk('IEND', Buffer.alloc(0)),
  ]);
}

async function picturePages(file, title) {
  const pdf = await document(title);
  const font = await pdf.embedFont(StandardFonts.Helvetica);
  for (let n = 1; n <= 2; n += 1) {
    const page = pdf.addPage([595, 842]);
    page.drawText(`Picture page ${n}`, { x: 50, y: 762, size: 28, font });
    const picture = await pdf.embedPng(wavesPng(600, 600, n));
    page.drawImage(picture, { x: 50, y: 400, width: 225, height: 225 });
  }
  fs.writeFileSync(path.join(DIR, file), await pdf.save({ useObjectStreams: false }));
}

async function main() {
  fs.mkdirSync(DIR, { recursive: true });
  await textPages('three-pages.pdf', 'Three pages', [595, 842], ['Page 1 of 3', 'Page 2 of 3', 'Page 3 of 3']);
  await textPages('one-page.pdf', 'One page', [612, 792], ['A single page']);
  await textPages('two-pages.pdf', 'Two landscape pages', [595, 420], ['Landscape page 1', 'Landscape page 2']);
  await picturePages('pictures.pdf', 'Two pages with pictures');
  fs.writeFileSync(path.join(DIR, 'not-a-pdf.pdf'), 'This is a plain text file with a .pdf name, not a PDF document.\n');
  for (const f of fs.readdirSync(DIR).filter((f) => f.endsWith('.pdf')).sort()) {
    console.log(`${f}  ${fs.statSync(path.join(DIR, f)).size} bytes`);
  }
}

main().catch((e) => { console.error(e); process.exit(1); });
