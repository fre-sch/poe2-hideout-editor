import * as fs from "node:fs"
import { defineConfig } from "vite"

export default defineConfig({
  // GitHub Pages serves the project from a subdirectory, not the domain root.
  base: "/poe2-hideout-editor/",
  // One page and no routes, so an unknown path is a 404 and not the editor.
  appType: "mpa",
  plugins: [google_site_verification(), public_files_stay_served()],
  // Preact components are JSX; the automatic runtime needs no plugin.
  esbuild: {
    jsx: "automatic",
    jsxImportSource: "preact",
  },
  server: {
    // A second change within 50 ms is dropped by the watcher, and a finished
    // branch writes a file twice. Without this the first one stays served.
    watch: {
      awaitWriteFinish: { stabilityThreshold: 100, pollInterval: 20 },
    },
  },
  build: {
    // The deployed application is not the source, see
    // wiki/decisions/build-step-and-preact-app.md
    sourcemap: true,
  },
})

/**
 * Google Search Console proves ownership of a site by a tag in the head of the
 * page it serves at the property root.
 *
 * The token is injected at build rather than written into `index.html`, so that
 * a fork of this repository builds the same page without inheriting an
 * ownership claim it cannot use. The deploy workflow passes the repository
 * variable; a build without it -- a fork's, and every local one -- gets no tag.
 *
 * Read from `process.env` and not `import.meta.env`: the config runs in Node,
 * and a `VITE_`-prefixed name would put the value in the client bundle for the
 * sake of putting it in the head.
 */
function google_site_verification() {
  const token = process.env.GOOGLE_SITE_VERIFICATION
  return {
    name: "google-site-verification",
    transformIndexHtml() {
      if (!token) return []
      return [
        {
          tag: "meta",
          attrs: { name: "google-site-verification", content: token },
          injectTo: "head",
        },
      ]
    },
  }
}

/** How long a deleted file may take to come back, in milliseconds. */
const RECREATED_WITHIN = 300

/** How long `public/` has to be quiet before the page reloads. */
const SETTLED_AFTER = 500

/**
 * Keeps the dev server in step with `public/`.
 *
 * Vite lists the files there once and follows the watcher from then on. A quick
 * branch switch deletes and recreates them, the watcher can miss that one came
 * back, and the file is a 404 until the server restarts. So a deleted file is
 * looked for again.
 *
 * Vite reloads the page for changed code only. The editor holds on to the data
 * it has fetched, so a change to that reloads the page too, once for all files.
 */
function public_files_stay_served() {
  return {
    name: "public-files-stay-served",
    configureServer({ config, watcher, ws }) {
      const is_public = (file) => file.startsWith(`${config.publicDir}/`)

      let reload = null
      const reload_when_settled = (file) => {
        if (!is_public(file)) return
        clearTimeout(reload)
        reload = setTimeout(
          () => ws.send({ type: "full-reload" }),
          SETTLED_AFTER,
        )
      }

      watcher.on("unlink", (file) => {
        if (!is_public(file)) return
        setTimeout(() => {
          if (fs.existsSync(file)) watcher.emit("add", file)
        }, RECREATED_WITHIN)
      })
      watcher.on("add", reload_when_settled)
      watcher.on("change", reload_when_settled)
    },
  }
}
