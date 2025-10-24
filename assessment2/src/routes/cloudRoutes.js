import { Router } from 'express';
import { nanoid } from 'nanoid';
import { makeCognitoMiddleware } from '../cognitoAuth.js';
import { presignPut, presignGet } from '../s3Presign.js';
import { putFileMeta, putJob, listJobs } from '../cloudStore.js';
import { cache } from '../cache.js';
import {
  COGNITO_USER_POOL_ID,
  DDB_TABLE,
  DDB_JOB_TABLE, 
  ddbDoc,
  QUT_DEFAULT_USERNAME
} from '../../config.js';
import { ScanCommand } from '@aws-sdk/lib-dynamodb';

const router = Router();
const requireAuth = makeCognitoMiddleware(COGNITO_USER_POOL_ID);

// Presign an upload to S3
router.post('/files/presign/upload', requireAuth, async (req, res, next) => {
  try {
    const { filename, contentType } = req.body || {};
    if (!filename) return res.status(400).json({ error: 'filename required' });

    const key = `${(req.user?.username || '').toLowerCase()}/${Date.now()}-${filename}`;
    const out = await presignPut({ key, contentType, username: req.user.username });
    res.json(out);
  } catch (err) { next(err); }
});

// After client uploads to S3, register metadata in DynamoDB
router.post('/files/register', requireAuth, async (req, res, next) => {
  try {
    const { key, originalName, size = 0, mimeType = 'application/octet-stream' } = req.body || {};
    if (!key) return res.status(400).json({ error: 'key required' });

    const id = nanoid(10);
    const item = {
      id,
      owner: (req.user?.username || '').toLowerCase(),
      s3Key: key,
      originalName: originalName || key.split('/').pop(),
      mimeType,
      size,
      createdAt: new Date().toISOString()
    };

    // ✅ CAB432 policy: always write with your QUT username as partition owner
    await putFileMeta(QUT_DEFAULT_USERNAME, item);

    res.json({ file: item });
  } catch (err) { next(err); }
});

// List files for the signed-in user (SCAN + FilterExpression; table PK is "id")
router.get('/files', requireAuth, async (req, res, next) => {
  try {
    const owner = (req.user?.username || req.user?.email || req.user?.sub || '').toLowerCase();
    if (!owner) return res.status(401).json({ error: 'No owner on token' });

    const out = await ddbDoc.send(new ScanCommand({
      TableName: DDB_TABLE,
      FilterExpression: '#o = :owner',
      ExpressionAttributeNames: { '#o': 'owner' },
      ExpressionAttributeValues: { ':owner': owner },
      Limit: 100
    }));

    const items = out.Items || [];
    if (items.length === 0) return res.status(204).end();

    items.sort((a, b) => (new Date(b.createdAt) - new Date(a.createdAt)));
    res.json({ items });
  } catch (err) { next(err); }
});

// Presign GET to download
router.get('/files/presign', requireAuth, async (req, res, next) => {
  try {
    const key = req.query.key;
    if (!key) return res.status(400).json({ error: 'key query param required' });
    const out = await presignGet({ key });
    res.json(out);
  } catch (err) { next(err); }
});

// Create a job
router.post('/jobs', requireAuth, async (req, res, next) => {
  try {
    const { fileId, preset = '720p' } = req.body || {};
    if (!fileId) return res.status(400).json({ error: 'fileId required' });

    const id = nanoid(12);
    const job = {
      id,
      owner: (req.user?.username || '').toLowerCase(),
      fileId,
      preset,
      status: 'queued',
      createdAt: new Date().toISOString()
    };

    // ✅ CAB432 policy: always write with your QUT username as partition owner
    await putJob(QUT_DEFAULT_USERNAME, job);

    res.json({ job });
  } catch (err) { next(err); }
});

// List jobs (SCAN + filter because PK is "id" in your table)
router.get('/jobs', requireAuth, async (req, res, next) => {
  try {
    const owner = (req.user?.username || req.user?.email || req.user?.sub || '').toLowerCase();

    const out = await ddbDoc.send(new ScanCommand({
      TableName: DDB_JOB_TABLE,
      FilterExpression: '#o = :owner',
      ExpressionAttributeNames: { '#o': 'owner' },
      ExpressionAttributeValues: { ':owner': owner },
      Limit: 100
    }));

    const items = out.Items || [];
    if (items.length === 0) return res.status(204).end();

    items.sort((a, b) => (new Date(b.createdAt) - new Date(a.createdAt)));
    res.json({ items });
  } catch (err) { next(err); }
});


export default router;
