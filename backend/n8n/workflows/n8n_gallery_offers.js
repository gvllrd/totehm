import { workflow, trigger, node } from '@n8n/workflow-sdk';

const onceADay = trigger({
  type: 'n8n-nodes-base.scheduleTrigger',
  version: 1.2,
  config: {
    name: 'Once a day',
    parameters: { rule: { interval: [{ field: 'days', daysInterval: 1, triggerAtHour: 9, triggerAtMinute: 7 }] } },
  },
});

const deliver = node({
  type: 'n8n-nodes-base.httpRequest',
  version: 4.2,
  config: {
    name: 'Run the gallery mail',
    parameters: {
      method: 'POST',
      url: 'https://abujjbkbbiumxrokozph.supabase.co/functions/v1/gallery',
      sendHeaders: true,
      headerParameters: { parameters: [
        { name: 'apikey', value: '={{ $env.SB_KEY || $vars.SB_KEY }}' },
        { name: 'Authorization', value: '=Bearer {{ $env.SB_KEY || $vars.SB_KEY }}' },
      ] },
      sendBody: true,
      specifyBody: 'json',
      jsonBody: '{"action":"deliver"}',
      options: { timeout: 150000 },
    },
  },
});

const validate = node({
  type: 'n8n-nodes-base.code',
  version: 2,
  config: {
    name: 'Check the mail receipt',
    parameters: {
      jsCode: "const receipt = $input.first().json;\nconst counted = ['planned', 'sent', 'waiting', 'failed'].every((key) => Number.isInteger(receipt[key]));\nif (receipt.ok !== true || !counted || !['locked', 'off', 'review', 'auto'].includes(receipt.mode)) {\n  throw new Error('Supabase did not confirm the gallery run');\n}\nif (receipt.waiting && !receipt.sent) {\n  throw new Error('No letter could leave. ' + receipt.waiting + ' waiting: read totehm.space/galleries, then Resend');\n}\nreturn [{ json: receipt }];",
    },
  },
});

export default workflow('totehm-gallery-offers', 'TOTEHM — Galleries')
  .add(onceADay)
  .to(deliver)
  .to(validate);
