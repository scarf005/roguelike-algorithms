import { readFile, writeFile } from "node:fs/promises"

const [seed, depth, output] = process.argv.slice(2)
if (!seed || !depth || !output) {
  throw new Error("usage: wasm.ts SEED DEPTH OUTPUT")
}
const value = BigInt(seed)
const modulePath = new URL("../../public/brogue/brogue.js", import.meta.url)
const imported = (await import(modulePath.href)) as {
  default: (options: { wasmBinary: Uint8Array }) => Promise<{
    _engine_generate: (hi: number, lo: number, depth: number) => number
    _engine_result_ptr: () => number
    _engine_result_len: () => number
    UTF8ToString: (ptr: number, len: number) => string
  }>
}
const wasmBinary = await readFile(
  new URL("../../public/brogue/brogue.wasm", import.meta.url),
)
const module = await imported.default({ wasmBinary })
if (
  !module._engine_generate(
    Number(value >> 32n),
    Number(value & 0xffff_ffffn),
    Number(depth),
  )
) {
  throw new Error("WASM rejected seed/depth")
}
await writeFile(
  output,
  module.UTF8ToString(module._engine_result_ptr(), module._engine_result_len()),
)
