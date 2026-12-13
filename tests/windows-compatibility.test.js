import assert from 'node:assert/strict';
import test from 'node:test';
import {readFileSync} from 'node:fs';
import {FINGERPRINT_KEYS,shellCompatibility,stylerSettings} from '../ports/windows/src/compatibility.mjs';

const host=JSON.parse(readFileSync(new URL('../ports/windows/host.json',import.meta.url)));
const known=host.compatibility[0];
test('26300.10075, 26300.10248, 26300.10251 and 26300.10253 replace retired hosts without admitting adjacent updates or mixed identities',()=>{
 const actual10075={build:26300,ubr:10075,architecture:'X64',explorerVersion:'10.0.26100.10068',
  explorerFixedVersion:'10.0.26100.10068',startDockedVersion:'10.0.26100.10068',
  settingsVersion:'10.0.26100.10075',shellExperienceVersion:'10.0.26100.9818',
  searchVersion:'2610.23000.200.0',startPackageVersion:'10.0.26100.4768',
  shellPackageVersion:'10.0.26100.10068',clientPackageVersion:'1000.26100.505.0',startLayout:'redesigned'};
 const actual10248={build:26300,ubr:10248,architecture:'X64',explorerVersion:'10.0.26100.10068',
  explorerFixedVersion:'10.0.26100.10248',startDockedVersion:'10.0.26100.10248',
  settingsVersion:'10.0.26100.10248',shellExperienceVersion:'10.0.26100.10248',
  searchVersion:'2610.23000.200.0',startPackageVersion:'10.0.26100.4768',
  shellPackageVersion:'10.0.26100.10068',clientPackageVersion:'1000.26100.506.0',startLayout:'redesigned'};
 assert.equal(shellCompatibility(actual10075,host.compatibility).compatible,true);
 assert.equal(shellCompatibility(actual10248,host.compatibility).compatible,true);
 const actual10251={...actual10248,ubr:10251};
 assert.deepEqual(host.compatibility[2],{...actual10251,status:'candidate'});
 assert.equal(shellCompatibility(actual10251,host.compatibility).compatible,true);
 assert.equal(shellCompatibility({...actual10251,explorerFixedVersion:'10.0.26100.10251'},host.compatibility).compatible,false);
 const actual10253={...actual10248,ubr:10253};
 assert.deepEqual(host.compatibility[3],{...actual10253,status:'candidate'});
 assert.equal(shellCompatibility(actual10253,host.compatibility).compatible,true);
 assert.equal(shellCompatibility({...actual10253,explorerFixedVersion:'10.0.26100.10253'},host.compatibility).compatible,false);
 assert.equal(shellCompatibility({...actual10253,clientPackageVersion:'1000.26100.505.0'},host.compatibility).compatible,false);
 for(const build of [26200,26300]){
  const retired={...actual10075,build,ubr:9550,explorerFixedVersion:'10.0.26100.9549',startDockedVersion:'10.0.26100.9549'};
  assert.equal(shellCompatibility(retired,host.compatibility).compatible,false);
 }
 for(const ubr of [9711,9817,9818,9819,9973,9974,9975,10074,10076,10247,10249,10250,10252,10254]){
  assert.equal(shellCompatibility({...actual10075,ubr},host.compatibility).compatible,false);
  assert.equal(shellCompatibility({...actual10248,ubr},host.compatibility).compatible,false);
 }
 assert.equal(shellCompatibility({...actual10075,ubr:9818,explorerFixedVersion:'10.0.26100.9818'},host.compatibility).compatible,false);
 // A current display version cannot admit an older fixed binary identity or cross-host mix.
 assert.equal(shellCompatibility({...actual10075,explorerFixedVersion:'10.0.26100.9711'},host.compatibility).compatible,false);
 assert.equal(shellCompatibility({...actual10075,ubr:10248},host.compatibility).compatible,false);
 assert.equal(shellCompatibility({...actual10248,explorerFixedVersion:'10.0.26100.10068'},host.compatibility).compatible,false);
 assert.equal(shellCompatibility({...actual10248,clientPackageVersion:'1000.26100.505.0'},host.compatibility).compatible,false);
});
test('every shell and package input must match; missing or changed fields fail closed',()=>{
 for(const known of host.compatibility){
 assert.equal(shellCompatibility(known,host.compatibility).compatible,true);
 for(const field of FINGERPRINT_KEYS){
  const absent={...known};delete absent[field];
  assert.equal(shellCompatibility(absent,host.compatibility).compatible,false,`${field}: absent`);
  assert.equal(shellCompatibility({...known,[field]:'unknown'},host.compatibility).compatible,false,`${field}: unknown`);
  assert.equal(shellCompatibility({...known,[field]:'different'},host.compatibility).compatible,false,`${field}: changed`);
 }
 assert.equal(shellCompatibility({...known,startLayout:'classic'},host.compatibility).compatible,false);
 }
 assert.equal(shellCompatibility({...known,build:known.build+1},host.compatibility).compatible,false);
});
test('Start styles select one known layout without changing Windows layout behavior',()=>{
 const base={theme:'',controlStyles:[{target:'TextBlock',styles:['Foreground=rose']}]};
 const variants={classic:[{target:'Classic'}],redesigned:[{target:'Redesigned'}]};
 for(const layout of Object.keys(variants)){
  const result=stylerSettings(base,variants,layout);
  assert.equal(result.disableNewStartMenuLayout,'default');
  assert.deepEqual(result.controlStyles,[...base.controlStyles,...variants[layout]]);
 }
 assert.throws(()=>stylerSettings(base,variants,'unknown'),/Unknown Start layout/);
 assert.deepEqual(stylerSettings(base,undefined,'unknown'),base);
 assert.equal(base.controlStyles.length,1);
});
