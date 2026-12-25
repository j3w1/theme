import { powershell as pwsh, powershellAvailable } from "./helpers/powershell.mjs";
import { scratchDirSync } from "./helpers/scratch.mjs";
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {spawnSync} from 'node:child_process';
import {repoRoot} from '../scripts/lib/fs.mjs';

const available=powershellAvailable();
if(!available&&process.env.CI)test('font dependency tests require PowerShell',()=>assert.fail('PowerShell 7.4+ is required'));
test('font dependency resumes an interrupted owned install and rejects failed or corrupt downloads',{skip:available?false:'PowerShell unavailable'},t=>{
 const root=scratchDirSync(t, 'j3w1-font-test-');
 const result=spawnSync(pwsh,['-NoProfile','-NonInteractive','-File',path.join(repoRoot,'tests/helpers/windows-font-fixture.ps1'),'-Installer',path.join(repoRoot,'ports/windows/install.ps1'),'-Root',root],{encoding:'utf8',timeout:30000});
 assert.equal(result.status,0,result.stdout+'\n'+result.stderr);
});

test('Windows port targets Hack Nerd Font across dist artifacts, installer, and dependencies',()=>{
 const read=rel=>fs.readFileSync(path.join(repoRoot,rel),'utf8');
 const deps=JSON.parse(read('ports/windows/dependencies.json'));
 assert.equal(deps.font.family,'Hack Nerd Font');
 assert.match(deps.font.url,/\/Hack\.zip$/);
 assert.equal(deps.font.sha256,'fa24da7de7cefe7766614d27762570b20453c852fc1d5b657111666df9a5e449');
 for(const style of ['Regular','Bold','Italic','BoldItalic'])assert.ok(Object.hasOwn(deps.font.files,`HackNerdFont-${style}.ttf`));

 const installer=read('ports/windows/install.ps1');
 assert.match(installer,/Hack Nerd Font/);
 assert.match(installer,/Hack\.zip/);
 assert.doesNotMatch(installer,/SauceCodePro|SourceCodePro/);

 const runtime=read('ports/windows/dist/runtime.cjs');
 assert.match(runtime,/Hack Nerd Font/);
 assert.doesNotMatch(runtime,/SauceCodePro/);

 const startStyler=read('ports/windows/dist/windows-11-start-menu-styler.json');
 assert.match(startStyler,/FontFamily=Hack Nerd Font/);
 assert.doesNotMatch(startStyler,/SauceCodePro/);

 const markdownWh=read('ports/windows/dist/j3w1-powertoys-markdown.wh.cpp');
 assert.match(markdownWh,/Hack Nerd Font/);
 assert.doesNotMatch(markdownWh,/SauceCodePro|Source Code Pro/);

 const markdownCss=read('ports/windows/dist/markdown-theme.css');
 assert.match(markdownCss,/Hack Nerd Font/);
 assert.doesNotMatch(markdownCss,/SauceCodePro|Source Code Pro/);
});
