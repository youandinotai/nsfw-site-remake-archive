import fs from 'fs';
const p='site/js/trolly-upgrades.js';
let s=fs.readFileSync(p,'utf8');

const old1 = "        method: 'POST', headers: { 'Content-Type': 'application/json' },\n        body: JSON.stringify({ model: opts.model || ep.chatModel || 'auto/free', messages, temperature: opts.temperature ?? 0.8, stream: false })";
const new1 = "        method: 'POST', headers: { 'Content-Type': 'application/json', 'Authorization': 'Bearer ' + (ep.chatApiKey || 'omniroute') },\n        body: JSON.stringify({ model: opts.model || ep.chatModel || 'auto', messages, temperature: opts.temperature ?? 0.8, stream: false })";
if (!s.includes(old1)) throw new Error('old1 not found');
s = s.replace(old1,new1);

const old2 = "        body: JSON.stringify({ model: ep.ollamaModel || 'llama3.2', messages, stream: false })";
const new2 = "        body: JSON.stringify({ model: ep.ollamaModel || 'eve-cpu:latest', messages, stream: false })";
if (!s.includes(old2)) throw new Error('old2 not found');
s = s.replace(old2,new2);

const old3 = "      negative_prompt: opts.negative_prompt || 'blurry, low quality, watermark, deformed',";
const new3 = "      negative_prompt: [opts.negative_prompt || '', (window.TROLLY_CONFIG && window.TROLLY_CONFIG.safety && window.TROLLY_CONFIG.safety.lockedNegative) || ''].filter(Boolean).join(', '),";
if (!s.includes(old3)) throw new Error('old3 not found');
s = s.replace(old3,new3);

fs.writeFileSync(p,s,'utf8');
console.log('patched OK');
