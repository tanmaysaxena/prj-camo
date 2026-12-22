// Builds the one package that projects install from a release tag: tokens, CSS, schemas and the `camo` command.
//   node scripts/build-release.mjs <empty output folder>     (build @prjx/camo-cli first)
import { cpSync, existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const read = (p) => JSON.parse(readFileSync(join(root, p, "package.json"), "utf8"));
const tokens = read("packages/tokens");
const cli = read("packages/cli");

const out = process.argv[2] && resolve(process.argv[2]);
if (!out) throw new Error("usage: node scripts/build-release.mjs <empty output folder>");
if (existsSync(out) && readdirSync(out).length) throw new Error(`${out} is not empty`);
if (tokens.version !== cli.version) throw new Error(`versions differ: tokens ${tokens.version}, cli ${cli.version}`);
if (!existsSync(join(root, "packages/cli/dist/cli.js"))) throw new Error("build @prjx/camo-cli first");

const dependencies = { ...cli.dependencies };
delete dependencies["@prjx/camo-tokens"]; // the tokens are this same package

mkdirSync(out, { recursive: true });
for (const file of tokens.files) cpSync(join(root, "packages/tokens", file), join(out, file), { recursive: true });
for (const dir of ["bin", "dist"]) cpSync(join(root, "packages/cli", dir), join(out, dir), { recursive: true });
cpSync(join(root, "LICENSE"), join(out, "LICENSE"));
cpSync(join(root, "README.md"), join(out, "README.md"));

const { name, version, type, exports, license, author, repository, homepage, bugs } = tokens;
const manifest = {
  name, version, type,
  description: "Camo design tokens, base CSS, config schemas and the camo command.",
  license, author, repository, homepage, bugs, exports,
  bin: cli.bin,
  ...(Object.keys(dependencies).length ? { dependencies } : {}),
};
writeFileSync(join(out, "package.json"), JSON.stringify(manifest, null, 2) + "\n");
console.log(`built ${name}@${version} in ${out}`);
