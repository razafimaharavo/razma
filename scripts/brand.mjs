import sharp from "sharp";
const { data, info } = await sharp("scripts/source.png")
  .trim({ threshold: 12 })
  .ensureAlpha()
  .raw()
  .toBuffer({ resolveWithObject: true });
const raw = { width: info.width, height: info.height, channels: 4 };
console.log(raw);
const source = () => sharp(data, { raw });
await source().resize(600).png().toFile("public/logo.png");
await source()
  .extract({
    left: 0,
    top: 0,
    width: Math.round(info.width * 0.262),
    height: info.height,
  })
  .resize(192, 192, { fit: "contain", background: "#00000000" })
  .png()
  .toFile("public/icon.png");
for (let i = 0; i < data.length; i += 4)
  if (data[i + 1] < 75 && data[i + 2] < 105) data.fill(255, i, i + 3);
await source().resize(600).png().toFile("public/night.png");
await sharp({
  create: { width: 1200, height: 630, channels: 3, background: "#102339" },
})
  .composite([{ input: "public/night.png" }])
  .png()
  .toFile("public/share.png");
