import { readdir, readFile } from 'node:fs/promises';
import path from 'node:path';
import MarkdownIt from 'markdown-it';
import texmath from 'markdown-it-texmath';
import katex from 'katex';
import hljs from 'highlight.js';
import { parseDocument, parseBoolean } from './content.mjs';

const escape = value => String(value).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

function automaticSummary(body) {
  const tokens = new MarkdownIt({ html: false }).parse(body, {});
  for (let index = 1; index < tokens.length; index++) {
    if (tokens[index].type !== 'inline' || tokens[index - 1].type !== 'paragraph_open') continue;
    const text = (tokens[index].children || []).filter(token => token.type !== 'image').map(token => token.type === 'softbreak' ? ' ' : token.content).join('').replace(/\s+/g, ' ').trim();
    if (text) return text.length > 160 ? text.slice(0, 157).trimEnd() + '…' : text;
  }
  return '';
}

export async function loadNotes(directory) {
  const filenames = (await readdir(directory).catch(error => { if (error.code === 'ENOENT') return []; throw error; })).filter(filename => filename.endsWith('.md'));
  const notes = [];
  for (const filename of filenames) {
    const id = filename.slice(0, -3);
    const file = `notes/${filename}`;
    if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(id)) throw new Error(`${file}: Filename must use lowercase letters, numbers, and hyphens, for example my-note.md`);
    const source = (await readFile(path.join(directory, filename), 'utf8')).replace(/^\uFEFF/, '').replace(/\r\n/g, '\n');
    const { metadata, body } = parseDocument(source, ['title', 'date', 'summary', 'tags', 'draft'], ['title', 'date'], file);
    const draft = parseBoolean(metadata.draft, 'draft', file);
    if (draft) continue;
    const date = new Date(metadata.date);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(metadata.date) || !Number.isFinite(date.getTime()) || date.toISOString().slice(0, 10) !== metadata.date) throw new Error(`${file}: date must be a valid YYYY-MM-DD date, for example date: 2026-01-15`);
    notes.push({ id, ...metadata, draft, sourceFile: file, summary: metadata.summary || automaticSummary(body), tags: (metadata.tags || '').split(/[,，]/).map(tag => tag.trim()).filter(Boolean), body, source });
  }
  return notes.sort((a, b) => b.date.localeCompare(a.date) || a.id.localeCompare(b.id));
}

export function renderMarkdown(note, notes, page, relativeLink, { contentsLabel = 'Contents', sourceFile = note.sourceFile || `notes/${note.id}.md`, routes = new Map() } = {}) {
  const md = new MarkdownIt({ html: false, linkify: false, typographer: false }).use(texmath, {
    engine: katex,
    delimiters: 'dollars',
    katexOptions: { throwOnError: true, trust: false, strict: 'ignore', output: 'htmlAndMathml' },
  });
  const languages = { py: 'Python', python: 'Python', js: 'JavaScript', javascript: 'JavaScript', ts: 'TypeScript', typescript: 'TypeScript', html: 'HTML', css: 'CSS', json: 'JSON', yaml: 'YAML', yml: 'YAML', md: 'Markdown', markdown: 'Markdown', bash: 'Bash', sh: 'Shell', shell: 'Shell', powershell: 'PowerShell', ps1: 'PowerShell', cpp: 'C++', c: 'C', csharp: 'C#', cs: 'C#', java: 'Java', rust: 'Rust', go: 'Go', sql: 'SQL', latex: 'LaTeX', tex: 'LaTeX', matlab: 'MATLAB', text: 'Plain text', plaintext: 'Plain text' };
  const codeBlock = token => {
    const language = token.info?.trim().split(/\s+/)[0] || '';
    const languageId = language.toLowerCase() === 'shell' ? 'bash' : language.toLowerCase();
    const grammar = languageId ? hljs.getLanguage(languageId) : undefined;
    const label = Object.hasOwn(languages, language.toLowerCase()) ? languages[language.toLowerCase()] : grammar?.name || language || 'Plain text';
    let codeHtml = escape(token.content);
    let highlighted = false;
    if (grammar && !['text', 'txt', 'plaintext'].includes(languageId)) {
      try {
        codeHtml = hljs.highlight(token.content, { language: languageId, ignoreIllegals: true }).value;
        highlighted = true;
      } catch {
        // Unsupported or unparseable code remains readable as escaped plain text.
      }
    }
    const lineCount = token.content ? token.content.replace(/\n$/, '').split('\n').length : 0;
    const collapsible = lineCount > 20;
    const codeClasses = [highlighted ? 'hljs' : '', /^[\w+-]+$/.test(language) ? `language-${language}` : ''].filter(Boolean).join(' ');
    const languageClass = codeClasses ? ` class="${escape(codeClasses)}"` : '';
    return `<div class="code-block" data-code-lines="${lineCount}"${collapsible ? ' data-collapsible="true" data-expanded="false"' : ''}><div class="code-toolbar"><span class="code-language">${escape(label)}</span><button class="code-copy" type="button" aria-label="Copy ${escape(label)} code" hidden>Copy</button><span class="code-status" role="status"></span></div><pre><code${languageClass}>${codeHtml}</code></pre>${collapsible ? `<button class="code-toggle" type="button" aria-expanded="false" hidden>Show all ${lineCount} lines</button>` : ''}</div>\n`;
  };
  md.renderer.rules.fence = (tokens, index) => codeBlock(tokens[index]);
  md.renderer.rules.code_block = (tokens, index) => codeBlock(tokens[index]);
  const imageRenderer = md.renderer.rules.image;
  md.renderer.rules.image = (tokens, index, options, env, renderer) => {
    const token = tokens[index];
    const src = token.attrGet('src');
    if (/^assets\//.test(src)) {
      if (src.includes('..') || src.includes('\\') || src.includes('?') || src.includes('#')) throw new Error(`Invalid image path in ${note.id}: ${src}`);
      token.attrSet('src', relativeLink(page, src));
    } else if (!/^https?:\/\//.test(src)) {
      throw new Error(`Images in ${note.id} must use assets/... or https:// URLs`);
    }
    token.attrSet('loading', 'lazy');
    token.attrSet('decoding', 'async');
    return imageRenderer(tokens, index, options, env, renderer);
  };
  const linkRenderer = md.renderer.rules.link_open || ((tokens, index, options, env, renderer) => renderer.renderToken(tokens, index, options));
  md.renderer.rules.link_open = (tokens, index, options, env, renderer) => {
    const token = tokens[index];
    const href = token.attrGet('href');
    if (href.startsWith('note:')) {
      const [, target, suffix] = href.match(/^note:([^?#]+)(.*)$/) || [];
      if (!notes.some(item => item.id === target)) throw new Error(`${sourceFile}: Unknown note link "${href}"; the note is missing or marked draft`);
      token.attrSet('href', relativeLink(page, `notes/${target}/index.html`) + suffix);
    } else if (/^https?:\/\//.test(href)) {
      token.attrSet('target', '_blank');
      token.attrSet('rel', 'noopener noreferrer');
    } else if (/^(mailto:|tel:)/i.test(href)) {
      // Contact links keep their normal browser behavior.
    } else if (href.startsWith('assets/')) {
      if (href.includes('..') || href.includes('\\')) throw new Error(`Invalid asset link in ${note.id}`);
      token.attrSet('href', relativeLink(page, href));
      if (/\.pdf(?:[?#]|$)/i.test(href)) {
        token.attrSet('target', '_blank');
        token.attrSet('rel', 'noopener noreferrer');
      }
    } else if (!href.startsWith('#')) {
      const [, pathname, suffix] = href.match(/^([^?#]*)(.*)$/);
      let decoded;
      try { decoded = decodeURIComponent(pathname); } catch { throw new Error(`${sourceFile}: Invalid link encoding: ${href}`); }
      if (decoded.includes('\\') || /^(?:[a-z][a-z\d+.-]*:|\/\/)/i.test(decoded)) throw new Error(`${sourceFile}: Unsupported link: ${href}`);
      const target = path.posix.normalize(decoded.startsWith('/') ? decoded.slice(1) : path.posix.join(path.posix.dirname(sourceFile), decoded));
      if (target === '..' || target.startsWith('../')) throw new Error(`${sourceFile}: Link escapes the project: ${href}`);
      if (target.endsWith('.md')) {
        const destination = routes.get(target) || notes.find(item => `notes/${item.id}.md` === target) && `notes/${path.posix.basename(target, '.md')}/index.html`;
        if (!destination) throw new Error(`${sourceFile}: Markdown link "${href}" has no published page; check its path and draft setting`);
        token.attrSet('href', relativeLink(page, destination) + suffix);
      } else if (target.startsWith('assets/')) {
        token.attrSet('href', relativeLink(page, target) + suffix);
        if (/\.pdf$/i.test(target)) { token.attrSet('target', '_blank'); token.attrSet('rel', 'noopener noreferrer'); }
      } else if (/\.html?$/.test(decoded)) {
        token.attrSet('href', decoded.startsWith('/') ? relativeLink(page, decoded.slice(1)) + suffix : href);
      } else {
        throw new Error(`${sourceFile}: Links must use a Markdown file (.md), assets/..., #anchor, note:slug, or an HTTP(S) URL; received ${href}`);
      }
    }
    return linkRenderer(tokens, index, options, env, renderer);
  };
  const headings = [];
  const ids = new Set();
  md.renderer.rules.heading_open = (tokens, index) => {
    const token = tokens[index];
    const text = tokens[index + 1].content;
    const base = text.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, '-').replace(/^-|-$/g, '') || 'section';
    let id = base;
    let suffix = 2;
    while (ids.has(id)) id = `${base}-${suffix++}`;
    ids.add(id);
    // 笔记正文的一级标题降为二级，页面标题已占据主要层级。
    const tag = token.tag === 'h1' ? 'h2' : token.tag;
    if (tag === 'h2') headings.push({ id, text });
    return `<${tag} id="${escape(id)}"${tag === 'h2' ? ' class="section-heading"' : ''}>`;
  };
  md.renderer.rules.heading_close = (tokens, index) => `</${tokens[index].tag === 'h1' ? 'h2' : tokens[index].tag}>\n`;
  md.renderer.rules.table_open = () => '<div class="table-scroll"><table>\n';
  md.renderer.rules.table_close = () => '</table></div>\n';
  const html = md.render(note.body);
  if (html.includes('katex-error') || html.includes('KaTeX parse error')) throw new Error(`Invalid mathematical formula in ${note.id}`);
  const toc = headings.length > 1 ? `<details class="note-toc"><summary>${escape(contentsLabel)}</summary><ul>${headings.map(item => `<li><a href="#${escape(item.id)}">${escape(item.text)}</a></li>`).join('')}</ul></details>` : '';
  return { html, toc };
}
