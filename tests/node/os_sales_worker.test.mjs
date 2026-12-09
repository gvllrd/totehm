import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { run, validateResearch } from "../../backend/n8n/workers/os_sales_worker.mjs";
const result = {
  title:"Commercial research pilot",why:"A researched opportunity for the Creator Economy",
  how:"Review sourced prospects and prepare a versioned approval dossier",
  what:"Sign the exact source-qualified email drafts and recipients",
  items:[{
    name:"Fictional example",email:"test@example.com",subject:"TOTEHM introduction",
    text:"This is a fictional example message used only in an isolated unit test.",
    source_url:"https://example.com",source_checked_at:"2026-12-08",legal_basis:"review_required"
  }]
};
const env = {
  SUPABASE_URL:"https://db.example.test",SUPABASE_SERVICE_ROLE_KEY:"test-secret",
  OS_AGENT_ENDPOINT:"https://agent.example.test",OS_AGENT_TOKEN:"test-ai-token"
};
const json = (data) => ({ ok:true, status:200, json:async()=>data });
test("validates sourced draft",()=>assert.equal(validateResearch(result),result));
test("rejects unsourced content",()=>assert.throws(()=>validateResearch({...result,items:[{...result.items[0],source_url:"http://example.com"}]})));
test("idle without a job",async()=>{
  let calls=[];const out=await run({env,fetchImpl:async(url)=>{calls.push(url);return json(null);},logger:{log(){},error(){}}});
  assert.equal(out.processed,0); assert.equal(calls.length,1);
});
test("finishes a research dossier with no email send",async()=>{
  const calls=[];
  let agentPayload;
  const out=await run({env,fetchImpl:async(url, options)=>{
    calls.push(url);
    if(url.endsWith("/os_sales_claim")) return json({id:"test-job",kind:"sales_research"});
    if(url==="https://agent.example.test"){
      agentPayload=JSON.parse(options.body);
      return json(result);
    }
    if(url.endsWith("/os_sales_finish"))return json("test-dossier");
    throw new Error("unexpected request");
  },logger:{log(){},error(){}}});
  assert.equal(out.dossier_id,"test-dossier");assert.equal(calls.length,3);
  assert.ok(calls.every(url=>!url.includes("resend")));
  const documentPaths = [
    "TOTEHM_OS.md",
    "TOTEHM_OS/departments/vendeurs.md",
    "TOTEHM_OS/departments/persuasifs.md",
    "MARQUE.md",
    "com/README.md"
  ];
  assert.deepEqual(agentPayload.document_urls, documentPaths.map(path =>
    "https://raw.githubusercontent.com/gvllrd/totehm/main/" + path
  ));
  for (const path of documentPaths) {
    assert.ok(existsSync(new URL("../../" + path, import.meta.url)), `Missing document: ${path}`);
  }
});
