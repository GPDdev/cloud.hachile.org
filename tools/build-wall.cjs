// Optional offline build. The deployed room only needs the resulting WebP.
const sharp = require('sharp');
const { readFileSync } = require('node:fs');
const { join } = require('node:path');

const root = join(__dirname,'..');
const page = readFileSync(join(root,'index.html'),'utf8');
const names = Array.from(page.matchAll(/<figure data-slide[^>]*><img src="\.\/assets\/([^"]+)"/g), match => match[1]);
const cell = 224;
if (names.length !== 15) throw new Error('The wall layout requires 15 prints.');

async function compile() {
  const cells = await Promise.all(names.map(async (name,i) => ({
    input: await sharp(join(root,'assets',name))
      .resize(cell - 8,cell - 8,{fit:'contain',background:'#00000000'})
      .png().toBuffer(),
    left: (i%5)*cell+4,
    top: Math.floor(i/5)*cell+4
  })));
  await sharp({create:{width:cell*5,height:cell*3,channels:4,background:'#00000000'}})
    .composite(cells)
    .webp({quality:89})
    .toFile(join(root,'assets','prints.webp'));
}
compile().catch(error => { console.error(error); process.exitCode=1; });
