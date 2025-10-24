// config.js
import 'dotenv/config';
import { DynamoDBClient } from '@aws-sdk/client-dynamodb';
import { DynamoDBDocumentClient } from '@aws-sdk/lib-dynamodb';
import { SSMClient, GetParameterCommand } from '@aws-sdk/client-ssm';
import { SecretsManagerClient, GetSecretValueCommand } from '@aws-sdk/client-secrets-manager';

// ---- base env (region first; needed by SDK clients)
export const AWS_REGION = process.env.AWS_REGION || 'ap-southeast-2';

// ---- optional loaders (non-fatal if denied / missing)
async function loadFromSSM() {
  const names = (process.env.SSM_PARAM_NAMES || '')
    .split(',').map(s => s.trim()).filter(Boolean);
  if (!names.length) return;

  const ssm = new SSMClient({ region: AWS_REGION });
  for (const name of names) {
    try {
      const { Parameter } = await ssm.send(new GetParameterCommand({ Name: name }));
      const key = name.split('/').pop(); // /cab432/a2/S3_BUCKET -> "S3_BUCKET"
      if (key && Parameter?.Value && !process.env[key]) process.env[key] = Parameter.Value;
    } catch {/* ignore */}
  }
}

async function loadFromSecrets() {
  const secretId = process.env.PG_SECRET_ID; // e.g. n11916095-cab432/a2/app-secrets
  if (!secretId) return;

  const sm = new SecretsManagerClient({ region: AWS_REGION });
  try {
    const { SecretString } = await sm.send(new GetSecretValueCommand({ SecretId: secretId }));
    const kv = JSON.parse(SecretString || '{}'); // { YT_API_KEY: "...", FEATURE_TOGGLE: "on" }
    for (const [k, v] of Object.entries(kv)) if (!process.env[k]) process.env[k] = v;
  } catch {/* ignore */}
}

// attempt loads (don’t crash on access denied)
await loadFromSSM().catch(() => {});
await loadFromSecrets().catch(() => {});

// ---- now read env normally
export const API_PREFIX = process.env.API_PREFIX || '/v1';
export const PORT       = parseInt(process.env.PORT || '8080', 10);

export const S3_BUCKET     = process.env.S3_BUCKET || '';
export const DDB_TABLE     = process.env.DDB_TABLE || 'videos_metadata';
export const DDB_JOB_TABLE = process.env.DDB_JOB_TABLE || 'video_jobs';

export const COGNITO_USER_POOL_ID = process.env.COGNITO_USER_POOL_ID || '';
export const COGNITO_CLIENT_ID    = process.env.COGNITO_CLIENT_ID || '';
export const COGNITO_REQUIRE_MFA  = /^true$/i.test(process.env.COGNITO_REQUIRE_MFA || 'false');
export const COGNITO_ADMIN_GROUP  = process.env.COGNITO_ADMIN_GROUP || 'Admin';

export const MEMCACHED_ENDPOINT = process.env.MEMCACHED_ENDPOINT || '';
export const CACHE_TTL_SECONDS  = Number(process.env.CACHE_TTL_SECONDS || 60);

export const QUT_DEFAULT_USERNAME = process.env.QUT_DEFAULT_USERNAME || 'n11916095@qut.edu.au';

// DynamoDB doc client
const ddb = new DynamoDBClient({ region: AWS_REGION });
export const ddbDoc = DynamoDBDocumentClient.from(ddb, {
  marshallOptions: { removeUndefinedValues: true },
});

// helper owner
export function getUserOwner(user = {}) {
  return (user.username || user.email || user.sub || '').toLowerCase();
}
