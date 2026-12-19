import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { enrich, mergePatch, OVERLAY } from './sync_openapi.mjs';
const live = () => JSON.parse(readFileSync(new URL('../site/openapi.json',import.meta.url),'utf8'));
test('documentation enrichment is idempotent and preserves unrelated upstream changes',()=>{
 const doc=live();doc.paths['/future-endpoint']={get:{operationId:'future',responses:{200:{description:'future'}}}};
 doc.info.version='future-version';
 doc.components.schemas.NewUpstreamSchema={type:'string'};
 const enriched=enrich(JSON.stringify(doc));const result=JSON.parse(enriched);
 assert.equal(enrich(enriched),enriched);
 assert.deepEqual(result.paths['/future-endpoint'],doc.paths['/future-endpoint']);
 assert.equal(result.info.version,'future-version');
 assert.deepEqual(result.components.schemas.NewUpstreamSchema,{type:'string'});
 assert.equal(result.paths['/v1/chat/completions'].post.responses['200'].content['application/json'].schema.$ref,'#/components/schemas/ChatCompletion');
 assert.ok(result['x-sealedin-documentation'].overlay);
});
test('an upstream route or method removal refuses the overlay',()=>{
 const doc=live();delete doc.paths['/v1/messages'];assert.throws(()=>enrich(JSON.stringify(doc)),/no longer exists/);
 const other=live();delete other.paths['/v1/models'].get;assert.throws(()=>enrich(JSON.stringify(other)),/no longer exists/);
});
test('merge patch handles arrays and deletion without mutating its input',()=>{
 const source={a:{b:1,c:2},d:[1,2]};const patch={a:{b:null,e:3},d:[3]};
 assert.deepEqual(mergePatch(source,patch),{a:{c:2,e:3},d:[3]});
 assert.deepEqual(source,{a:{b:1,c:2},d:[1,2]});
 const overlay=JSON.parse(readFileSync(OVERLAY));assert.deepEqual(Object.keys(overlay).sort(),['components','paths']);
});
