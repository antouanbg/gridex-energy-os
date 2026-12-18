import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";
import { resolve } from "node:path";
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { sectionPaths, legacyPaths } from './app/lib/routes';

const release = process.env.GITHUB_SHA || execFileSync('git',['rev-parse','HEAD'],{encoding:'utf8'}).trim();

export default defineConfig({
  root: "github-pages",
  base: "/",
  publicDir: "../public",
  plugins: [react(), {
    name:'gridex-section-pages',
    transformIndexHtml(html) { return html.replace('</head>',`<meta name="gridex-release" content="${release}"></head>`); },
    closeBundle() {
      const root=resolve(import.meta.dirname,'dist-pages');
      const html=readFileSync(resolve(root,'index.html'),'utf8');
      // These generated route shells are not translations of the landing pages.
      const sectionHtml=html.replace(/^[ \t]*<link rel="(?:canonical|alternate)"[^>]*>\r?\n/gm,'');
      const noindexHtml=sectionHtml.replace('</head>','<meta name="robots" content="noindex"></head>');
      const publicHtml=(path: string, title: string) => sectionHtml
        .replace(/<title>[^<]+<\/title>/, `<title>${title}</title>`)
        .replace(/(<meta property="og:url" content=")[^"]+/, `$1https://gridex.tech${path}`)
        .replace(/(<meta property="og:title" content=")[^"]+/, `$1${title}`)
        .replace('</head>',`<link rel="canonical" href="https://gridex.tech${path}" /></head>`);
      const demoHomeHtml=publicHtml('/demo/','Демо: професионален EMS за управление на енергията | GrideX');
      const aboutHtml=publicHtml('/about/','Професионален EMS за управление на енергията | GrideX');
      for(const path of new Set([...Object.values(sectionPaths),...Object.values(legacyPaths)])) {
        const demoDirectory=resolve(root,'./demo'+path);
        mkdirSync(demoDirectory,{recursive:true});
        writeFileSync(resolve(demoDirectory,'index.html'),path==='/'?demoHomeHtml:noindexHtml);
        if(path==='/')continue;
        const directory=resolve(root,'.'+path);
        mkdirSync(directory,{recursive:true});
        const publicPage=path==='/about/';
        writeFileSync(resolve(directory,'index.html'),publicPage?aboutHtml:noindexHtml);
      }
      // GitHub Pages serves this shell at private, site-scoped deep links.
      // The original URL is preserved; client auth and API authorization still apply.
      writeFileSync(resolve(root,'404.html'),noindexHtml);
      writeFileSync(resolve(root,'release.json'),JSON.stringify({id:release}));
    },
  }],
  build: {
    outDir: "../dist-pages",
    emptyOutDir: true,
    rollupOptions: {
      input: {
        bg: resolve(import.meta.dirname, "github-pages/index.html"),
        en: resolve(import.meta.dirname, "github-pages/en/index.html"),
      },
    },
  },
});
