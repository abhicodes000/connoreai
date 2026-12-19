import * as esbuild from "esbuild"
import { cp, mkdir, writeFile } from "node:fs/promises"
import { join } from "node:path"

const root = ".vercel/output"
const func = join(root, "functions/api/waitlist.func")

await mkdir(func, { recursive: true })
await esbuild.build({
  entryPoints: ["api/waitlist.js"],
  bundle: true,
  platform: "node",
  format: "cjs",
  target: "node22",
  outfile: join(func, "index.js"),
  footer: { js: "module.exports = module.exports.default || module.exports;" },
})
await writeFile(join(func, "package.json"), JSON.stringify({ type: "commonjs" }))
await writeFile(
  join(func, ".vc-config.json"),
  JSON.stringify(
    {
      runtime: "nodejs22.x",
      handler: "index.js",
      launcherType: "Nodejs",
      shouldAddHelpers: true,
      maxDuration: 15,
    },
    null,
    2,
  ),
)
await writeFile(
  join(root, "config.json"),
  JSON.stringify(
    {
      version: 3,
      routes: [{ handle: "filesystem" }, { src: "/(.*)", dest: "/index.html" }],
    },
    null,
    2,
  ),
)
await cp("dist", join(root, "static"), { recursive: true })
console.log("output ready")
