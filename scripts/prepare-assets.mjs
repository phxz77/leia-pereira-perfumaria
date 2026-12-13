// Organiza as imagens fornecidas (nomes sem espaços/acentos) e gera variações da logo oficial.
// Uso: node scripts/prepare-assets.mjs
import fs from "node:fs";
import path from "node:path";
import sharp from "sharp";

const root = path.resolve(import.meta.dirname, "..");
const srcImages = path.join(root, "public", "images");
const outProducts = path.join(root, "public", "images", "products");
const logoDir = path.join(root, "public", "logo");

const productFiles = {
  "Perfume Lattafa Al Noble Ameer.webp": "lattafa-al-noble-ameer",
  "Perfume Feminino Al Wataniah Durrat Al Aroos Love.webp": "al-wataniah-durrat-al-aroos-love",
  "Perfume Árabe Al Wataniah Amnia Fem Edp.webp": "al-wataniah-amnia-fem-edp",
  "Perfume Arabe Sabah Al Ward Eau De Parfum.webp": "sabah-al-ward-eau-de-parfum",
  "Badee Al Oud Amethyst Edp.webp": "badee-al-oud-amethyst-edp",
  "Perfume Ameerat Al Arab Asdaaf Eau Parfum Edp.avif": "ameerat-al-arab-asdaaf-edp",
  "Perfume Shaghaf Al Ward Al Wataniah - Eau De Parfum.webp": "shaghaf-al-ward-al-wataniah",
  "Perfume Àrabe Feminino Lattafa Yara Elixir Edp.webp": "lattafa-yara-elixir-edp",
  "Perfume Arabe Asad Bourbon Lattafa.webp": "lattafa-asad-bourbon",
  "Perfume Árabe Fakhar Black Eau De Parfum.webp": "fakhar-black-eau-de-parfum",
  "Perfume Armaf Club de Nuit Intense Man.webp": "armaf-club-de-nuit-intense-man",
};

fs.mkdirSync(outProducts, { recursive: true });

for (const [file, slug] of Object.entries(productFiles)) {
  const src = path.join(srcImages, file.normalize("NFC"));
  const candidates = fs.readdirSync(srcImages).filter((f) => f.normalize("NFC") === file.normalize("NFC"));
  if (candidates.length === 0) {
    if (fs.existsSync(path.join(outProducts, `${slug}.webp`))) continue;
    console.warn(`Imagem não encontrada: ${file}`);
    continue;
  }
  const real = path.join(srcImages, candidates[0]);
  const dest = path.join(outProducts, `${slug}.webp`);
  if (file.endsWith(".webp")) {
    fs.renameSync(real, dest);
  } else {
    await sharp(real).webp({ quality: 92 }).toFile(dest);
    fs.unlinkSync(real);
  }
  console.log(`${file} -> images/products/${slug}.webp`);
  void src;
}

// Logo: mantém o arquivo original e cria versões derivadas sem alterar o símbolo.
const originalLogo = fs
  .readdirSync(logoDir)
  .find((f) => /\.(jpe?g|png)$/i.test(f) && !f.startsWith("leia-pereira"));
const logoMaster = path.join(logoDir, "leia-pereira-logo-original.jpg");
if (originalLogo) fs.renameSync(path.join(logoDir, originalLogo), logoMaster);

const { data, info } = await sharp(logoMaster).raw().toBuffer({ resolveWithObject: true });
// Coordenadas de referência foram medidas numa arte de 1024px; escalamos para o tamanho real.
const k = info.width / 1024;
const S = (v) => Math.round(v * k);
const box = (left, top, width, height) => ({ left: S(left), top: S(top), width: S(width), height: S(height) });

// Cor de fundo estimada a partir das bordas da área central da arte.
function sampleBackground() {
  const pts = [
    [120, 880],
    [900, 880],
    [120, 160],
    [512, 940],
  ].map(([x, y]) => [S(x), S(y)]);
  const acc = [0, 0, 0];
  for (const [x, y] of pts) {
    const i = (y * info.width + x) * info.channels;
    acc[0] += data[i];
    acc[1] += data[i + 1];
    acc[2] += data[i + 2];
  }
  return acc.map((v) => v / pts.length);
}
const bg = sampleBackground();
console.log("Fundo da logo (RGB):", bg.map(Math.round).join(","));

// Remove o fundo bordô (unmultiply por luminância) preservando o dourado do símbolo e do lettering.
const out = Buffer.alloc(info.width * info.height * 4);
for (let p = 0; p < info.width * info.height; p++) {
  const i = p * info.channels;
  const r = data[i];
  const g = data[i + 1];
  const b = data[i + 2];
  const dist = Math.max(r - bg[0], g - bg[1], b - bg[2]);
  let a = Math.min(1, Math.max(0, (dist - 48) / 120));
  const o = p * 4;
  if (a <= 0) {
    out[o + 3] = 0;
    continue;
  }
  const un = (c, bc) => Math.min(255, Math.max(0, (c - bc * (1 - a)) / a));
  out[o] = un(r, bg[0]);
  out[o + 1] = un(g, bg[1]);
  out[o + 2] = un(b, bg[2]);
  out[o + 3] = Math.round(a * 255);
}

const transparent = sharp(out, { raw: { width: info.width, height: info.height, channels: 4 } });

// Versão completa (símbolo + nome) recortada nas margens.
await transparent
  .clone()
  .extract(box(132, 205, 760, 570))
  .png()
  .toFile(path.join(logoDir, "leia-pereira-logo.png"));

// Apenas o monograma, para cabeçalho compacto.
await transparent
  .clone()
  .extract(box(262, 210, 482, 400))
  .png()
  .toFile(path.join(logoDir, "leia-pereira-monograma.png"));

// Favicon / ícones com o fundo bordô original.
const icon = await sharp(logoMaster).extract(box(232, 150, 560, 560)).toBuffer();
await sharp(icon).resize(512, 512).png().toFile(path.join(root, "app", "icon.png"));
await sharp(icon).resize(180, 180).png().toFile(path.join(root, "app", "apple-icon.png"));
await sharp(logoMaster).resize(1200, 1200).jpeg({ quality: 88 }).toFile(path.join(logoDir, "leia-pereira-og.jpg"));

console.log("Logo processada.");
