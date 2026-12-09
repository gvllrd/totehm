import { workflow, trigger, node, expr, newCredential } from "@n8n/workflow-sdk";

const gateway = "https://abujjbkbbiumxrokozph.supabase.co/functions/v1/os-gek003";
const request = {
  method: "POST",
  url: gateway,
  authentication: "genericCredentialType",
  genericAuthType: "httpBearerAuth",
  sendBody: true,
  contentType: "json",
  specifyBody: "json",
  options: { timeout: 10000, redirect: { redirect: { followRedirects: false } } },
};
const start = trigger({
  type: "n8n-nodes-base.executeWorkflowTrigger", version: 1.2,
  config: { name: "Mission Direction et dossier Vendeurs", parameters: { inputSource: "passthrough" } },
});
const enqueue = node({
  type: "n8n-nodes-base.httpRequest", version: 4.4,
  config: {
    name: "Enregistrer la mission Direction",
    credentials: { httpBearerAuth: newCredential("GEK-003 Direction") },
    parameters: { ...request, jsonBody: expr("{{ JSON.stringify({ ...$json.mission, action: 'enqueue' }) }}") },
  },
});
const prepare = node({
  type: "n8n-nodes-base.httpRequest", version: 4.4,
  config: {
    name: "Figer la version complète des Vendeurs",
    credentials: { httpBearerAuth: newCredential("GEK-003 Vendeurs") },
    parameters: {
      ...request,
      jsonBody: expr("{{ JSON.stringify({ action: 'prepare', id: $json.data.id, dossier: $('Mission Direction et dossier Vendeurs').item.json.dossier }) }}"),
    },
  },
});
export default workflow("gek003", "TOTEHM OS — GEK-003 Direction et Vendeurs", {
  callerPolicy: "workflowsFromAList",
  callerIds: "8PapvDhipxqP5J9W",
  executionTimeout: 45,
  saveDataSuccessExecution: "none",
  saveDataErrorExecution: "none",
  saveManualExecutions: false,
  saveExecutionProgress: false,
})
  .add(start).to(enqueue).to(prepare);
