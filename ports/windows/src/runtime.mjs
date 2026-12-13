import {shellCompatibility,stylerSettings,flattenStylerSettings} from './compatibility.mjs';
import {settingsStylerSource} from './settings-styler-source.mjs';
import {validateUnchangedAdapters} from '../../../scripts/windows/unchanged-adapter.mjs';
import {settingsArgumentBatches} from './settings-arguments.mjs';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import {spawn,spawnSync} from 'node:child_process';
import {isDeepStrictEqual} from 'node:util';
import {parse,modify,applyEdits} from 'jsonc-parser';
import {sha256Hex as hash,writeDurableTemp,replaceDurableTemp} from '../../../scripts/lib/host-install/files.mjs';
const args=JSON.parse(fs.readFileSync(0,'utf8'));
const source=path.resolve(args.source), state=path.resolve(args.state), action=args.action;
const fixture=args.fixture===true;
if(args.restoreColorizationIntensity&&action!=='Restore')throw Error('Colorization intensity recovery is only available with Restore');
if(process.platform!=='win32'&&!fixture)throw Error('Run on native Windows.');
const read=p=>fs.readFileSync(safe(p),'utf8'),json=p=>JSON.parse(read(p).replace(/^\uFEFF/,''));

const eq=isDeepStrictEqual;
const root=fixture?path.join(state,'fixture'):process.env.LOCALAPPDATA;
const settings=json(path.join(source,'dist/windows-settings.json')),v=settings.values;
const journal=path.join(state,'journal.json');
safe(source); safe(state);
const mutating = !['Plan','Test'].includes(action);
const lock = path.join(state, 'lifecycle.lock');
let lockFd;
if (mutating) {
 fs.mkdirSync(state, {recursive:true});
 try { lockFd=fs.openSync(safe(lock),'wx',0o600); }
 catch(error) { throw Error('Another lifecycle owns lifecycle.lock. If interrupted, verify its recorded process has ended before removing this lock and running Restore.'); }
 fs.writeFileSync(lockFd, JSON.stringify({pid:process.pid,action}));
 process.on('exit',()=>{fs.closeSync(lockFd);fs.unlinkSync(lock);});
}
const journalInput=fs.existsSync(journal)?fs.readFileSync(safe(journal)):null;
let history=journalInput?JSON.parse(journalInput.toString('utf8').replace(/^\uFEFF/,'')):{schemaVersion:1,transactions:[]};
if(![1,2].includes(history.schemaVersion)||!Array.isArray(history.transactions))throw Error('Unsupported recovery journal');
validateUnchangedAdapters(history.transactions,state);
if(history.schemaVersion===1&&['lockscreenAcceptances','lifecycleRevision','lifecycleRuntimeSha256','lifecycleManifestSha256'].some(key=>Object.hasOwn(history,key)))throw Error('Schema1 journal carries unvalidated capable recovery fields');
const journalInputSha=journalInput?hash(journalInput):null;
const opId=op=>JSON.stringify([op.kind,op.key,op.name,op.path,op.profile,op.member,op.keys]);
const canonical=value=>Array.isArray(value)?value.map(canonical):value&&typeof value==='object'?Object.fromEntries(Object.keys(value).sort().map(k=>[k,canonical(value[k])])):value;
const valueSha=value=>hash(Buffer.from(JSON.stringify(canonical(value))));
const keeping=!!(args.keepLockScreenValueSha256||args.expectedJournalSha256);
if(keeping&&(!['Plan','Apply','Update'].includes(action)||!args.explicitSource||!/^[0-9a-f]{40}$/.test(args.revision??'')||![args.keepLockScreenValueSha256,args.expectedJournalSha256].every(v=>/^[0-9a-f]{64}$/.test(v??''))))throw Error('Lock-screen preservation requires paired value/journal digests and an explicit reviewed source revision for Plan/Apply/Update');
function validImage(value){return value?.exists===true&&Object.keys(value).sort().join(',')==='exists,extension,value'&&['.jpg','.jpeg','.png','.bmp'].includes(value.extension)&&typeof value.value==='string'&&value.value.length>0&&value.value.length<=27962028&&value.value.length%4===0&&/^[A-Za-z0-9+/]+={0,2}$/.test(value.value)&&Buffer.from(value.value,'base64').length<=20*1024*1024&&Buffer.from(value.value,'base64').toString('base64')===value.value;}
function capableCache(revision,expectedRuntime,expectedManifest){
 if(!/^[0-9a-f]{40}$/.test(revision??''))throw Error('Invalid capable lifecycle revision');
 const release=safe(path.join(state,'releases',revision)),manifestPath=safe(path.join(release,'install-manifest.json')),manifest=json(manifestPath),marker=json(path.join(release,'verified.json'));
 if(marker.revision!==revision||marker.manifestSha256.toLowerCase()!==hash(fs.readFileSync(manifestPath))||(expectedManifest&&marker.manifestSha256.toLowerCase()!==expectedManifest)||manifest.schemaVersion!==1)throw Error('Capable recovery manifest changed');
 for(const name of ['install.ps1','dependencies.json','dist/runtime.cjs']){
  const entries=manifest.files.filter(f=>f.path===name),file=safe(path.join(release,name));
  if(entries.length!==1||!/^[0-9a-f]{64}$/.test(entries[0].sha256)||hash(fs.readFileSync(file))!==entries[0].sha256)throw Error('Capable recovery cache missing or changed');
 }
 const runtimeHash=hash(fs.readFileSync(path.join(release,'dist/runtime.cjs')));
 if(expectedRuntime&&runtimeHash!==expectedRuntime)throw Error('Capable recovery runtime changed');
 return {release,runtimeHash,manifestHash:marker.manifestSha256.toLowerCase()};
}
function savedCapableRecovery(release){
 const lines=read(path.join(state,'recovery-commands.txt')).replace(/^\uFEFF/,'').trim().split(/\r?\n/),actions=['Test','Restore -Latest','Restore','Uninstall'];
 if(lines.length!==4)throw Error('Capable recovery commands unavailable');
 for(const [i,line]of lines.entries()){
  const match=line.match(/^& '((?:[^']|'')+)' -NoProfile -File '((?:[^']|'')+)' -StateRoot '((?:[^']|'')+)' -Action (.+)$/);
  const real=p=>fs.realpathSync.native(p.replaceAll("''","'")).toLowerCase();
  if(!match||match[4]!==actions[i]||real(match[1])!==real(args.guardPwsh??args.pwsh)||real(match[2])!==real(path.join(release,'install.ps1'))||real(match[3])!==real(state))throw Error('Capable recovery commands differ');
 }
}
function choiceFor(op,pending){return (history.lockscreenAcceptances??[]).findLast(r=>r.ownerId===opId(op)&&history.transactions.find(t=>t.id===r.ownerTransaction)?.operations[r.ownerIndex]===op&&(r.status==='committed'||(r.status==='pending'&&r.transaction===pending?.id)));}
const expectedValue=(op,pending)=>op.kind==='lockscreen'?(choiceFor(op,pending)?.value??op.after):op.after;
if(history.schemaVersion===2){
 if(![history.lifecycleRuntimeSha256,history.lifecycleManifestSha256].every(v=>/^[0-9a-f]{64}$/.test(v??'')))throw Error('Invalid capable recovery binding');
 capableCache(history.lifecycleRevision,history.lifecycleRuntimeSha256,history.lifecycleManifestSha256);
 if(!Array.isArray(history.lockscreenAcceptances))throw Error('Invalid lock-screen acceptance history');
 for(const r of history.lockscreenAcceptances){
  const owner=history.transactions.find(t=>t.id===r.ownerTransaction)?.operations[r.ownerIndex];
  const transaction=history.transactions.find(t=>t.id===r.transaction);
  if(!owner||owner.kind!=='lockscreen'||!Number.isInteger(r.ownerIndex)||r.ownerIndex<0||r.ownerId!==opId(owner)||r.originalAfterSha256!==valueSha(owner.after)||!['pending','committed','rolledback'].includes(r.status)||!validImage(r.value)||r.valueSha256!==valueSha(r.value)||!transaction||(r.status==='pending'&&!['applying','restore-conflict'].includes(transaction.status))||(r.status==='committed'&&transaction.status==='applying'))throw Error('Invalid lock-screen acceptance receipt');
 }
}
let lockscreenChoice=null,lockscreenCandidate=null;
function lockscreenTarget(now){
 let owner;
 for(const tx of history.transactions.filter(t=>t.status==='applied'))for(const [index,op]of tx.operations.entries())if(op.applied&&op.kind==='lockscreen'){if(owner&&keeping)throw Error('Ambiguous managed lock screen');owner={tx,index,op};}
 if(owner&&validImage(now)&&!eq(now,expectedValue(owner.op)))lockscreenCandidate={valueSha256:valueSha(now),journalSha256:journalInputSha,newAcceptance:true};
 if(keeping){
  if(!owner||!validImage(now)||journalInputSha!==args.expectedJournalSha256||valueSha(now)!==args.keepLockScreenValueSha256)throw Error('Lock-screen consent binding differs');
  if(!eq(now,expectedValue(owner.op)))lockscreenChoice={ownerTransaction:owner.tx.id,ownerIndex:owner.index,ownerId:opId(owner.op),originalAfterSha256:valueSha(owner.op.after),value:now,valueSha256:valueSha(now),journalBeforeSha256:journalInputSha};
 }
 return lockscreenChoice?.value??(owner&&choiceFor(owner.op)?.value)??null;
}

function safe(p) {
 p=path.resolve(p);
 for(let q=p;;q=path.dirname(q)) {
  try { if(fs.lstatSync(q).isSymbolicLink())throw Error(`Reparse/symlink refused: ${q}`); }
  catch(error) { if(error.code!=='ENOENT')throw error; }
  if(path.dirname(q)===q)break;
 }
 return p;
}
function atomic(p,b){safe(p);fs.mkdirSync(path.dirname(p),{recursive:true});const temp=writeDurableTemp(p,b);try{replaceDurableTemp(temp,p,{beforeAttempt:()=>safe(p)});}finally{if(fs.existsSync(temp))fs.unlinkSync(temp);}}
function persist(){atomic(journal,JSON.stringify(history,null,2)+'\n');}
let fixtureRefreshCount=0;
function ps(request){
 if(fixture){
  const p=path.join(root,'registry.json'),reg=fs.existsSync(p)?json(p):{};
  if(request.operation==='get')return reg[request.key+'|'+request.name]??{exists:false};
  if(request.operation==='set'){
   const key=request.key+'|'+request.name;
   if(request.value.exists)reg[key]=request.value;else delete reg[key];
   atomic(p,JSON.stringify(reg));return {ok:true};
  }
  if(request.operation==='refresh'){
   const index=fixtureRefreshCount++,step=args.fixtureRefreshSteps?.[index]??(index===0?{values:args.fixtureRefreshValues}:null);
   if(step?.error)throw Error('Injected personalization refresh failure');
   if(step?.values){Object.assign(reg,step.values);atomic(p,JSON.stringify(reg));}
   for(const file of step?.files??[]){
    const dest=safe(path.resolve(root,file.path));
    if(!dest.startsWith(path.resolve(root)+path.sep)||typeof file.value!=='string')throw Error('Invalid fixture refresh file');
    atomic(dest,file.value);
   }
  }
  return {ok:true};
 }
 const r=spawnSync(args.pwsh,['-NoLogo','-NoProfile','-NonInteractive','-File',path.join(source,'adapter.ps1')],{input:JSON.stringify(request),encoding:'utf8',windowsHide:true});if(r.status!==0)throw Error(`Windows adapter failed: ${r.stderr.trim()}`);return JSON.parse(r.stdout.trim());
}
function lockscreen(request){
 if(fixture){
  const file=path.join(root,'lockscreen.json');
  if(request.operation==='get')return fs.existsSync(file)?json(file):{exists:false};
  atomic(file,JSON.stringify(request.value));return {ok:true};
 }
 const executable=path.join(process.env.windir,'System32/WindowsPowerShell/v1.0/powershell.exe');
 const result=spawnSync(executable,['-NoLogo','-NoProfile','-NonInteractive','-File',path.join(source,'lockscreen.ps1')],{input:JSON.stringify(request),encoding:'utf8',windowsHide:true,maxBuffer:32*1024*1024});
 if(result.status!==0)throw Error(`Lock-screen API failed: ${result.stderr.trim()}`);
 return JSON.parse(result.stdout.trim());
}
function parseConfig(text){const errors=[];const value=parse(text.replace(/^\uFEFF/,''),errors,{allowTrailingComma:true,disallowComments:false});if(errors.length||value===null||typeof value!=='object'||Array.isArray(value))throw Error('Malformed JSON/JSONC settings; no edits made');return value;}
function getAt(obj,parts){let cur=obj;for(const key of parts){if(cur===null||typeof cur!=='object'||!Object.hasOwn(cur,key))return {exists:false};cur=cur[key];}return {exists:true,value:cur};}
function keysFor(op,config,writing=false) {
 if(op.member){
  const slot=getAt(config,op.member.collection),items=slot.exists?slot.value:[];
  if(!Array.isArray(items))throw Error('Managed collection is not an array');
  const matches=items.map((item,i)=>({item,i})).filter(({item})=>item?.[op.member.key]===op.member.value);
  if(matches.length>1)throw Error('Duplicate managed collection identity');
  return [...op.member.collection,matches[0]?.i??items.length,...op.keys];
 }
 if(!op.profile)return op.keys;
 const profiles=config.profiles?.list;
 if(!Array.isArray(profiles))throw Error('Terminal profile list was removed; restore conflict');
 const matches=profiles.map((p,i)=>({p,i})).filter(({p})=>p[op.profile.key]===op.profile.value);
 if(matches.length!==1)throw Error('Terminal profile identity changed; restore conflict');
 return ['profiles','list',matches[0].i,...op.keys];
}
function get(op){
 if(op.path)safe(op.path);
 if(op.kind==='lockscreen')return lockscreen({operation:'get'});
 if(op.kind==='windhawk-setting'){if(!fs.existsSync(windhawk)&&!fixture)return {exists:false};return {exists:true,value:wh(['app','settings','get']).settings[op.name]};}
 if(op.kind==='registry')return ps({operation:'get',key:op.key,name:op.name});
 if(op.kind==='json'){const text=fs.existsSync(op.path)?read(op.path):'{}';const config=parseConfig(text);return getAt(config,keysFor(op,config));}
 if(op.kind==='file'){return fs.existsSync(op.path)?{exists:true,value:fs.readFileSync(op.path).toString('base64')}:{exists:false};}
 throw Error('Unknown operation');
}
function put(op,value){
 if(op.kind==='lockscreen'){
  if(!value.exists||!['.jpg','.jpeg','.png','.bmp'].includes(value.extension))throw Error('Invalid lock-screen recovery image');
  const bytes=Buffer.from(value.value,'base64'),file=path.join(state,'recovery','lockscreen-'+hash(bytes)+value.extension);
  atomic(file,bytes);lockscreen({operation:'set',path:file,value});return;
 }
 if(op.kind==='windhawk-setting'){if(value.exists)wh(['app','settings','set',op.name,String(value.value)]);return;}
 if(op.kind==='registry')return ps({operation:'set',key:op.key,name:op.name,value});
 if(op.kind==='file'){if(value.exists)atomic(op.path,Buffer.from(value.value,'base64'));else if(fs.existsSync(op.path)){safe(op.path);fs.unlinkSync(op.path);}return;}
 const old=fs.existsSync(op.path)?read(op.path):'{}\n';parseConfig(old);
 const keys=keysFor(op,parseConfig(old));
 const bom=old.startsWith('\uFEFF')?'\uFEFF':'';
 const body=old.slice(bom.length);
 const next=bom+applyEdits(body,modify(body,keys,value.exists?value.value:undefined,{formattingOptions:{insertSpaces:true,tabSize:4,eol:old.includes('\r\n')?'\r\n':'\n'}}));
 const parsed=parseConfig(next);const expected=getAt(parsed,keysFor(op,parsed));if(!eq(expected,value))throw Error('JSON edit verification failed');
 if(fs.existsSync(op.path)&&read(op.path)!==old)throw Error('Concurrent settings edit; retry when application is closed');atomic(op.path,next);
}
const ops=[];
if(['Plan','Apply','Update'].includes(action)) {
const reg=(key,name,value,type='DWord')=>ops.push({kind:'registry',key,name,after:{exists:true,value,type}});
const file=(dest,from)=>ops.push({kind:'file',path:safe(dest),after:{exists:true,value:fs.readFileSync(path.join(source,'dist',from)).toString('base64')}});
const set=(p,keys,value)=>ops.push({kind:'json',path:safe(p),keys,after:{exists:true,value}});
const member=(p,collection,key,value,item)=>ops.push({kind:'json',path:safe(p),keys:[],member:{collection,key,value},after:{exists:true,value:item}});
if(args.mode==='Full'&&(!fixture||args.fixtureWindhawk)){
 // Run registry data is limited to 260 characters. Keep the same pinned
 // guard, with explicit state/runtime paths, in a native Startup shell link.
 // The link is a journaled file; no second installer or background loop exists.
 const startupTarget=safe(args.guardPwsh??args.pwsh??(fixture?path.join(state,'fixture/runtime/pwsh.exe'):null));
 const quote=value=>'"'+String(value).replace(/(\\*)"/g,'$1$1\\"').replace(/(\\+)$/,'$1$1')+'"';
 for(const value of [startupTarget,source,state])if(/[\r\n\0"]/.test(value))throw Error('Invalid startup guard path');
 const startupArguments=`-NoLogo -NoProfile -NonInteractive -WindowStyle Hidden -File ${quote(path.join(source,'install.ps1'))} -Action Guard -StateRoot ${quote(state)}`;
 const ownedStartup=history.transactions.filter(tx=>tx.status==='applied').flatMap(tx=>tx.operations).filter(op=>op.applied&&op.kind==='file'&&path.basename(op.path)==='j3w1-theme-guard.lnk').at(-1);
 const startupSpec={target:startupTarget,arguments:startupArguments,workingDirectory:source};
 if(ownedStartup?.after?.exists)startupSpec.expectedShortcut={path:ownedStartup.path,value:ownedStartup.after.value};
 const startup=fixture?{path:path.join(root,'startup/j3w1-theme-guard.lnk'),value:Buffer.from(JSON.stringify({target:startupTarget,arguments:startupArguments,workingDirectory:source})).toString('base64')}:ps({operation:'startupShortcut',...startupSpec});
 if(typeof startup.path!=='string'||typeof startup.value!=='string'||!startup.value)throw Error('Invalid startup shortcut result');
 ops.push({kind:'file',path:safe(startup.path),after:{exists:true,value:startup.value}});
 // Migrate the previous owned Run value within the same transaction. Its
 // exact original bytes/type remain restorable through existing registry ops.
 ops.push({kind:'registry',key:'Software\\Microsoft\\Windows\\CurrentVersion\\Run',name:'j3w1ThemeGuard',after:{exists:false}});
 ops.push({kind:'windhawk-setting',name:'disableUpdateCheck',after:{exists:true,value:true}});
}
const personalization='Software\\Microsoft\\Windows\\CurrentVersion\\Themes\\Personalize';
reg(personalization,'AppsUseLightTheme',0);reg(personalization,'SystemUsesLightTheme',0);reg(personalization,'EnableTransparency',0);reg(personalization,'ColorPrevalence',0);
const accent=v['native.accent'].slice(1),rgb=accent.match(/../g),abgr=parseInt('ff'+rgb.toReversed().join(''),16);
// DWM colorization intensity is native Windows state, not theme opacity.
// Preserve that byte while replacing the RGB with the canonical accent. A legacy
// opaque write was observed as nonopaque after activation; its cause is unverified.
// The complete resulting DWORD is journaled and checked, including intensity.
const colorization=ps({operation:'get',key:'Software\\Microsoft\\Windows\\DWM',name:'ColorizationColor'});
if(colorization.exists&&(colorization.type!=='DWord'||!Number.isInteger(colorization.value)||colorization.value<0||colorization.value>0xffffffff))throw Error('Invalid native DWM colorization DWORD; no settings changed');
const intensity=colorization.exists?Math.floor(colorization.value/0x1000000):0xff;
const argb=intensity*0x1000000+parseInt(accent,16);
reg('Software\\Microsoft\\Windows\\DWM','AccentColor',abgr);
reg('Software\\Microsoft\\Windows\\DWM','ColorizationColor',argb);ops.at(-1).planningSnapshot=colorization;
reg('Software\\Microsoft\\Windows\\DWM','ColorPrevalence',1);
reg('Software\\Microsoft\\Windows\\CurrentVersion\\Explorer\\Accent','AccentColorMenu',abgr);
const assets=path.join(state,'assets');file(path.join(assets,'j3w1-wallpaper.bmp'),'j3w1-wallpaper.bmp');
// Only generic folder defaults change. Per-folder desktop.ini and shortcuts
// retain their own icon registrations; defaults and assets share the journal.
for(const open of [false,true]){
 const name='j3w1-folder'+(open?'-open':'')+'.ico';file(path.join(assets,name),name);
 reg('Software\\Microsoft\\Windows\\CurrentVersion\\Explorer\\Shell Icons',open?'4':'3',path.join(assets,name),'String');
}
for(const category of ['Folder','Directory'])reg('Software\\Classes\\'+category+'\\DefaultIcon','',path.join(assets,'j3w1-folder.ico'),'String');
const lockBaseline=lockscreen({operation:'get'});
const chosenLockscreen=lockscreenTarget(lockBaseline);
if(lockBaseline.exists)ops.push({kind:'lockscreen',after:chosenLockscreen??{exists:true,value:fs.readFileSync(path.join(source,'dist/j3w1-wallpaper.bmp')).toString('base64'),extension:'.bmp'}});
reg('Control Panel\\Desktop','Wallpaper',path.join(assets,'j3w1-wallpaper.bmp'),'String');reg('Control Panel\\Desktop','WallpaperStyle','10','String');reg('Control Panel\\Desktop','TileWallpaper','0','String');
const cursorNames=['Arrow','Help','AppStarting','Wait','Crosshair','IBeam','NWPen','No','SizeNS','SizeWE','SizeNWSE','SizeNESW','SizeAll','UpArrow','Hand','Pin','Person'];
for(const name of cursorNames){const f='j3w1-'+name.toLowerCase()+'.cur';file(path.join(assets,f),f);reg('Control Panel\\Cursors',name,path.join(assets,f),'ExpandString');}
// Keep the owner-created j3w1.theme separate from this installed asset.
// Resolve the generated asset root for a custom StateRoot without INI injection.
if(/[\r\n]/.test(assets))throw Error('Theme asset path contains a line break');
const themeText=read(path.join(source,'dist/j3w1.theme')).replaceAll('%LOCALAPPDATA%\\j3w1-theme\\windows\\assets',assets.replaceAll('/','\\'));
ops.push({kind:'file',path:safe(path.join(root,'Microsoft/Windows/Themes/j3w1-managed.theme')),after:{exists:true,value:Buffer.from(themeText).toString('base64')}});

const terminal=fixture?path.join(root,'terminal/settings.json'):path.join(root,'Packages/Microsoft.WindowsTerminal_8wekyb3d8bbwe/LocalState/settings.json');
if(fs.existsSync(terminal)){
 file(path.join(root,'Microsoft/Windows Terminal/Fragments/j3w1/j3w1.json'),'terminal-fragment.json');
 const config=parseConfig(read(terminal));
 member(terminal,['themes'],'name','j3w1',json(path.join(source,'dist/terminal-theme.json')));set(terminal,['theme'],'j3w1');set(terminal,['profiles','defaults','colorScheme'],'j3w1');set(terminal,['profiles','defaults','font','face'],'SauceCodePro NFM');set(terminal,['profiles','defaults','opacity'],100);set(terminal,['profiles','defaults','useAcrylic'],false);
 for(const profile of config.profiles?.list??[]){
  const key=profile.guid?'guid':'name',identity={key,value:profile[key]};
  if(!identity.value||(config.profiles.list.filter(p=>p[key]===identity.value).length!==1))throw Error('Terminal profiles need unique GUIDs or names before theming');
  for(const [keys,value] of [[['colorScheme'],'j3w1'],[['font','face'],'SauceCodePro NFM'],[['opacity'],100],[['useAcrylic'],false]]) {
   ops.push({kind:'json',path:safe(terminal),keys,profile:identity,after:{exists:true,value}});
  }
 }
}
const pt=path.join(root,'Microsoft/PowerToys');
for(const [module,props] of Object.entries({FancyZones:{fancyzones_zoneHighlightColor:v['powertoys.highlight'],fancyzones_zoneColor:v['powertoys.inactive'],fancyzones_zoneBorderColor:v['powertoys.border'],fancyzones_zoneNumberColor:v['powertoys.number'],fancyzones_systemTheme:false},AlwaysOnTop:{'frame-color':v['native.accent'],'frame-accent-color':false,'frame-opacity':100,'frame-thickness':2,'round-corners-enabled':false}})){
 const f=path.join(pt,module,'settings.json');if(fs.existsSync(f)){const x=parseConfig(read(f));for(const [k,val] of Object.entries(props)){if(!Object.hasOwn(x.properties??{},k))throw Error(`Unsupported PowerToys setting ${module}/${k}`);set(f,['properties',k,'value'],val);}}
}
const layouts=path.join(pt,'FancyZones/custom-layouts.json');if(fs.existsSync(layouts)){const added=json(path.join(source,'dist/fancyzones-layouts.json'))['custom-layouts'];for(const item of added)member(layouts,['custom-layouts'],'uuid',item.uuid,item);}
const cmdpal=path.join(root,'Packages/Microsoft.CommandPalette_8wekyb3d8bbwe/LocalState/settings.json');
if(fs.existsSync(cmdpal)){
 const x=parseConfig(read(cmdpal));
 if(!x.CustomThemeColor||!['A','R','G','B'].every(k=>Number.isInteger(x.CustomThemeColor[k])))throw Error('Unsupported Command Palette color schema');
 const [R,G,B]=rgb.map(c=>parseInt(c,16));
 for(const [key,value]of Object.entries({Theme:'Dark',ColorizationMode:'CustomColor',CustomThemeColor:{A:255,R,G,B},CustomThemeColorIntensity:15,BackdropStyle:'Clear',BackdropOpacity:100})){
  if(!Object.hasOwn(x,key))throw Error(`Unsupported Command Palette setting ${key}`);
  set(cmdpal,[key],value);
 }
}
}
function compatibility(){
 if(fixture&&!args.environment)return {compatible:args.compatible!==false,startLayout:'redesigned'};
 return shellCompatibility(fixture?args.environment:ps({operation:'environment'}),settings.compatibility);
}
function compat(){return compatibility().compatible;}
function adapterExclusions(){
 const ids=settings.adapterExclusions??[],known=new Set((settings.bundledMods??[]).map(mod=>mod.id));
 if(!Array.isArray(ids)||new Set(ids).size!==ids.length||ids.some(id=>!known.has(id)))throw Error('Invalid source-owned adapter exclusions');
 return new Set(ids);
}
function assertExcludedAdaptersAbsent(){
 const excluded=adapterExclusions();
 for(const tx of history.transactions.filter(tx=>tx.status!=='restored'))for(const mod of tx.mods??[])
  if(!mod.restored&&excluded.has(mod.sourceId??mod.id.replace(/^local@/,'')))throw Error('Excluded managed adapter remains owned; run official Restore before this candidate: '+mod.id);
 if((fixture&&!args.fixtureWindhawk)||(!fixture&&!fs.existsSync(windhawk)))return;
 for(const id of excluded)for(const installedId of [id,'local@'+id])
  if(wh(['mod','show',installedId],true))throw Error('Excluded adapter is already installed; resolve its ownership explicitly before this candidate: '+installedId);
}
const windhawk=path.join(state,'tools/windhawk/2.0.0-alpha.6/windhawk-cli.exe');
function whLaunch(){return {command:fixture&&args.fixtureWindhawk?process.execPath:windhawk,prefix:fixture&&args.fixtureWindhawk?[args.fixtureWindhawk,state]:[]};}
function whSettings(id,values){
 const {command,prefix}=whLaunch();
 const batches=settingsArgumentBatches(command,[...prefix,'--json','mod','settings','set',id],values);
 for(const batch of batches)wh(['mod','settings','set',id,...batch]);
}
function wh(argv,allowMissing=false){const {command,prefix}=whLaunch();const r=spawnSync(command,[...prefix,'--json',...argv],{encoding:'utf8',windowsHide:true,maxBuffer:8*1024*1024});if(r.error)throw r.error;const result=r.stdout.trim()?JSON.parse(r.stdout):null;if(allowMissing&&result?.error?.code==='MOD_NOT_INSTALLED')return null;if(r.status!==0||result?.success===false)throw Error(`Windhawk ${argv.slice(0,3).join(' ')} failed: ${result?.error?.message??r.stderr.trim()}`);return result?.data;}
let fixtureEngineRunning=args.fixtureEngineStopped!==true;
function engineRunning(waitMs=0){
 if(fixture)return fixtureEngineRunning;
 return ps({operation:'engine',path:safe(path.join(path.dirname(windhawk),'windhawk.exe')),waitMs}).running===true;
}
function startWindhawk(){
 if(engineRunning())return;
 if(fixture){if(args.fixtureEngineStartupFails)throw Error('Theme engine failed to start');fixtureEngineRunning=true;return;}
 const executable=safe(path.join(path.dirname(windhawk),'windhawk.exe'));
 if(!fs.existsSync(executable))throw Error('Retained theme engine is missing');
 const child=spawn(executable,['-tray-only'],{detached:true,stdio:'ignore',windowsHide:true});
 child.on('error',()=>{});child.unref();
 if(!engineRunning(15000))throw Error('Theme engine failed to start; enabled settings do not establish active rendering');
}
// Reuse only a binary produced by an earlier managed compile. Source/version
// equality alone cannot establish which code is in the installed DLL.
function modArtifact(shown) {
 const name=shown?.config?.libraryFileName;
 if(typeof name!=='string'||!name.startsWith(shown.id+'_')||! /^[A-Za-z0-9@._-]+\.dll$/.test(name))return null;
 const file=safe(path.join(path.dirname(windhawk),'AppData/Engine/Mods/64',name));
 if(!fs.existsSync(file)||!fs.statSync(file).isFile())return null;
 return {id:shown.id,version:shown.metadata?.version,config:shown.config,sha256:hash(fs.readFileSync(file))};
}
function compiledReceipt(mod) {
 return mod.restorationReceipts?.at(-1)?.artifact??mod.artifact;
}
function previousManagedMod(tx,id) {
 return history.transactions.slice(0,history.transactions.indexOf(tx)).filter(t=>t.status==='applied').at(-1)?.mods?.find(m=>m.id===id);
}
function exportedSourceDigest(file,id) {
 return sourceDigest(json(file),id);
}
function sourceDigest(data,id) {
 if(data.format!=='windhawk-user-data-v1'||!Array.isArray(data.mods))return null;
 const mods=data.mods.filter(m=>m.modId===id);
 if(mods.length!==1||typeof mods[0].source!=='string')return null;
 // Windhawk exports source using CRLF. Only normalize that representation;
 // preserve all other bytes, including the exact trailing newline.
 return hash(Buffer.from(mods[0].source.replace(/\r\n/g,'\n')));
}
function snapshotAdapter(before){
 const {command,prefix}=whLaunch();
 const result=spawnSync(command,[...prefix,'data','export','--out','-','--mods',before.id,'--no-app-settings','--offline'],
  {windowsHide:true,maxBuffer:8*1024*1024});
 if(result.error)throw result.error;
 if(result.status!==0)throw Error('Adapter export failed: '+before.id);
 const data=JSON.parse(result.stdout.toString('utf8').replace(/^\uFEFF/,''));
 const sourceSha256=sourceDigest(data,before.id);
 const entry=data.mods?.[0];
 const settings=wh(['mod','settings','get',before.id]);
 // The CLI archive preserves integers. Settings get serializes those as decimal strings.
 const normalized=Object.fromEntries(Object.entries(entry?.settings??{}).map(([key,value])=>
  [key,Number.isInteger(value)?String(value):value]));
 const shown=wh(['mod','show',before.id]);
 if(!sourceSha256||data.mods.length!==1||entry.version!==before.metadata.version||
    !eq(normalized,settings.settings)||shown.metadata.version!==entry.version||!eq(before.config,shown.config)){
  throw Error('Adapter changed during export: '+before.id);
 }
 return {bytes:result.stdout,settings,sourceSha256};
}
function sameRestoredConfig(actual,expected) {
 const {libraryFileName:a,...left}=actual??{}, {libraryFileName:b,...right}=expected??{};
 return typeof a==='string'&&typeof b==='string'&&eq(left,right);
}
function sameModArtifact(shown,recorded) {
 return !!recorded&&artifactMatches(modArtifact(shown),recorded);
}
function artifactMatches(actual,recorded) {
 return !!recorded&&actual!==null&&actual.id===recorded.id&&actual.version===recorded.version
  &&actual.sha256===recorded.sha256&&eq(actual.config,{...recorded.config,disabled:actual.config.disabled});
}
function sameSettingKeys(a,b) {
 const left=a?.settings,right=b?.settings;
 return left&&right&&eq(Object.keys(left).sort(),Object.keys(right).sort())
  &&Object.values(right).every(x=>['string','number','boolean'].includes(typeof x));
}
function stageMods(tx){
 if(args.mode!=='Full')return;
 if(fixture&&!args.fixtureWindhawk) { tx.mods=[];return; }
 if(!compat())throw Error('Unsupported Windows/shell fingerprint. Full mode refused; Native remains available.');
 if(!fixture&&!fs.existsSync(windhawk))throw Error('Pinned Windhawk CLI missing. Run the dependency bootstrap first.');
 const deps=json(path.join(source,'dependencies.json'));
 const allBundled=settings.bundledMods??[],excluded=adapterExclusions();
 for(const mod of allBundled)if(!/^[a-z0-9-]+$/.test(mod.id) || mod.path!==`dist/${mod.id}.wh.cpp` || !/^[a-f0-9]{64}$/.test(mod.sha256))throw Error('Invalid bundled Windhawk source');
 assertExcludedAdaptersAbsent();
 const bundled=allBundled.filter(mod=>!excluded.has(mod.id));
 const upstream=deps.mods.map(mod=>{
  const sourcePath=safe(path.join(state,'downloads',mod.id+'.wh.cpp'));
  if(mod.id!=='windows-11-settings-styler')return {...mod,sourcePath};
  if(settings.settingsStartup?.sourceSha256!==mod.sha256)throw Error('Settings startup dependency pin differs');
  const adapted=settingsStylerSource(fs.readFileSync(sourcePath),settings.settingsStartup),sha256=hash(adapted);
  const derived=safe(path.join(state,'downloads','derived',mod.id+'-'+sha256+'.wh.cpp'));
  if(fs.existsSync(derived)){if(hash(fs.readFileSync(derived))!==sha256)throw Error('Settings derived source cache differs');}
  else atomic(derived,adapted);
  return {...mod,sourcePath:derived,upstreamSourceSha256:mod.sha256,sha256};
 });
 const mods=[...upstream,...bundled.map(m=>({...m,sourcePath:path.join(source,m.path)}))];
 if(new Set(mods.map(m=>m.id)).size!==mods.length)throw Error('Duplicate Windhawk adapter identity');
 for(const [index,mod] of mods.entries()){
  console.error(`Preparing theme adapter ${index+1} of ${mods.length}: ${mod.id}. Compilation can take a minute.`);
  const src=safe(mod.sourcePath);if(!fs.existsSync(src)||hash(fs.readFileSync(src))!==mod.sha256)throw Error(`Missing verified mod source: ${mod.id}`);
  if(wh(['mod','show',mod.id],true))throw Error(`An upstream-ID copy of ${mod.id} is already installed. Resolve that duplicate explicitly before staging the pinned local adapter.`);
  const installedId='local@'+mod.id;
  const before=wh(['mod','show',installedId],true),backup=path.join(state,'backups',tx.id+'-'+mod.id+'.json');
  const snapshot=before?snapshotAdapter(before):null;
  const beforeSettings=snapshot?.settings??null;
  const owner=history.transactions.filter(t=>t.status==='applied').at(-1);
  const prior=owner?.mods?.find(m=>m.id===installedId);
  if(snapshot&&prior?.sourceSha256&&snapshot.sourceSha256!==prior.sourceSha256)
   throw Error('Managed adapter source changed: '+installedId);
  const observed=before&&prior?modArtifact(before):null;
  const reuse=before?.metadata?.version===mod.version&&prior?.sourceSha256===mod.sha256
   &&eq(beforeSettings,prior.settings)&&artifactMatches(observed,compiledReceipt(prior));
  const values=flattenStylerSettings(stylerSettings(json(path.join(source,'dist',mod.id+'.json')),settings.stylerVariants?.[mod.id],compatibility().startLayout));
  // An unchanged, enabled adapter owns no new mutation in this transaction.
  // Keep its verified live instance attached instead of cycling its hooks.
  const unchanged=reuse&&before.config.disabled===false
   &&Object.entries(values).every(([key,value])=>String((beforeSettings.settings??beforeSettings)[key])===String(value));
  const needsExport=before&&!unchanged;
  if(before)fs.mkdirSync(safe(path.dirname(backup)),{recursive:true});
  if(needsExport){
   fs.writeFileSync(safe(backup),snapshot.bytes,{flag:'wx',flush:true});
   if(!fs.readFileSync(safe(backup)).equals(snapshot.bytes))throw Error('Adapter export readback failed');
  }
  const record={id:installedId,sourceId:mod.id,version:mod.version,sourceSha256:mod.sha256,
   ...(mod.upstreamSourceSha256?{upstreamSourceSha256:mod.upstreamSourceSha256}:{}),
   before:before?{id:before.id,version:before.metadata?.version,config:before.config}:null,beforeSettings,backup:needsExport?backup:null,
   backupSha256:needsExport?hash(snapshot.bytes):null,
   beforeSourceSha256:needsExport&&prior?.sourceSha256===snapshot.sourceSha256?prior.sourceSha256:null,reused:reuse,unchanged,
   ...(unchanged?{unchangedOwner:owner.id,settings:beforeSettings,artifact:observed}:{})};
  const candidate={...tx,mods:[...tx.mods,record]};
  validateUnchangedAdapters(history.transactions.map(item=>item===tx?candidate:item),state);
  tx.mods.push(record);
  persist();
  if(unchanged){console.error('Keeping the verified active adapter unchanged: '+mod.id+'.');continue;}
  if(reuse){
   console.error('Reusing the verified compiled adapter: '+mod.id+'.');
   wh(['mod','disable',installedId]);
  }else{
   const installed=wh(['mod','install',mod.id,'--file',src,'--disabled']);
   if(installed?.id!==installedId)throw Error('Windhawk returned an unexpected installed identity');
  }
  const staged=wh(['mod','show',installedId]);
  if(staged?.config?.disabled!==true||staged?.metadata?.version!==mod.version)throw Error('Windhawk disabled staging or version readback failed');
  whSettings(installedId,values);
  const got=wh(['mod','settings','get',installedId]);
  const actual=got.settings??got;
  if(!Object.entries(values).every(([key,value])=>String(actual[key])===String(value)))throw Error(`Windhawk settings readback differs: ${mod.id}`);
  tx.mods.at(-1).settings=got;tx.mods.at(-1).artifact=modArtifact(staged);persist();
  console.error(`Theme adapter ${index+1} of ${mods.length} verified.`);
 }
}

const label=op=>op.kind==='lockscreen'?'Windows lock-screen image':op.kind==='windhawk-setting'?`Windhawk/${op.name}`:op.kind==='registry'?`${op.key}/${op.name}`:op.path;
function colorizationIntensityRecovery(op,now) {
 if(!args.restoreColorizationIntensity||op.kind!=='registry'||op.key!=='Software\\Microsoft\\Windows\\DWM'||op.name!=='ColorizationColor')return false;
 const valid=value=>value?.exists===true&&value.type==='DWord'&&Number.isInteger(value.value)&&value.value>=0&&value.value<=0xffffffff;
 if(![op.before,op.after,now].every(valid))return false;
 // Explicit recovery of the former opaque mapping only. Accept exactly the
 // original intensity plus the recorded installed RGB, never a different RGB,
 // type, missing value, or arbitrary intensity. Preserve both original receipts.
 const intensity=Math.floor(op.before.value/0x1000000);
 return intensity!==0xff&&Math.floor(op.after.value/0x1000000)===0xff
  &&now.value===intensity*0x1000000+op.after.value%0x1000000;
}
const currentPath=path.join(state,'current.json');
function updatePointer() {
 const active=history.transactions.filter(t=>t.status==='applied').at(-1);
 if(active)atomic(currentPath,JSON.stringify({revision:active.revision,mode:active.mode})+'\n');
 else if(fs.existsSync(currentPath))fs.unlinkSync(safe(currentPath));
}
function restore(tx) {
 const conflicts=[];
 // A durable incomplete status owns all pending expectations until refresh and
 // exact readback succeed. Never expose a restored transaction before activation.
 tx.status='restore-conflict';persist();
 const restoredModMatches=(mod)=>{
  const expected=mod.restorePending,shown=wh(['mod','show',mod.id],true);
  if(!expected.exists)return !shown;
  return shown?.metadata?.version===expected.version&&eq(shown.config,expected.config)
   &&eq(wh(['mod','settings','get',mod.id]),expected.settings)
   &&(!expected.artifact||sameModArtifact(shown,expected.artifact));
 };
 for(const mod of [...(tx.mods??[])].reverse()) {
  if(mod.restored)continue;
  // No write was acquired: preserve the live instance and any later user edit.
  if(mod.unchanged){mod.restored=true;persist();continue;}
  console.error(`Restoring theme adapter ${mod.sourceId??mod.id}. Saved source may need compilation.`);
  try {
   if(mod.restorePending){if(!restoredModMatches(mod))conflicts.push(mod.id);continue;}
   if(!wh(['mod','show',mod.id],true)&&!mod.before){mod.restorePending={exists:false};persist();continue;}
   const shown=wh(['mod','show',mod.id]),currentSettings=wh(['mod','settings','get',mod.id]);
   const reuseRestore=mod.reused&&mod.before&&sameSettingKeys(currentSettings,mod.beforeSettings)
    &&sameModArtifact(shown,compiledReceipt(mod));
   // An interrupted settings-only restore may already have written the exact
   // saved values. Require the same binary/config proof before resuming it.
   if(mod.settings&&!eq(currentSettings,mod.settings)
      &&!(reuseRestore&&eq(currentSettings,mod.beforeSettings))){conflicts.push(mod.id);continue;}
   if(!reuseRestore&&mod.backup&&mod.backupSha256&&hash(fs.readFileSync(safe(mod.backup)))!==mod.backupSha256)throw Error('Saved adapter export digest mismatch');
   wh(['mod','disable',mod.id]);
   if(reuseRestore){
    console.error('Restoring saved settings using the verified compiled adapter: '+mod.sourceId+'.');
    whSettings(mod.id,mod.beforeSettings.settings);
    if(!eq(wh(['mod','settings','get',mod.id]),mod.beforeSettings))throw Error('Saved settings readback differs');
    if(mod.before.config.disabled===false)wh(['mod','enable',mod.id]);
    if(!eq(wh(['mod','show',mod.id]).config,mod.before.config))throw Error('Saved configuration readback differs');
   }else if(mod.backup){
    wh(['--yes','data','import',mod.backup,'--mods',mod.id,'--no-app-settings','--offline']);
    if(mod.beforeSourceSha256){
     const prior=previousManagedMod(tx,mod.id),restored=wh(['mod','show',mod.id]);
     if(!prior||prior.sourceSha256!==mod.beforeSourceSha256||exportedSourceDigest(mod.backup,mod.id)!==prior.sourceSha256
       ||restored.metadata?.version!==prior.version||!eq(wh(['mod','settings','get',mod.id]),mod.beforeSettings)
       ||!sameRestoredConfig(restored.config,mod.before.config))throw Error('Restored adapter identity or settings mismatch');
     const artifact=modArtifact(restored);if(!artifact)throw Error('Restored adapter has no compiled artifact');
     // A managed offline import recompiles the exact saved source. Retain the
     // original compilation receipt as history and append the new identity.
     prior.compilationHistory??=[];
     prior.compilationHistory.push({sourceSha256:prior.sourceSha256,artifact:prior.artifact});
     prior.restorationReceipts??=[];
     prior.restorationReceipts.push({restoredBy:tx.id,sourceSha256:prior.sourceSha256,artifact});
     // The effective field remains readable by retained older Test/Guard runtimes.
     prior.artifact=artifact;
    }
   }
   else if(mod.before===null)wh(['--yes','mod','remove',mod.id]);
   else throw Error('Missing recovery export for existing adapter');
   const restored=wh(['mod','show',mod.id],true);
   mod.restorePending=restored?{exists:true,version:restored.metadata?.version,config:restored.config,settings:wh(['mod','settings','get',mod.id]),artifact:modArtifact(restored)}:{exists:false};persist();
  }catch(error){conflicts.push(`${mod.id}: ${error.message}`);}
 }
 console.error('Restoring saved personalization and application settings.');
 // If nobody edited a JSON document since this transaction, restore its exact
 // bytes (including comments, absent parents and original file absence).
 const exact=new Set();
 for(const snapshot of tx.documents??[]) {
  if(!snapshot.after||!tx.operations.some(op=>op.applied&&op.kind==='json'&&op.path===snapshot.path))continue;
  try {
   const op={kind:'file',path:snapshot.path};
   const now=get(op);
   if(eq(now,snapshot.after)||(snapshot.restorePending&&eq(now,snapshot.before))){
    if(!eq(now,snapshot.before))put(op,snapshot.before);
    if(!eq(get(op),snapshot.before))throw Error('Document restoration readback failed');
    snapshot.restorePending=true;exact.add(snapshot.path);
    for(const item of tx.operations)if(item.applied&&item.kind==='json'&&item.path===snapshot.path)item.restorePending=true;
    persist();
   }else if(snapshot.restorePending){delete snapshot.restorePending;persist();}
  }catch(error){conflicts.push(`${snapshot.path}: ${error.message}`);}
 }
 for(const op of tx.operations.toReversed()) {
  if(!op.applied||exact.has(op.path))continue;
  try {
   const now=get(op);
   if(op.kind==='lockscreen'&&choiceFor(op)){if(!eq(now,expectedValue(op))){conflicts.push(label(op));continue;}op.restorePending=true;persist();continue;}
   if(eq(now,op.before)){op.restorePending=true;persist();continue;}
   if(!eq(now,op.after)){
    if(!colorizationIntensityRecovery(op,now)){conflicts.push(label(op));continue;}
    op.intensityRecovery={observed:now,recordedAfter:op.after};persist();
   }
   put(op,op.before);
   if(!eq(get(op),op.before))throw Error('Restoration readback failed');
   op.restorePending=true;persist();
  }catch(error){conflicts.push(`${label(op)}: ${error.message}`);}
 }
 const pending=tx.operations.filter(op=>op.applied&&op.restorePending);
 const pendingMods=(tx.mods??[]).filter(mod=>mod.restorePending&&!mod.restored);
 let refreshed=true;
 if(pending.length||pendingMods.length)try{ps({operation:'refresh'});}catch(error){refreshed=false;conflicts.push(`Personalization refresh: ${error.message}`);}
 if(refreshed){
  const verifiedDocuments=new Set();
  for(const snapshot of tx.documents??[])if(snapshot.restorePending)try{
   if(!eq(get({kind:'file',path:snapshot.path}),snapshot.before)){conflicts.push(snapshot.path);continue;}
   verifiedDocuments.add(snapshot.path);delete snapshot.restorePending;persist();
  }catch(error){conflicts.push(`${snapshot.path}: ${error.message}`);}
  for(const op of pending)try{
   if(exact.has(op.path)?!verifiedDocuments.has(op.path):!eq(get(op),op.kind==='lockscreen'&&choiceFor(op)?expectedValue(op):op.before)){conflicts.push(label(op));continue;}
   op.applied=false;delete op.restorePending;persist();
  }catch(error){conflicts.push(`${label(op)}: ${error.message}`);}
  for(const mod of pendingMods)try{
   if(!restoredModMatches(mod)){conflicts.push(mod.id);continue;}
   mod.restored=true;delete mod.restorePending;persist();
  }catch(error){conflicts.push(`${mod.id}: ${error.message}`);}
 }
 tx.status=conflicts.length?'restore-conflict':'restored';
 if(!conflicts.length)for(const receipt of history.lockscreenAcceptances??[])if(receipt.transaction===tx.id&&receipt.status==='pending')receipt.status='rolledback';
 persist();
 return [...new Set(conflicts)];
}
const fullMismatch=tx=>history.schemaVersion===2&&tx?.mode==='Full'&&tx.revision!==history.lifecycleRevision;
function verify({checkEngine=true,pending}={}) {
 const active=history.transactions.filter(t=>t.status==='applied');
 if(pending)active.push(pending);
 const tx=active.at(-1);
 if(!tx)throw Error('No installed transaction');
 if(!pending&&fullMismatch(tx))return {result:'failed',revision:tx.revision,failed:['Full appearance differs from capable lifecycle; matching Update or complete recovery required'],limitations:settings.limitations};
 const effective=new Map();
 for(const t of active)for(const op of t.operations)if(op.applied)effective.set(opId(op),op);
 const failed=[];
 for(const op of effective.values())try{if(!eq(get(op),expectedValue(op,pending)))failed.push(label(op));}catch(error){failed.push(label(op));}
 if(tx.mode==='Full') {
  try{assertExcludedAdaptersAbsent();}catch(error){failed.push(error.message);}
  if(checkEngine&&!engineRunning())failed.push('theme engine is not running');
  if(!compat())failed.push('shell compatibility');
  for(const mod of tx.mods??[])try{
   if(!eq(wh(['mod','settings','get',mod.id]),mod.settings))failed.push(`${mod.id}: settings drift`);
   const shown=wh(['mod','show',mod.id]);
   if(shown?.config?.disabled!==false)failed.push(`${mod.id}: disabled or unknown state`);
   if(shown?.metadata?.version!==mod.version)failed.push(`${mod.id}: version drift`);
   if(compiledReceipt(mod)&&!sameModArtifact(shown,compiledReceipt(mod)))failed.push(`${mod.id}: compiled artifact drift`);
  }catch(error){failed.push(`${mod.id}: ${error.message}`);}
 }
 return {result:failed.length?'failed':'passed',revision:tx.revision,failed,limitations:settings.limitations};
}
if(action==='Plan') {
 const report=compatibility();
 if(args.mode==='Full'&&report.compatible)assertExcludedAdaptersAbsent();
 console.log(JSON.stringify({action,mode:args.mode,compatible:report.compatible,compatibility:report,excludedAdapters:[...adapterExclusions()],operations:ops.map(op=>({kind:op.kind,target:label(op),keys:op.keys??op.name,changes:!eq(get(op),op.after)})),...(keeping||lockscreenCandidate?{lockScreenPreservation:{valueSha256:keeping?args.keepLockScreenValueSha256:lockscreenCandidate.valueSha256,journalSha256:journalInputSha,newAcceptance:!!lockscreenChoice||!!lockscreenCandidate,requested:keeping}}:{}),limitations:settings.limitations},null,2));
}else if(action==='Test') {
 const result=verify();console.log(JSON.stringify(result,null,2));if(result.failed.length)process.exitCode=1;
}else if(['Restore','Uninstall'].includes(action)) {
 const candidates=history.transactions.filter(t=>t.status!=='restored');
 const selected=args.latest?candidates.slice(-1):candidates;
 const remaining=history.transactions.filter(t=>t.status==='applied'&&!selected.includes(t)).at(-1);
 if(action==='Restore'&&args.latest&&fullMismatch(remaining))throw Error('Restore-Latest would leave an older Full guard; use matching Update or complete capable Restore/Uninstall');
 const conflicts=[];
 for(const [index,tx] of selected.toReversed().entries()) {
  console.error(`Restoring saved update ${index+1} of ${selected.length}.`);
  conflicts.push(...restore(tx));
  // Never traverse older baselines through a newer unresolved transaction.
  if(conflicts.length)break;
  updatePointer();
 }
 // Resume an interruption after the last restored receipt but before its
 // pointer update, without reacquiring any released setting ownership.
 if(!selected.length)updatePointer();
 console.log(JSON.stringify({result:conflicts.length?'conflicts':'restored',conflicts,recovery:conflicts.length?'Resolve the listed values using journal.json, then rerun Restore. Backups are retained.':null}));
 if(conflicts.length)process.exitCode=2;
}else if(action==='Guard') {
 const tx=history.transactions.filter(x=>x.status==='applied'&&x.mode==='Full').at(-1);
 if(tx){
  const failures=[];
  // Disable every managed mod before deciding whether this sign-in may activate it.
  for(const mod of tx.mods??[])try{wh(['mod','disable',mod.id]);}catch(error){failures.push(`${mod.id}: ${error.message}`);}
  if(fullMismatch(tx))failures.push('Full appearance differs from capable lifecycle; matching Update or complete recovery required');
  else{
  if(!compat())failures.push('unknown shell compatibility');
  try{assertExcludedAdaptersAbsent();}catch(error){failures.push(error.message);}
  for(const mod of tx.mods??[])try{
   const shown=wh(['mod','show',mod.id]);
   if(shown.metadata?.version!==mod.version||!eq(wh(['mod','settings','get',mod.id]),mod.settings))failures.push(`${mod.id}: version or settings drift`);
   if(compiledReceipt(mod)&&!sameModArtifact(shown,compiledReceipt(mod)))failures.push(`${mod.id}: compiled artifact drift`);
  }catch(error){failures.push(`${mod.id}: ${error.message}`);}
  if(wh(['app','settings','get']).settings.disableUpdateCheck!==true)failures.push('dependency update policy changed');
  }
  if(!failures.length)try{for(const mod of tx.mods??[])wh(['mod','enable',mod.id]);startWindhawk();}catch(error){failures.push(error.message);for(const mod of tx.mods??[])try{wh(['mod','disable',mod.id]);}catch{}}
  console.log(JSON.stringify({shell:failures.length?'disabled-incompatible':'enabled',failures}));
  if(failures.length)process.exitCode=2;
 }
}else if(['Apply','Update'].includes(action)) {
 if(args.mode==='Full'&&!compat())throw Error('Full preflight failed: unsupported Windows/shell fingerprint');
 if(args.mode==='Full')assertExcludedAdaptersAbsent();
 const currentMode=history.transactions.filter(t=>t.status==='applied').at(-1)?.mode;
 if(currentMode&&currentMode!==args.mode)throw Error('Restore the installed mode before changing Full/Native mode');
 const pending=history.transactions.find(x=>['applying','restore-conflict'].includes(x.status));
 if(pending)throw Error('Incomplete transaction: run Restore before another Apply');
 if(fixture&&args.fixtureBeforePlanningValues)for(const [target,value]of Object.entries(args.fixtureBeforePlanningValues)){const [key,name]=target.split('|');ps({operation:'set',key,name,value});}
 // User edits of an existing managed value require conflict resolution first.
 const effective=new Map();
 for(const tx of history.transactions.filter(t=>t.status==='applied'))for(const op of tx.operations)if(op.applied)effective.set(opId(op),op);
 for(const op of ops){const managed=effective.get(opId(op));if(managed&&!eq(get(op),op.kind==='lockscreen'&&lockscreenChoice?lockscreenChoice.value:expectedValue(managed)))throw Error(`Managed setting conflict: ${label(op)}. Restore and resolve it before applying.`);}
 const planned=ops.map(({planningSnapshot,...op})=>{
  const before=get(op);
  if(planningSnapshot&&!eq(before,planningSnapshot))throw Error('Concurrent edit during dependent colorization planning; no settings changed');
  return {...op,before};
 }).filter(op=>!eq(op.before,op.after));
 const previous=history.transactions.filter(t=>t.status==='applied').at(-1);
 if(!planned.length&&!lockscreenChoice&&previous?.revision===args.revision&&previous?.mode===args.mode) {
  const checked=verify({checkEngine:false});if(checked.failed.length)throw Error('Installed state drift; run Test for details');
  if(args.mode==='Full')startWindhawk();
  console.log(JSON.stringify({result:'unchanged',revision:args.revision}));
 }else {
  const documents=[...new Set(planned.filter(op=>op.kind==='json').map(op=>op.path))].map(p=>({path:p,before:get({kind:'file',path:p})}));
  const tx={id:crypto.randomUUID(),revision:args.revision,mode:args.mode,status:'applying',operations:planned,documents,mods:[]};
  if(lockscreenChoice){
   if(!/^[0-9a-f]{64}$/.test(args.cacheManifestSha256??''))throw Error('Verified capable manifest binding required');
   const capability=capableCache(args.revision,hash(fs.readFileSync(path.join(source,'dist/runtime.cjs'))),args.cacheManifestSha256);savedCapableRecovery(capability.release);
   if(hash(fs.readFileSync(journal))!==journalInputSha||!eq(get({kind:'lockscreen'}),lockscreenChoice.value))throw Error('Concurrent edit before lock-screen acceptance');
   history.schemaVersion=2;history.lifecycleRevision=args.revision;history.lifecycleRuntimeSha256=capability.runtimeHash;history.lifecycleManifestSha256=capability.manifestHash;
   history.lockscreenAcceptances??=[];history.lockscreenAcceptances.push({...lockscreenChoice,status:'pending',transaction:tx.id});
  }
  history.transactions.push(tx);persist();
  try {
   stageMods(tx);
   console.error('Applying personalization and application settings.');
   let completed=0;
   for(const op of planned) {
    if(!eq(get(op),op.before))throw Error('Concurrent edit before write');
    op.applied=true;persist();put(op,op.after);
    if(!eq(get(op),op.after))throw Error('Readback failed');
    const document=documents.find(d=>d.path===op.path);
    if(document){document.after=get({kind:'file',path:op.path});persist();}
    if(fixture&&args.failAfter===++completed)throw Error('Injected partial failure');
   }
   console.error('Refreshing the theme and verifying activation.');
   ps({operation:'refresh'});
   if(args.mode==='Full'&&!compat())throw Error('Compatibility changed during apply');
   for(const mod of tx.mods)if(!mod.unchanged)wh(['mod','enable',mod.id]);
   if(args.mode==='Full')startWindhawk();
   const activated=verify({pending:tx});
   if(activated.failed.length)throw Error('Post-refresh verification failed: '+activated.failed.join(', '));
   if(lockscreenChoice&&!eq(get({kind:'lockscreen'}),lockscreenChoice.value))throw Error('Concurrent edit before lock-screen acceptance commit');
   if(history.schemaVersion===2){if(!/^[0-9a-f]{64}$/.test(args.cacheManifestSha256??''))throw Error('Verified capable manifest binding required');const capability=capableCache(args.revision,hash(fs.readFileSync(path.join(source,'dist/runtime.cjs'))),args.cacheManifestSha256);savedCapableRecovery(capability.release);history.lifecycleRevision=args.revision;history.lifecycleRuntimeSha256=capability.runtimeHash;history.lifecycleManifestSha256=capability.manifestHash;}
   for(const receipt of history.lockscreenAcceptances??[])if(receipt.transaction===tx.id&&receipt.status==='pending')receipt.status='committed';
   tx.status='applied';persist();updatePointer();
   console.log(JSON.stringify({result:'applied',revision:args.revision,changes:planned.length,limitations:settings.limitations}));
  }catch(error) {
   console.error('Installation failed; reversing this transaction before returning the error.');
   for(const receipt of history.lockscreenAcceptances??[])if(receipt.transaction===tx.id&&receipt.status==='committed'){receipt.status='pending';tx.status='applying';persist();}
   for(const mod of tx.mods)if(!mod.unchanged)try{wh(['mod','disable',mod.id]);}catch{}
   const conflicts=restore(tx);
   if(!conflicts.length)updatePointer();
   throw Error(`${error.message}; rollback ${conflicts.length?'needs conflict recovery; run Restore':'completed'}`);
  }
 }
}else throw Error('Unknown lifecycle action');
