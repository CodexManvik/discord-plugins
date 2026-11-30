import { Marked } from 'marked';
import { href, REPO } from './paths';
import { plugins, readDoc, type Plugin } from './plugins';

const names = plugins.map((p) => p.name).join('|');

function link(url: string, plugin: Plugin) {
  const sibling = new RegExp(`^\\.\\./(${names})/?$`).exec(url);
  if (sibling) return href(`plugins/${sibling[1]}/`);
  if (/(^|\/)LICENSE$/.test(url)) return `${REPO}/blob/main/LICENSE`;
  // The READMEs link the file on the published site; here it is the same file, relative.
  if (url.endsWith(`/discord-plugins/download/${plugin.file}`)) return href(`download/${plugin.file}`);
  return url;
}

function render(markdown: string, plugin: Plugin, shift: number) {
  const marked = new Marked({
    walkTokens(token) {
      if (token.type === 'link') token.href = link(token.href, plugin);
      if (token.type === 'heading') token.depth = Math.min(6, token.depth + shift);
    },
  });
  return (marked.parse(markdown.replace(/^(#+) License$/gm, '$1 Licence')) as string)
    .replaceAll('©', '<span class="copy">©</span>')
    .replace(/<table>/g, '<div class="table-scroll" tabindex="0"><table>')
    .replace(/<\/table>/g, '</table></div>')
    .replaceAll(`<a href="${href('download/')}`, `<a download href="${href('download/')}`);
}

export const readme = (plugin: Plugin) =>
  render(
    readDoc(plugin.name, 'README.md')
      .replace(/^# .*\n/, '')
      .replace(/^!\[Tests\].*\n/m, '')
      .replace(/<!--[\s\S]*?-->/g, '')
      // The page has its own three install steps above the README.
      .replace(/^## Install\n[\s\S]*?(?=^## )/m, ''),
    plugin,
    0,
  );

export const changelog = (plugin: Plugin) => render(readDoc(plugin.name, 'CHANGELOG.md').replace(/^# .*\n/, ''), plugin, 1);
