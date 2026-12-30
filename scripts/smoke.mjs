// Checks a finished build (dist/) without a browser: the page holds the plain version with every
// project, and every file the content and the desk ask for was published. Run after `npm run build`.
import { readFileSync, existsSync } from "node:fs";

const fail = [];
const html = readFileSync("dist/index.html", "utf8");
const content = readFileSync("src/content/projects.ts", "utf8");
const desk = readFileSync("src/scene/Desk.ts", "utf8");

const plain = html.match(/<noscript>([\s\S]*?)<\/noscript>/)?.[1];
if (!plain) fail.push("dist/index.html has no <noscript> plain version");

// Every project name and the "what I'm looking for" line reach the plain version.
for (const [, name] of content.matchAll(/^\s{4}name: "([^"]+)"/gm)) {
  if (plain && !plain.includes(name)) fail.push(`plain version is missing ${name}`);
}
const seeking = content.match(/seeking: "([^"]*)"/)?.[1];
if (seeking && plain && !plain.includes(seeking)) fail.push("plain version is missing the seeking line");

// Every picture and file the content names, and the desk's model and pictures.
const files = [...content.matchAll(/(?:img|photo|resume): "([^"]+)"/g)].map((m) => m[1]);
files.push("desk/desk.glb", "og.jpg", "404.html");
for (const [, name] of desk.matchAll(/picture\(\s*[`"]([a-z-]+)(\$\{HALF\})?[`"]/g)) {
  files.push(`desk/${name}.webp`);
  if (desk.includes(`picture(\`${name}\${HALF}\``)) files.push(`desk/${name}-half.webp`);
}
for (const f of files) if (!existsSync(`dist/${f}`)) fail.push(`dist/${f} is missing`);

if (fail.length) {
  console.error(fail.map((f) => `✗ ${f}`).join("\n"));
  process.exit(1);
}
console.log(`✓ plain version and ${files.length} files present`);
