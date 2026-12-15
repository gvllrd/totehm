import {readFile} from 'node:fs/promises';
import assert from 'node:assert/strict';
import vm from 'node:vm';
const workflow=JSON.parse(await readFile(new URL('../../backend/n8n/workflows/n8n_creation_review.json',import.meta.url)));
assert.equal(workflow.active,false);
assert.deepEqual(workflow.nodes.map(n=>n.type),['n8n-nodes-base.executeWorkflowTrigger','n8n-nodes-base.code']);
const review=json=>vm.runInNewContext('(()=>{'+workflow.nodes[1].parameters.jsCode+'})()',{$input:{all:()=>[{json}]}});
const row={event_id:1,request_id:'12345678-0000-4000-8000-012345678901',kind:'luxury',note:'Private'};
for(const action of ['submit','qualify','accept','founder_research','artist_agreement','decline','propose','quote','paid','deliver']){
  const input={...row,action,research:'contacted'};
  const [{json}]=review(input);
  assert(json.requiresHumanReview&&!json.dispatch&&!JSON.stringify(json).includes('Private'));
  assert.equal(json.key,review(input)[0].json.key);
}
assert.equal(review({...row,action:'other'}).length,0);
console.log('PASS inactive creation router, ten human review tasks, stable keys, no private notes or dispatch');
