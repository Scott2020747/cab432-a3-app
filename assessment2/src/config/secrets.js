import { SecretsManagerClient, GetSecretValueCommand } from '@aws-sdk/client-secrets-manager';
const region = process.env.AWS_REGION || 'ap-southeast-2';
const sm = new SecretsManagerClient({ region });

export async function loadFromSecrets() {
  const id = process.env.PG_SECRET_ID;
  if (!id) return;
  try {
    const resp = await sm.send(new GetSecretValueCommand({ SecretId: id }));
    const txt = resp.SecretString || Buffer.from(resp.SecretBinary || '', 'base64').toString('utf-8');
    const json = JSON.parse(txt);
    for (const [k, v] of Object.entries(json)) process.env[k] = String(v);
    console.log(`[Secrets] Loaded keys: ${Object.keys(json).join(', ')}`);
  } catch (e) {
    console.log(`[Secrets] Skipped: ${e?.message || e}`);
    throw e;
  }
}
