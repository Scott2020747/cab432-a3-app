import { SSMClient, GetParametersCommand } from '@aws-sdk/client-ssm';
const region = process.env.AWS_REGION || 'ap-southeast-2';
const ssm = new SSMClient({ region });

export async function loadFromSSM() {
  const names = (process.env.SSM_PARAM_NAMES || '')
    .split(',')
    .map(s => s.trim())
    .filter(Boolean);
  if (!names.length) return;

  try {
    const resp = await ssm.send(new GetParametersCommand({ Names: names, WithDecryption: true }));
    for (const p of (resp.Parameters || [])) {
      process.env[p.Name.split('/').pop()] = p.Value; // last segment as key
    }
    console.log(`[SSM] Loaded ${resp.Parameters?.length || 0} parameters.`);
  } catch (e) {
    console.log(`[SSM] Skipped: ${e?.message || e}`);
    throw e;
  }
}
