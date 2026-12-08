import { spawnSync } from "node:child_process"
import { writeFile } from "node:fs/promises"

const args = process.argv.slice(2)
const [seed, depth, output, binary] = args
if (!seed || !depth || !output || !binary || args.length > 4) {
  throw new Error(
    "usage: node scripts/brogue/native.ts SEED DEPTH OUTPUT NATIVE_BINARY",
  )
}
const result = spawnSync(binary, [seed, depth], {
  stdio: ["ignore", "pipe", "inherit"],
  maxBuffer: 256 * 1024 * 1024,
})
if (result.status !== 0) {
  throw new Error(`native dump failed with status ${result.status}`)
}
await writeFile(output, result.stdout)
