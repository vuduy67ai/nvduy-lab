import { readFileSync, writeFileSync, mkdirSync, copyFileSync, rmSync } from 'node:fs'
import { join, dirname } from 'node:path'
import { pages } from '../src/metadata'
import type { Plugin } from 'vite'

const githubPages = new URL('https://vuduy67ai.github.io/nvduy-lab/')

// Write one HTML file per page with its own title, description and permanent URL.
// `--mode github` targets GitHub Pages. LAB_ORIGIN targets Apache at the root of a domain.
export function publicMetadata(): Plugin {
  let root = ''
  let site = ''
  let github = false
  return {
    name: 'nvduy-metadata',
    apply: 'build',
    enforce: 'post',
    configResolved(config) {
      github = config.mode === 'github'
      if (github) {
        if (config.base !== githubPages.pathname)
          throw Error('Bản GitHub Pages cần --base=' + githubPages.pathname)
        site = githubPages.href.slice(0, -1)
      } else {
        if (!process.env.LAB_ORIGIN || config.base !== '/') return
        const url = new URL(process.env.LAB_ORIGIN)
        if (
          url.protocol !== 'https:' ||
          url.pathname !== '/' ||
          url.search ||
          url.hash ||
          url.username ||
          url.password
        )
          throw Error('LAB_ORIGIN cần là tên miền HTTPS ở thư mục gốc.')
        site = url.origin
      }
      root = join(config.root, 'scripts')
    },
    writeBundle(options) {
      const out = options.dir
      if (!site || !out) return
      const html = readFileSync(join(out, 'index.html'), 'utf8')
      const routes = Array.from(pages.keys())
      const escape = (s: string) =>
        s.replaceAll('&', '&amp;').replaceAll('"', '&quot;').replaceAll('<', '&lt;')
      // GitHub Pages serves `thu-vien.html` at `/thu-vien`. Apache needs the rewrite rule below.
      const folder = github ? out : join(out, '_routes')
      for (const [path, meta] of pages) {
        const file = path === '/' ? join(out, 'index.html') : join(folder, path.slice(1) + '.html')
        const title = escape(meta.title) + ' · NVDUY LAB'
        const description = escape(meta.description)
        const url = site + path
        const page = html
          .replace(/<title>.*?<\/title>/, '<title>' + title + '</title>')
          .replace(
            /<meta\s+name="description"[^>]+>/,
            '<meta name="description" content="' + description + '" />',
          )
          .replace(
            /<meta property="og:title"[^>]+>/,
            '<meta property="og:title" content="' + title + '" />',
          )
          .replace(
            /<meta property="og:description"[^>]+>/,
            '<meta property="og:description" content="' + description + '" />',
          )
          .replace(
            '</head>',
            `<link rel="canonical" href="${url}" />
       <meta property="og:url" content="${url}" />
       <meta property="og:image" content="${site}/brand/social.png" />
       <meta property="og:image:width" content="1200" />
       <meta property="og:image:height" content="630" />
       <meta property="og:image:alt" content="NVDUY LAB và biểu đồ các lượt trộn của Merge Sort" />
       <meta name="twitter:card" content="summary_large_image" />
       </head>`,
          )
        mkdirSync(dirname(file), { recursive: true })
        writeFileSync(file, page)
      }
      copyFileSync(join(root, 'social.png'), join(out, 'brand/social.png'))
      writeFileSync(
        join(out, 'sitemap.xml'),
        [
          '<?xml version="1.0" encoding="UTF-8"?>',
          '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
          ...routes.map((path) => '<url><loc>' + site + path + '</loc></url>'),
          '</urlset>',
        ].join('\n'),
      )
      const config = join(out, '.htaccess')
      if (github) {
        // Served with status 404 for unknown paths. The app then shows its own error page.
        writeFileSync(
          join(out, '404.html'),
          html
            .replace(/<title>.*?<\/title>/, '<title>Không tìm thấy trang · NVDUY LAB</title>')
            .replace(/<meta name="robots"[^>]+>/, '<meta name="robots" content="noindex" />'),
        )
        rmSync(config)
        return
      }
      writeFileSync(
        join(out, 'robots.txt'),
        'User-agent: *\nDisallow: /_routes/\nSitemap: ' + site + '/sitemap.xml\n',
      )
      const direct = routes
        .filter((path) => path !== '/')
        .map((path) => path.slice(1))
        .join('|')
      const apache = readFileSync(config, 'utf8').replace(
        'RewriteRule ^ index.html [L]',
        'RewriteRule ^(' + direct + ')/?$ _routes/$1.html [END]\nErrorDocument 404 /index.html',
      )
      writeFileSync(config, apache)
    },
  }
}
