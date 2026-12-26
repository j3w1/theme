import { defaultTokens } from "./helpers/tokens.mjs";
import { sha256Hex } from "../scripts/lib/host-install/files.mjs";
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {repoRoot} from '../scripts/lib/fs.mjs';
import {windowsMarkdownArtifacts} from '../scripts/lib/windows-markdown.mjs';

const port=path.join(repoRoot,'ports/windows');
const host=JSON.parse(fs.readFileSync(path.join(port,'host.json'),'utf8'));
const tokens=await defaultTokens();
const resolved=new Map(Object.entries(tokens).map(([role,t])=>[role,{type:t.type,resolved:t.value}]));

test('Markdown renders digits in token and digest placeholders and stays in every admitted CSS extent',()=>{
 const css=fs.readFileSync(path.join(port,'dist/markdown-theme.css'),'utf8');
 const source=fs.readFileSync(path.join(port,'dist/j3w1-powertoys-markdown.wh.cpp'),'utf8');
 assert.doesNotMatch(css+source,/@[A-Z0-9_]+@/);
 for(const pin of host.markdownPreview.headers)assert.ok(css.length<=pin.styleLength);
 assert.match(css,/font:13px\/1\.6/);assert.match(css,/h1\{font-size:22px;line-height:1\.3\}/);
 assert.match(css,/padding:16px/);assert.match(css,/padding:12px/);assert.match(css,/max-width:72ch[;}]/);
 assert.match(css,/h3,h4,h5,h6\{font-size:15px;line-height:1\.3\}/);
 for(const pin of host.markdownPreview.hostPins)for(const key of ['hostSha256','controlSha256','helperSha256'])assert.ok(source.includes(pin[key]));
 for(const pin of host.markdownPreview.webviewBoundaries)assert.ok(source.includes(pin.sha256));
 assert.match(css,/@media\(forced-colors:none\)/);assert.doesNotMatch(css,/forced-color-adjust:none|url\(/);
});

test('Markdown source and palette are manifest-pinned and participate in managed setup and restore',()=>{
 const settings=JSON.parse(fs.readFileSync(path.join(port,'dist/windows-settings.json'),'utf8'));
 const manifest=JSON.parse(fs.readFileSync(path.join(port,'dist/install-manifest.json'),'utf8'));
 const mod=settings.bundledMods.find(m=>m.id==='j3w1-powertoys-markdown');assert.ok(mod);
 for(const file of [mod.path,'dist/j3w1-powertoys-markdown.json','dist/markdown-theme.css']){
  const digest=sha256Hex(fs.readFileSync(path.join(port,file)));
  assert.equal(manifest.files.find(f=>f.path===file)?.sha256,digest);
  if(file===mod.path)assert.equal(mod.sha256,digest);
 }
 assert.deepEqual(JSON.parse(fs.readFileSync(path.join(port,'dist/j3w1-powertoys-markdown.json'),'utf8')),{enabled:1});
});

test('Markdown generation refuses missing digest, duplicate header, out-of-bounds extent and unknown semantic role',()=>{
 for(const change of [h=>h.markdownPreview.hostPins=[],h=>h.markdownPreview.hostPins[0].hostSha256='unknown',
  h=>h.markdownPreview.hostPins[1].hostVersion=h.markdownPreview.hostPins[0].hostVersion,
  h=>h.markdownPreview.hostPins[1].hostSha256=h.markdownPreview.hostPins[0].hostSha256,
  h=>h.markdownPreview.headers[1]=h.markdownPreview.headers[0],
  h=>h.markdownPreview.headers[0].styleOffset=32768,h=>h.markdownPreview.roles.H1_SIZE='color.primitive.ramp.wine-0',
  h=>h.markdownPreview.webviewBoundaries=[],h=>h.markdownPreview.webviewBoundaries[1]=h.markdownPreview.webviewBoundaries[0],
  h=>h.markdownPreview.webviewBoundaries[0].sha256='unknown',h=>h.markdownPreview.webviewBoundaries[0].navigateRva=0]){
  const candidate=structuredClone(host);change(candidate);assert.throws(()=>windowsMarkdownArtifacts(candidate,resolved));
 }
});

test('Markdown handler binds paired per-version binary tuples and refuses cross-version mixes and unmeasured WebView2',()=>{
 const source=fs.readFileSync(path.join(port,'dist/j3w1-powertoys-markdown.wh.cpp'),'utf8');
 const table=source.slice(source.indexOf('markdownHostPins[]={'),source.indexOf('};',source.indexOf('markdownHostPins[]={')));
 const rows=[...table.matchAll(/\{"([a-f0-9]{64})","([a-f0-9]{64})","([a-f0-9]{64})"\},\s*\/\/\s*(\d+\.\d+\.\d+\.\d+)/g)]
  .map(m=>({hostSha256:m[1],controlSha256:m[2],helperSha256:m[3],hostVersion:m[4]}));
 assert.equal(rows.length,host.markdownPreview.hostPins.length);
 assert.deepEqual(rows.map(r=>r.hostVersion),['0.102.3101.0','0.102.3290.0','0.103.3551.0']);
 assert.deepEqual(rows,host.markdownPreview.hostPins);
 assert.match(source,/if\(DigestFile\(exe,pin\.hostSha256\)&&DigestFile\(control,pin\.controlSha256\)&&DigestFile\(helper,pin\.helperSha256\)\)return true;/);
 const admitTuple=candidate=>rows.some(pin=>pin.hostSha256===candidate.hostSha256&&pin.controlSha256===candidate.controlSha256&&pin.helperSha256===candidate.helperSha256);
 for(const base of rows){
  assert.equal(admitTuple(base),true);
  for(const other of rows)if(base!==other){
   for(const field of ['hostSha256','controlSha256','helperSha256'])
    assert.equal(admitTuple({...base,[field]:other[field]}),false,`cross-version ${field} mix must refuse`);
  }
 }
 // Unmeasured WebView2 158.0.4370.61 remains excluded from webviewBoundaries.
 assert.equal(host.markdownPreview.webviewBoundaries.some(p=>p.version==='158.0.4370.61'),false);
 assert.doesNotMatch(source,/158\.0\.4370\.61/);
});

test('native Markdown startup shares the exact scoped loading implementation with text preview',()=>{
 const md=fs.readFileSync(path.join(port,'dist/j3w1-powertoys-markdown.wh.cpp'),'utf8');
 const text=fs.readFileSync(path.join(port,'dist/j3w1-powertoys-preview.wh.cpp'),'utf8');
 const shared=file=>file.slice(file.indexOf('static decltype(&FillRect)'),file.indexOf('static bool InitLoading()'));
 assert.ok(shared(md).length>0);
 // The foreground roles currently resolve alike; the same native code owns both.
 assert.equal(shared(md),shared(text));
 assert.match(md,/InitLoading\(\)&&Wh_SetFunctionHook/);
});


test('Markdown controller boundary refuses incomplete, overlapping and unsafe public offsets',()=>{
 const backgroundIndex=host.markdownPreview.webviewBoundaries.findIndex(p=>p.backgroundGetterRva);
 assert.ok(backgroundIndex>=0);
 for(const change of [
  p=>delete p.backgroundGetterRva,p=>p.backgroundSetterRva=0,p=>p.controllerCloseRva=1.5,
  p=>p.backgroundGetterRva=0x80000000,p=>p.backgroundSetterRva=p.navigateRva,
  p=>p.controllerCloseRva=p.backgroundGetterRva
 ]){const candidate=structuredClone(host);change(candidate.markdownPreview.webviewBoundaries[backgroundIndex]);
  assert.throws(()=>windowsMarkdownArtifacts(candidate,resolved),/controller boundary/);}
 const original=windowsMarkdownArtifacts(host,resolved);assert.ok(original.source.includes('backgroundEnvironmentValue[]=L"FF000000"'));
 assert.ok(original.source.includes('table[26]')&&original.source.includes('table[27]'));
});

test('older reviewed Markdown runtimes retain HTML mapping without assuming controller offsets',()=>{
 const candidate=structuredClone(host);
 for(const p of candidate.markdownPreview.webviewBoundaries){delete p.backgroundGetterRva;delete p.backgroundSetterRva;delete p.controllerCloseRva;}
 const result=windowsMarkdownArtifacts(candidate,resolved);assert.ok(result.source.includes(',0x0,0x0,0x0}, // 154.0.4258.53'));
 assert.ok(result.source.includes('if(ready&&pin.backgroundGetterRva&&pin.backgroundSetterRva&&pin.closeRva)'));
});

test('native preview backing requires exact shell and surrogate identities',()=>{
 for(const change of [h=>delete h.markdownPreview.nativeHost,h=>h.markdownPreview.nativeHost.sha256='unknown',
  h=>h.markdownPreview.nativeHost.explorerSha256s=[],h=>h.markdownPreview.nativeHost.explorerSha256s=['unknown'],
  h=>h.markdownPreview.nativeHost.explorerSha256s=[h.markdownPreview.nativeHost.explorerSha256s[0],h.markdownPreview.nativeHost.explorerSha256s[0]],
  h=>h.markdownPreview.nativeHost.version='10.0.99999.0']){
  const candidate=structuredClone(host);change(candidate);assert.throws(()=>windowsMarkdownArtifacts(candidate,resolved),/native preview host/);
 }
 const source=windowsMarkdownArtifacts(host,resolved).source;
 assert.ok(source.includes(host.markdownPreview.nativeHost.sha256));
 for(const digest of host.markdownPreview.nativeHost.explorerSha256s)assert.ok(source.includes(digest));
 assert.ok(source.includes('AdmittedPreviewExplorer(exe)'));
 assert.ok(source.includes('// @include prevhost.exe'));
});
