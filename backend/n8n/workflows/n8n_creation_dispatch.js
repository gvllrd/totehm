import { workflow, trigger, node } from '@n8n/workflow-sdk';

const everyMinute = trigger({
  type: 'n8n-nodes-base.scheduleTrigger',
  version: 1.2,
  config: {
    name: 'Every minute',
    parameters: { rule: { interval: [{ field: 'minutes', minutesInterval: 1 }] } },
  },
});

const dispatch = node({
  type: 'n8n-nodes-base.httpRequest',
  version: 4.2,
  config: {
    name: 'Route pending V2 decisions',
    parameters: {
      method: 'POST',
      url: 'https://abujjbkbbiumxrokozph.supabase.co/rest/v1/rpc/creation_dispatch',
      sendHeaders: true,
      headerParameters: { parameters: [
        { name: 'apikey', value: '={{ $env.SB_KEY || $vars.SB_KEY }}' },
        { name: 'Authorization', value: '=Bearer {{ $env.SB_KEY || $vars.SB_KEY }}' },
      ] },
      sendBody: true,
      specifyBody: 'json',
      jsonBody: '={{ JSON.stringify({ p_execution: String($execution.id), p_limit: 25 }) }}',
      options: { timeout: 20000 },
    },
  },
});

const validate = node({
  type: 'n8n-nodes-base.code',
  version: 2,
  config: {
    name: 'Check routing receipt',
    parameters: {
      jsCode: "const receipt = $input.first().json;\nif (!Number.isInteger(receipt.processed) || typeof receipt.busy !== 'boolean' || !Array.isArray(receipt.routes) || receipt.routes.length !== receipt.processed) {\n  throw new Error('Supabase did not confirm creation routing');\n}\nreturn [{ json: receipt }];",
    },
  },
});

export default workflow('totehm-creation-dispatch', 'TOTEHM — Creation dispatch V2')
  .add(everyMinute)
  .to(dispatch)
  .to(validate);
