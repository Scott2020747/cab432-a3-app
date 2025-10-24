import express from 'express';
import { v4 as uuid } from 'uuid';
import { extname } from 'path';
import { S3Client, PutObjectCommand, GetObjectCommand } from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';
import { ddbDoc } from '../aws.js';
import { S3_BUCKET, DDB_TABLE } from '../settings.js';

const router = express.Router();
const s3 = new S3Client({ region: process.env.AWS_REGION || 'ap-southeast-2' });

router.post('/presign-upload', async (req,res)=>{
  const { originalName = 'upload.bin', contentType = 'application/octet-stream' } = req.body || {};
  const id = uuid();
  const key = `uploads/${id}${extname(originalName)}`;
  const cmd = new PutObjectCommand({ Bucket: S3_BUCKET, Key: key, ContentType: contentType });
  const url = await getSignedUrl(s3, cmd, { expiresIn: 900 });
  res.json({ id, key, uploadUrl: url });
});

router.post('/confirm', async (req,res)=>{
  const { id, key, originalName } = req.body || {};
  if (!id || !key) return res.status(400).json({ error: 'id and key required' });
  const item = {
    id,
    owner: req.user?.sub || 'anonymous',
    originalName: originalName || key.split('/').pop(),
    storedName: key.split('/').pop(),
    s3Key: key,
    createdAt: Date.now(),
    status: 'READY'
  };
  await ddbDoc.put({ TableName: DDB_TABLE, Item: item });
  res.json({ file: item });
});

router.get('/presign-download', async (req,res)=>{
  const key = req.query.key?.toString();
  if (!key) return res.status(400).json({ error: 'key required' });
  const cmd = new GetObjectCommand({ Bucket: S3_BUCKET, Key: key });
  const url = await getSignedUrl(s3, cmd, { expiresIn: 300 });
  res.json({ key, downloadUrl: url });
});

export default router;
