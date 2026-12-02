// Cache-busting za statične stranice iz public/ (cjenik, vodič, pravne stranice).
//
// Hosting šalje CSS s Cache-Control: max-age=604800 (7 dana), pa bi preglednici nakon
// promjene legal.css i dalje koristili staru verziju. Ovaj Vite plugin nakon builda u svim
// dist/*.html datotekama postavi "?v=<hash sadržaja>" na linkove prema datotekama iz
// ASSETS — svaka promjena datoteke daje novu adresu i preglednik je odmah učita.
// Vite te HTML-ove ne obrađuje sam jer dolaze iz public/.
import { readFileSync, writeFileSync, readdirSync } from 'node:fs'
import { createHash } from 'node:crypto'
import { join } from 'node:path'

const ASSETS = ['legal.css']

function escapeRegExp(s) {
  return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

export function cacheBustPlugin() {
  let outDir = 'dist'
  return {
    name: 'kulin-cache-bust',
    apply: 'build',
    configResolved(config) {
      outDir = config.build.outDir
    },
    closeBundle() {
      const hashes = ASSETS.map(asset => {
        const hash = createHash('sha256').update(readFileSync(join(outDir, asset))).digest('hex').slice(0, 10)
        // Hvata /legal.css, /legal.css?v=3 itd. unutar href="..."
        return { pattern: new RegExp(`(href="/${escapeRegExp(asset)})(\\?v=[^"]*)?"`, 'g'), hash }
      })

      for (const file of readdirSync(outDir).filter(f => f.endsWith('.html'))) {
        const path = join(outDir, file)
        const html = readFileSync(path, 'utf-8')
        let out = html
        for (const { pattern, hash } of hashes) out = out.replace(pattern, `$1?v=${hash}"`)
        if (out !== html) writeFileSync(path, out, 'utf-8')
      }
    },
  }
}
