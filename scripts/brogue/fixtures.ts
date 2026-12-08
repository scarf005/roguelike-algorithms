import { spawnSync } from "node:child_process"
import { mkdir, writeFile } from "node:fs/promises"
import { resolve } from "node:path"
import { UPSTREAM_COMMIT } from "../../src/brogue/types.ts"
import type { RngVector } from "../../src/brogue/engine.ts"

const seeds = [
  "1",
  "12345",
  "4294967295",
  "4294967296",
  "18446744073709551614",
  "18446744073709551615",
]
const args = process.argv.slice(2)
const [binaryInput, outputDirectory = "src/brogue/fixtures"] = args
if (!binaryInput || args.length > 2) {
  throw new Error(
    "usage: pnpm brogue:fixtures NATIVE_BINARY [OUTPUT_DIRECTORY]",
  )
}
const binary = resolve(binaryInput)
const runNative = (args: string[]) => {
  const result = spawnSync(binary, args, {
    encoding: "utf8",
    stdio: ["ignore", "pipe", "inherit"],
    maxBuffer: 256 * 1024 * 1024,
  })
  if (result.status !== 0) {
    throw new Error(`native dump failed: ${args.join(" ")}`)
  }
  return result.stdout
}

type NativeDump = {
  upstreamCommit: string
  variant: string
  boundary: string
  width: number
  height: number
  terrainOrder: string[]
  final: { terrain: number[][] }
}
await mkdir(outputDirectory, { recursive: true })
for (const seed of seeds) {
  for (const depth of [1, 13, 26]) {
    const dump = JSON.parse(runNative([seed, String(depth)])) as NativeDump
    if (dump.upstreamCommit !== UPSTREAM_COMMIT || dump.variant !== "brogue") {
      throw new Error(
        "Native fixture binary is not the pinned standard Brogue CE wrapper.",
      )
    }
    await writeFile(
      `${outputDirectory}/${seed}-${depth}.json`,
      JSON.stringify({
        schemaVersion: 1,
        upstreamCommit: dump.upstreamCommit,
        variant: dump.variant,
        boundary: dump.boundary,
        seed,
        depth,
        width: dump.width,
        height: dump.height,
        terrainOrder: dump.terrainOrder,
        terrain: dump.final.terrain,
        source: "independent native dump-only Brogue CE wrapper",
      }) + "\n",
    )
  }
}

const vectors: RngVector[] = []
for (const seed of seeds.filter((seed) => seed !== "18446744073709551614")) {
  for (const stream of [0, 1]) {
    vectors.push(
      JSON.parse(runNative(["--rng", seed, String(stream), "32"])) as RngVector,
    )
  }
}
await writeFile(
  `${outputDirectory}/rng-vectors.json`,
  JSON.stringify({
    schemaVersion: 1,
    upstreamCommit: UPSTREAM_COMMIT,
    source: {
      path: "src/brogue/Math.c",
      functions: ["seedRandomGenerator", "rand_range", "range"],
      boundedRange: [0, 2147483646],
    },
    count: 32,
    vectors,
  }) + "\n",
)
