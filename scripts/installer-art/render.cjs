// Grafiki instalatora (NSIS) w stylu nakładki: `npx electron scripts/installer-art/render.cjs`.
// Renderuje art.html czcionką serwisu i zapisuje 24-bitowe BMP do build/:
// installerSidebar.bmp (164×314, ekrany powitania i końca) i installerHeader.bmp (150×57).
const { app, BrowserWindow } = require('electron');
const fs = require('node:fs');
const path = require('node:path');

const root = path.resolve(__dirname, '../..');
const targets = [
  { id: 'sidebar', width: 164, height: 314, files: ['installerSidebar.bmp', 'uninstallerSidebar.bmp'] },
  { id: 'header', width: 150, height: 57, files: ['installerHeader.bmp'] },
];

/** NativeImage (BGRA) → BMP 24-bit, wiersze od dołu — format, którego wymaga NSIS. */
function toBmp(image) {
  const { width, height } = image.getSize();
  const bgra = image.toBitmap();
  const rowSize = Math.ceil((width * 3) / 4) * 4;
  const data = Buffer.alloc(rowSize * height);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const src = (y * width + x) * 4;
      const dst = (height - 1 - y) * rowSize + x * 3;
      data[dst] = bgra[src];
      data[dst + 1] = bgra[src + 1];
      data[dst + 2] = bgra[src + 2];
    }
  }
  const header = Buffer.alloc(54);
  header.write('BM', 0);
  header.writeUInt32LE(54 + data.length, 2);
  header.writeUInt32LE(54, 10);
  header.writeUInt32LE(40, 14);
  header.writeInt32LE(width, 18);
  header.writeInt32LE(height, 22);
  header.writeUInt16LE(1, 26);
  header.writeUInt16LE(24, 28);
  header.writeUInt32LE(data.length, 34);
  header.writeInt32LE(2835, 38);
  header.writeInt32LE(2835, 42);
  return Buffer.concat([header, data]);
}

app.whenReady().then(async () => {
  const win = new BrowserWindow({ show: false, width: 400, height: 500, webPreferences: { offscreen: true } });
  await win.loadFile(path.join(__dirname, 'art.html'));
  await win.webContents.executeJavaScript('document.fonts.ready.then(() => true)');
  await new Promise((r) => setTimeout(r, 300));
  for (const target of targets) {
    const rect = await win.webContents.executeJavaScript(
      `JSON.parse(JSON.stringify(document.getElementById('${target.id}').getBoundingClientRect()))`,
    );
    let image = await win.webContents.capturePage({ x: rect.x, y: rect.y, width: target.width, height: target.height });
    image = image.resize({ width: target.width, height: target.height, quality: 'best' });
    for (const file of target.files) fs.writeFileSync(path.join(root, 'build', file), toBmp(image));
    console.log('zapisano', target.files.join(', '));
  }
  app.exit(0);
});
