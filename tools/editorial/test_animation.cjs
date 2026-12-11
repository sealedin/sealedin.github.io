// Exercise lifecycle guarantees without a browser dependency or live requests.
const assert = require('node:assert/strict');
const vm = require('node:vm');
const fs = require('node:fs');
const callbacks = {}; let pending = null, observer;
const classes = new Set();
const nodes = Object.fromEntries(['.motion-control','.scenario-label','.flow-explanation','.gate-state'].map(k => [k,{textContent:'',hidden:true,addEventListener:(event,fn)=>callbacks[k+event]=fn,setAttribute(){}}]));
const flow = {dataset:{step:'static'}, querySelector:k=>nodes[k], classList:{add:k=>classes.add(k),remove:k=>classes.delete(k)}};
const media = {matches:false,addEventListener:(event,fn)=>callbacks.media=fn};
const document = {hidden:false,querySelector:()=>flow,addEventListener:(event,fn)=>callbacks[event]=fn};
const window = {matchMedia:()=>media,IntersectionObserver:true};
const context = {window,document,IntersectionObserver:class{constructor(fn){observer=fn}observe(){}},setTimeout:fn=>{assert.equal(pending,null,'at most one scheduled transition');pending=fn;return 1},clearTimeout:()=>pending=null};
vm.runInNewContext(fs.readFileSync('site/assets/blog-verification.js','utf8'),context);
assert.equal(pending,null,'offscreen has no timer');
observer([{isIntersecting:true}]);assert.equal(flow.dataset.step,'request');
function tick(){assert.ok(pending);const fn=pending;pending=null;fn();}
const seen=[];for(let i=0;i<9;i++){seen.push(flow.dataset.step);tick();}
assert.deepEqual(seen,['request','evidence','verified','send','reply','request','evidence','reject','blocked']);
callbacks['.motion-controlclick']();assert.equal(pending,null);assert.equal(nodes['.motion-control'].textContent,'Resume animation');
callbacks['.motion-controlclick']();assert.ok(pending);
document.hidden=true;callbacks.visibilitychange();assert.equal(pending,null);
document.hidden=false;callbacks.visibilitychange();assert.ok(pending);
observer([{isIntersecting:false}]);assert.equal(pending,null);
observer([{isIntersecting:true}]);media.matches=true;callbacks.media();assert.equal(pending,null);assert.equal(flow.dataset.step,'static');assert.equal(nodes['.motion-control'].hidden,true);
media.matches=false;callbacks.media();assert.ok(pending);
console.log('PASS: sequence, failure boundary, pause/resume, hidden tab, offscreen, reduced motion, single timer');
