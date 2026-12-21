import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parseArgs } from './frontend-qa.mjs';
import runQA from './frontend-qa.browser.cjs';

test('standard includes refs, mobile base and only specified breakpoint neighbors', () => {
  const c = parseArgs(['--selector','.hs-test','--refs','390,1440','--mobile','390','--breakpoints','768,1200']);
  for (const w of [320,375,390,767,768,769,1199,1200,1201,1440,2560]) assert(c.widths.includes(w));
  for (const w of [575,577,991,993]) assert(!c.widths.includes(w));
  assert.deepEqual(c.refs,[390,1440]);
  assert.deepEqual(c.stressWidths,[320,390,1440]);
});
test('fast is targeted; explicit widths do not expand to all standard widths', () => {
  const c = parseArgs(['--mode','fast','--selector','.hs-test','--refs','375,576','--widths','390,575','--no-screenshots']);
  assert.deepEqual(c.widths,[375,390,575,576]);
  assert.equal(c.screenshots,null);
  assert.deepEqual(c.stressWidths,[]);
  assert.deepEqual(parseArgs(['--mode','fast','--selector','.x','--widths','375,576','--stress']).stressWidths,[375,576]);
  assert.throws(()=>parseArgs(['--mode','fast','--selector','.hs-test']));
});
test('invalid and unsafe options rejected', () => {
  assert.throws(()=>parseArgs(['--selector','.x','--refs','0']));
  assert.throws(()=>parseArgs(['--selector','.x','--refs','375','--url','https://example.org']));
  assert.throws(()=>parseArgs(['--selector','.x','--refs','375','--screenshots','src']));
  assert.throws(()=>parseArgs(['--selector','.x','--refs','375','--emit-mcp']));
  assert.throws(()=>parseArgs(['--selector','.x','--refs','375','--bad']));
});
test('MCP scenario serializes as standalone function', () => {
  const rebuilt = new Function('return (' + runQA.toString() + ')')();
  assert.equal(typeof rebuilt,'function');
});

test('one scenario visits each width, screenshots refs only and reports text stress findings', async () => {
  const visited=[], shots=[], calls=[];
  let width;
  const root={
    count: async()=>1,
    evaluate: async(fn,args)=>{
      calls.push([width,args.stress]);
      return { documentOverflow:0, sectionOverflow:0, duplicateIds:[], broken:[], hiddenSection:false,
        potentialClipping:[], sources:[], metrics:args.isRef?{root:{}}:null,
        stress:args.stress?{testedTextElements:2,addedDocumentOverflow:width===320?20:0,addedSectionOverflow:0,possibleClipping:[]}:null };
    },
    screenshot:async({path})=>shots.push(path)
  };
  const page={on(){},off(){},emulateMedia:async()=>{},setViewportSize:async v=>{width=v.width;visited.push(width);},
    goto:async()=>{},locator:()=>root};
  const c=parseArgs(['--selector','.x','--widths','320,375,768,1440','--refs','375,768,1440']);
  const r=await runQA(page,{...c,url:'http://127.0.0.1:3000/'});
  assert.deepEqual(r.tested,[320,375,768,1440]);
  assert.deepEqual(shots.map(x=>Number(x.match(/(\d+)\.png$/)[1])),[375,768,1440]);
  assert.deepEqual(calls.filter(x=>x[1]).map(x=>x[0]),[320,768,1440]);
  assert.equal(r.stressFindings[0].width,320);
  assert.equal(r.status,'review-findings');
});
