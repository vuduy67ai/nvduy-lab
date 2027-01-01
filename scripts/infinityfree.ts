import { copyFileSync, readFileSync, renameSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import type { Plugin } from 'vite'
import { pages } from '../src/metadata'

// InfinityFree supplies PHP even on new free subdomains. The compiled app and its
// worker remain static. Only the HTML, robots and sitemap need the actual host.
export function infinityFree(): Plugin {
  let scripts = ''
  return {
    name: 'nvduy-infinityfree',
    apply: 'build',
    enforce: 'post',
    configResolved(config) {
      if (config.mode === 'infinityfree' && config.base === '/')
        scripts = join(config.root, 'scripts')
    },
    writeBundle({ dir }) {
      if (!scripts || !dir) return
      const template = join(dir, 'index.html')
      const html = readFileSync(template, 'utf8')
        .replace(/<title>.*?<\/title>/, '<title><?= $title ?></title>')
        .replace(
          /<meta\s+name="description"[^>]+>/,
          '<meta name="description" content="<?= $description ?>" />',
        )
        .replace(
          /<meta name="robots"[^>]+>/,
          '<meta name="robots" content="<?= $found ? \'index,follow\' : \'noindex\' ?>" />',
        )
        .replace(
          /<meta property="og:title"[^>]+>/,
          '<meta property="og:title" content="<?= $title ?>" />',
        )
        .replace(
          /<meta property="og:description"[^>]+>/,
          '<meta property="og:description" content="<?= $description ?>" />',
        )
        .replace(
          '</head>',
          `<link rel="canonical" href="<?= $canonical ?>" />
    <meta property="og:url" content="<?= $canonical ?>" />
    <meta property="og:image" content="<?= labEscape($origin) ?>/brand/social.png" />
    <meta property="og:image:width" content="1200" />
    <meta property="og:image:height" content="630" />
    <meta property="og:image:alt" content="NVDUY LAB và biểu đồ các lượt trộn của Merge Sort" />
    <meta name="twitter:card" content="summary_large_image" />
  </head>`,
        )
      if (!html.includes('<?= $title ?>') || !html.includes('<?= $description ?>'))
        throw new Error('Thiếu metadata.')
      const head = readFileSync(join(scripts, 'infinityfree.php'), 'utf8').replace(
        '@@PAGES@@',
        () => JSON.stringify(Object.fromEntries(pages), null, 2),
      )
      writeFileSync(template, head + html)
      renameSync(template, join(dir, 'index.php'))
      copyFileSync(join(scripts, 'infinityfree.htaccess'), join(dir, '.htaccess'))
      copyFileSync(join(scripts, 'social.png'), join(dir, 'brand', 'social.png'))
    },
  }
}
