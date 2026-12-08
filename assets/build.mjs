// Rebuilds the README images in the portfolio's style:
//   node assets/build.mjs ../Portfolio
// The argument is a checkout of the portfolio with its packages installed.
// Cards and buttons become SVG, sharp at any size, through pdftocairo (poppler-utils).
// The header holds a picture of the studio, so it is a WebP at three times its size.
import { createRequire } from 'node:module';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';

const portfolio = path.resolve(process.argv[2] ?? '../Portfolio');
const out = path.dirname(new URL(import.meta.url).pathname);
const require = createRequire(path.join(portfolio, 'package.json'));
let chromium;
try { ({ chromium } = require('playwright')); } catch { ({ chromium } = require('@playwright/test')); }

const data = (file, type) => `data:${type};base64,${readFileSync(path.join(portfolio, file)).toString('base64')}`;
const sans = data('node_modules/@fontsource-variable/dm-sans/files/dm-sans-latin-wght-normal.woff2', 'font/woff2');
const mono = data('node_modules/@fontsource/ibm-plex-mono/files/ibm-plex-mono-latin-400-normal.woff2', 'font/woff2');
const studio = `data:image/webp;base64,${readFileSync(path.join(out, 'studio.webp')).toString('base64')}`;

const icon = (paths, size, width = 2) =>
  `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round">${paths}</svg>`;
const arrow = '<path d="M7 7h10v10M7 17 17 7"/>';
const lock = '<rect width="18" height="11" x="3" y="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/>';

const css = `
@font-face{font-family:"DM Sans";font-weight:100 1000;src:url(${sans})}
@font-face{font-family:"IBM Plex Mono";src:url(${mono})}
*{box-sizing:border-box;margin:0}
body{background:transparent;color:#ededea;font-family:"DM Sans";-webkit-font-smoothing:antialiased;--ink:#0a0a0a;--surface:#141414;--line:#2a2a2a;--muted:#9c9c98;--accent:#ff6a16}
#shot{display:inline-block;vertical-align:top}
.eyebrow{font:13px/1.6 "IBM Plex Mono";text-transform:uppercase;letter-spacing:.06em;color:var(--muted)}
.panel{background:var(--ink);border:1px solid var(--line);border-radius:8px;position:relative}
.header{width:880px;height:420px;overflow:hidden}
.header .bar{position:relative;z-index:2;height:58px;display:flex;justify-content:space-between;align-items:center;padding:0 32px;border-bottom:1px solid var(--line);background:var(--ink)}
.mark{font-size:27px;font-weight:700;letter-spacing:-.06em}
.status{display:flex;align-items:center;gap:9px;font-size:15px;color:var(--muted)}
.status i{width:7px;height:7px;border-radius:50%;background:var(--accent)}
.header .room{position:absolute;top:58px;right:0;width:450px;height:362px;background:url(${studio}) 0 0/100% 100%}
.header .room:after{content:"";position:absolute;inset:0;background:linear-gradient(90deg,#0a0a0a 0%,#0a0a0ab0 16%,#0a0a0a00 48%)}
.header .text{position:absolute;left:32px;bottom:38px;z-index:2}
.header h1{font-size:72px;font-weight:500;line-height:1;letter-spacing:-.045em;margin:16px 0 22px}
.header p{font-size:21px;line-height:1.45;color:#c9c9c5}
.card{width:410px;background:var(--ink)}
.art{height:228px;margin:14px 14px 0;border:1px solid var(--line);border-radius:5px;display:flex;flex-direction:column;align-items:center;justify-content:center;background:var(--surface);position:relative}
.art>*{position:relative}
.art>.dots{position:absolute;inset:0}
.node{width:236px;height:40px;display:flex;align-items:center;justify-content:center;gap:12px;border:1px solid var(--line);border-radius:4px;background:var(--ink);font:14px "IBM Plex Mono";color:var(--muted)}
.node.core{height:48px;border-color:#9c9c98;color:#ededea}
.node svg{color:var(--accent)}
.wire{width:1px;height:18px;background:#9c9c98}
.info{position:relative;padding:20px 20px 24px;height:146px}
.info h3{font-size:27px;font-weight:500;letter-spacing:-.04em;line-height:1.25;margin:2px 0 8px}
.info p{font-size:16.5px;line-height:1.4;color:var(--muted)}
.round{position:absolute;right:20px;top:20px;width:42px;height:42px;border:1px solid var(--line);border-radius:50%;display:grid;place-items:center}
.round.on{background:#ededea;color:#0a0a0a;border-color:#ededea}
.round.off{color:var(--muted)}
.pill{display:flex;align-items:center;gap:10px;height:42px;padding:0 20px;border:1px solid var(--line);border-radius:22px;background:var(--surface);font-size:16px;font-weight:500}
.pill.on{background:#ededea;border-color:#ededea;color:#0a0a0a}
.contact{width:880px;height:210px;padding:34px 32px}
.contact h2{font-size:62px;font-weight:500;letter-spacing:-.04em;line-height:1.1;margin-top:10px}
.contact .mail{font-size:18px;color:var(--muted);margin-top:12px}
.contact svg{position:absolute;right:36px;top:64px}
`;

const dots = `<svg class="dots" width="380" height="226" stroke="#2a2a2a" stroke-width="2" stroke-linecap="round"><path d="${Array.from({ length: 170 }, (_, i) => `M${14 + (i % 17) * 22} ${14 + Math.floor(i / 17) * 22}h.01`).join('')}"/></svg>`;

const header = `<div class="panel header"><div class="bar"><span class="mark">yassine.</span><span class="status"><i></i>Applied AI Engineer</span></div><div class="room"></div>
<div class="text"><div class="eyebrow">Based in France</div><h1>Yassine Azzouz</h1><p>I build LLM agents, MCP servers<br>and the software around them.</p></div></div>`;

const card = ({ type, title, text, flow, art, open }) => `<div class="panel card"><div class="art">${dots}<div class="node">${flow[0]}</div><div class="wire"></div><div class="node core">${icon(art, 18)}${flow[1]}</div><div class="wire"></div><div class="node">${flow[2]}</div></div>
<div class="info"><div class="eyebrow">${type}</div><h3>${title}</h3><p>${text}</p><span class="round ${open ? 'on' : 'off'}">${icon(open ? arrow : lock, open ? 20 : 16)}</span></div></div>`;

const pill = (label, on) => `<div class="pill ${on ? 'on' : ''}">${label}${icon(arrow, 17)}</div>`;

const images = {
  header,
  'portfolio-analytics': card({ type: 'AI agent', title: 'Portfolio Analytics', text: 'Financial data, in conversation.<br>Python, LangChain, FastAPI.', flow: ['Question', 'LangChain agent', 'Financial insights'], art: '<path d="M3 3v16a2 2 0 0 0 2 2h16M19 9l-5 5-4-4-3 3"/>', open: true }),
  'agent-code-review': card({ type: 'MCP', title: 'AgentCodeReview', text: 'AI review, with the code’s context intact.<br>C#, .NET, OpenAI, Roslyn.', flow: ['Pull request', 'LLM + Roslyn', 'Inline review'], art: '<circle cx="18" cy="18" r="3"/><circle cx="6" cy="6" r="3"/><path d="M13 6h3a2 2 0 0 1 2 2v7M6 9v12"/>' }),
  'azure-devops-mcp': card({ type: 'MCP', title: 'Azure DevOps MCP', text: 'Your delivery workflow, in the conversation.<br>C#, .NET.', flow: ['AI client', 'MCP server', 'Azure DevOps'], art: '<rect width="8" height="8" x="3" y="3" rx="2"/><path d="M7 11v4a2 2 0 0 0 2 2h4"/><rect width="8" height="8" x="13" y="13" rx="2"/>' }),
  querycore: card({ type: 'AI search', title: 'QueryCore', text: 'Keyword precision, semantic retrieval.<br>C++17, TF-IDF, pgvector.', flow: ['Query', 'TF-IDF + vectors', 'Ranked results'], art: '<circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/>' }),
  'link-portfolio': pill('Portfolio', true),
  'link-linkedin': pill('LinkedIn'),
  'link-email': pill('Email'),
  contact: `<div class="panel contact"><div class="eyebrow">Contact</div><h2>Let’s talk</h2><div class="mail">yassine.azzouz.dev@gmail.com</div>${icon(arrow, 84, 1)}</div>`,
};

const browser = await chromium.launch();
const page = await browser.newPage({ deviceScaleFactor: 3, viewport: { width: 1000, height: 700 } });
const tmp = mkdtempSync(path.join(tmpdir(), 'readme-'));
for (const [name, html] of Object.entries(images)) {
  await page.setContent(`<style>${css}</style><div id="shot">${html}</div>`);
  await page.evaluate(() => document.fonts.ready);
  const shot = page.locator('#shot');
  if (name !== 'header') {
    const { width, height } = await shot.boundingBox();
    const size = { width: Math.ceil(width), height: Math.ceil(height) };
    const pdf = path.join(tmp, `${name}.pdf`);
    const svg = path.join(out, `${name}.svg`);
    await page.addStyleTag({ content: `@page{size:${size.width}px ${size.height}px;margin:0}` });
    await page.pdf({ path: pdf, printBackground: true, preferCSSPageSize: true, pageRanges: '1' });
    execFileSync('pdftocairo', ['-svg', pdf, svg]);
    continue;
  }
  const png = await shot.screenshot({ omitBackground: true });
  const webp = await page.evaluate(async src => {
    const img = new Image();
    img.src = src;
    await img.decode();
    const canvas = Object.assign(document.createElement('canvas'), { width: img.width, height: img.height });
    canvas.getContext('2d').drawImage(img, 0, 0);
    return canvas.toDataURL('image/webp', 0.97).split(',')[1];
  }, `data:image/png;base64,${png.toString('base64')}`);
  writeFileSync(path.join(out, `${name}.webp`), Buffer.from(webp, 'base64'));
}
await browser.close();
