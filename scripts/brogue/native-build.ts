import { spawn } from "node:child_process"
import { mkdir, mkdtemp, readdir, rm } from "node:fs/promises"
import { dirname, resolve } from "node:path"

export type NativeBuildOptions = {
  repo: string
  output: string
}

const run = async ({
  command,
  args,
  cwd,
}: {
  command: string
  args: string[]
  cwd: string
}): Promise<void> => {
  const code = await new Promise<number | null>((resolve, reject) =>
    spawn(command, args, { cwd, stdio: "inherit" })
      .on("error", reject)
      .on("close", resolve),
  )
  if (code !== 0) {
    throw new Error(`${command} failed with status ${code}`)
  }
}

export const buildNative = async ({
  repo: repoInput,
  output: outputInput,
}: NativeBuildOptions): Promise<void> => {
  const repo = resolve(repoInput)
  const output = resolve(outputInput)
  await mkdir(dirname(output), { recursive: true })
  await mkdir(`${repo}/bin`, { recursive: true })
  const temporaryDirectory = await mkdtemp(
    `${dirname(output)}/brogue-native-build-`,
  )
  try {
    await run({
      command: "make",
      args: ["GRAPHICS=NO", "TERMINAL=NO", "RELEASE=YES", "-j4"],
      cwd: repo,
    })
    await run({
      command: "cc",
      args: [
        "-DDATADIR=.",
        "-Isrc/brogue",
        "-Isrc/platform",
        "-Isrc/variants",
        "-std=c99",
        "-O2",
        "-c",
        "src/platform/native_dump.c",
        "-o",
        `${temporaryDirectory}/native_dump.o`,
      ],
      cwd: repo,
    })
    await run({
      command: "cc",
      args: [
        "-DENGINE_DUMP_ONLY",
        "-DDATADIR=.",
        "-Isrc/brogue",
        "-Isrc/platform",
        "-Isrc/variants",
        "-std=c99",
        "-O2",
        "-c",
        "src/platform/engine_wrapper.c",
        "-o",
        `${temporaryDirectory}/engine_wrapper.o`,
      ],
      cwd: repo,
    })

    const objects = (await readdir(`${repo}/src/brogue`))
      .filter((name) => name.endsWith(".o"))
      .map((name) => `src/brogue/${name}`)
    const variants = (await readdir(`${repo}/src/variants`))
      .filter((name) => name.endsWith(".o"))
      .map((name) => `src/variants/${name}`)
    await run({
      command: "cc",
      args: [
        "-O2",
        "-o",
        output,
        ...objects,
        ...variants,
        "src/platform/platformdependent.o",
        "src/platform/null-platform.o",
        `${temporaryDirectory}/engine_wrapper.o`,
        `${temporaryDirectory}/native_dump.o`,
        "-lm",
      ],
      cwd: repo,
    })
  } finally {
    await rm(temporaryDirectory, { recursive: true, force: true })
  }
}

export const main = async (args = process.argv.slice(2)): Promise<void> => {
  const [output, repo = "vendor/brogue-ce"] = args
  if (!output || args.length > 2) {
    throw new Error("usage: pnpm brogue:native OUTPUT [BROGUE_REPO]")
  }
  await buildNative({ repo, output })
}

if (import.meta.main) await main()
