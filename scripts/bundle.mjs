import { mkdirSync, cpSync, readFileSync, writeFileSync } from "node:fs";
const pkg = JSON.parse(readFileSync("package.json"));
const lock = JSON.parse(readFileSync("package-lock.json"));
const mail = lock.packages["node_modules/nodemailer"];
if (mail.dependencies) throw Error("Review runtime dependencies");
const dir = "release/" + Date.now();
mkdirSync(dir, { recursive: true });
for (const file of ["dist", "out", "app.js"])
  cpSync(file, dir + "/" + file, {
    recursive: true,
    filter: (f) => !f.endsWith(".tsbuildinfo"),
  });
const runtime = {
  name: pkg.name,
  version: pkg.version,
  engines: pkg.engines,
  main: "app.js",
  private: true,
  scripts: { start: "node app.js" },
  dependencies: { nodemailer: mail.version },
};
writeFileSync(dir + "/package.json", JSON.stringify(runtime, null, 2));
writeFileSync(
  dir + "/package-lock.json",
  JSON.stringify(
    {
      name: pkg.name,
      version: pkg.version,
      lockfileVersion: 3,
      requires: true,
      packages: { "": runtime, "node_modules/nodemailer": mail },
    },
    null,
    2,
  ),
);
console.log(dir);
