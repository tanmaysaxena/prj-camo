import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { compile } from "./compile.js";
import { DEFAULT_TOKENS } from "./paths.js";
import { STYLE_USAGE, styleMain } from "./style.js";
import { validate } from "./validate.js";
const USAGE = `usage:
  camo compile --config <file> [--tokens <file>] [--out <file>] [--check]
  camo validate --config <file> [--tokens <file>]
${STYLE_USAGE}
  camo check style: scan a consumer app for design-system drift (see docs/style-guard.md); exit 0 ok, 1 findings, 2 usage/config error
`;
export { DEFAULT_TOKENS };
function parseArgs(argv) {
    const [command, ...rest] = argv;
    if (command !== "compile" && command !== "validate")
        return `unknown or missing command "${command ?? ""}"`;
    const args = { command, check: false };
    for (let i = 0; i < rest.length; i++) {
        const flag = rest[i];
        if (flag === "--check")
            args.check = true;
        else if (flag === "--config" || flag === "--tokens" || flag === "--out") {
            const value = rest[++i];
            if (value === undefined)
                return `${flag} needs a value`;
            args[flag.slice(2)] = value;
        }
        else
            return `unknown argument "${flag}"`;
    }
    if (!args.config)
        return "--config is required";
    if (args.command === "validate" && (args.out || args.check))
        return "--out/--check apply to compile only";
    if (args.check && !args.out)
        return "--check requires --out";
    return args;
}
function readJson(path, label) {
    let text;
    try {
        text = readFileSync(path, "utf8");
    }
    catch {
        throw new Error(`cannot read ${label} file: ${path}`);
    }
    try {
        return JSON.parse(text);
    }
    catch (e) {
        throw new Error(`${label} file is not valid JSON (${path}): ${e.message}`);
    }
}
/** Runs the CLI; returns the process exit code. */
export async function main(argv, io = { out: console.log, err: console.error }) {
    if (argv[0] === "check") {
        if (argv[1] !== "style") {
            io.err(`camo: unknown check "${argv[1] ?? ""}" (available: style)
${USAGE}`);
            return 2;
        }
        return styleMain(argv.slice(2), DEFAULT_TOKENS, io);
    }
    const args = parseArgs(argv);
    if (typeof args === "string") {
        io.err(`camo: ${args}\n${USAGE}`);
        return 2;
    }
    let config;
    let tokens;
    try {
        config = readJson(resolve(args.config), "config");
        tokens = readJson(resolve(args.tokens ?? DEFAULT_TOKENS), "tokens");
    }
    catch (e) {
        io.err(`camo: ${e.message}`);
        return 2;
    }
    const { errors, warnings } = validate(config, tokens);
    for (const w of warnings)
        io.err(`warning [rule ${w.rule}] ${w.message}`);
    for (const e of errors)
        io.err(`error [rule ${e.rule}] ${e.message}`);
    if (errors.length > 0) {
        io.err(`camo: ${errors.length} error(s)`);
        return 1;
    }
    if (args.command === "validate") {
        io.out(`ok (${warnings.length} warning(s))`);
        return 0;
    }
    const css = compile(config, tokens);
    if (!args.out) {
        process.stdout.write(css);
        return 0;
    }
    const outPath = resolve(args.out);
    if (args.check) {
        const current = existsSync(outPath) ? readFileSync(outPath, "utf8") : null;
        if (current !== css) {
            io.err(`camo: ${args.out} is ${current === null ? "missing" : "out of date"}; run camo compile`);
            return 1;
        }
        io.out(`${args.out} is up to date`);
        return 0;
    }
    writeFileSync(outPath, css, "utf8");
    io.out(`wrote ${args.out}`);
    return 0;
}
