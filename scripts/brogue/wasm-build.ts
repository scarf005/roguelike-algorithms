import { spawnSync } from "node:child_process"
import { mkdir, readdir, readFile, writeFile } from "node:fs/promises"

const emcc = process.env.EMCC
if (!emcc) throw new Error("set EMCC to the Emscripten compiler path")
const version = spawnSync(emcc, ["--version"], { encoding: "utf8" })
const versionText = version.stdout ?? ""
if (version.status !== 0 || !versionText.includes("4.0.10")) {
  throw new Error(`Expected Emscripten 4.0.10 at ${emcc}; got ${versionText}`)
}

await mkdir("public/brogue", { recursive: true })
const sourceRoot = "vendor/brogue-ce/src"
const sources = [
  ...(await readdir(`${sourceRoot}/brogue`))
    .filter((name) => name.endsWith(".c"))
    .map((name) => `${sourceRoot}/brogue/${name}`)
    .sort(),
  `${sourceRoot}/variants/GlobalsBrogue.c`,
  `${sourceRoot}/variants/GlobalsBulletBrogue.c`,
  `${sourceRoot}/variants/GlobalsRapidBrogue.c`,
  `${sourceRoot}/platform/main.c`,
  `${sourceRoot}/platform/platformdependent.c`,
  `${sourceRoot}/platform/null-platform.c`,
  `${sourceRoot}/platform/engine_wrapper.c`,
]
const result = spawnSync(
  emcc,
  [
    "-DDATADIR=.",
    '-DBROGUE_EXTRA_VERSION=""',
    `-I${sourceRoot}/brogue`,
    `-I${sourceRoot}/platform`,
    `-I${sourceRoot}/variants`,
    "-std=c99",
    "-O2",
    ...sources,
    "-lm",
    "-sMODULARIZE=1",
    "-sEXPORT_ES6=1",
    "-sEMIT_EMSCRIPTEN_LICENSE=1",
    "-sENVIRONMENT=web,worker,node",
    "-sSTACK_SIZE=8388608",
    "-sINITIAL_MEMORY=33554432",
    "-sALLOW_MEMORY_GROWTH=1",
    '-sEXPORTED_FUNCTIONS=["_engine_generate","_engine_set_mode","_engine_result_ptr","_engine_result_len","_engine_rng_vectors"]',
    '-sEXPORTED_RUNTIME_METHODS=["UTF8ToString"]',
    "-o",
    "public/brogue/brogue.js",
  ],
  { stdio: "inherit", env: { PATH: process.env.PATH ?? "" } },
)
if (result.status !== 0) {
  throw new Error(`Emscripten failed with status ${result.status}`)
}
const provenance =
  "Generated from modified Brogue CE src/brogue/Architect.c, src/brogue/RogueMain.c, src/brogue/Math.c and src/platform/engine_wrapper.c; upstream commit 1ba4240b7a928ddf0ffb772717bf1d433cd63804; Copyright 2012 Brian Walker; AGPL-3.0-or-later; Emscripten 4.0.10."
const generated = await readFile("public/brogue/brogue.js", "utf8")
await writeFile("public/brogue/brogue.js", `/* ${provenance} */\n${generated}`)
await writeFile("public/brogue/PROVENANCE.md", `${provenance}\n`)
