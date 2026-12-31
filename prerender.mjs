import { build } from 'vite'
import { readFile, writeFile } from 'node:fs/promises'
import { createElement } from 'react'
import { renderToString } from 'react-dom/server'

await build({
  configFile: false,
  esbuild: { jsx: 'automatic' },
  build: {
    ssr: 'src/daybook.tsx',
    outDir: 'node_modules/.cache/thedays-ssr',
    copyPublicDir: false,
    rollupOptions: { output: { entryFileNames: 'daybook.mjs' } },
  },
})
const { Daybook } =
  await import('./node_modules/.cache/thedays-ssr/daybook.mjs')
const html = await readFile('dist/index.html', 'utf8')
await writeFile(
  'dist/index.html',
  html.replace(
    '<div id="app"></div>',
    () => '<div id="app">' + renderToString(createElement(Daybook)) + '</div>',
  ),
)
