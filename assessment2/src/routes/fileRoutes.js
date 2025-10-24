import express from 'express';
import { nanoid } from 'nanoid';
import { extname } from 'path';
import { PutObjectCommand, HeadObjectCommand } from '@aws-sdk/client-s3';
import { s3, ddbDoc } from '../aws.js';
import { S3_BUCKET, DDB_TABLE } from '../settings.js';

const router = express.Router();

router.post('/upload', async (req,res)=>{
  const file = req.files?.file;
  if (!file) return res.status(400).json({ error: 'No file uploaded' });
  const id = nanoid(10);
  const key = `uploads/${id}${extname(file.name) || ''}`;
  try {
    await s3.send(new PutObjectCommand({
      Bucket: S3_BUCKET, Key: key, Body: file.data, ContentType: file.mimetype
    }));
    const item = {
      id, owner: req.user.sub, originalName: file.name, storedName: key.split('/').pop(),
      mimeType: file.mimetype, size: file.size, s3Key: key, createdAt: Date.now(), status: 'READY'
    };
    await ddbDoc.put({ TableName: DDB_TABLE, Item: item });
    res.json({ file: item });
  } catch(e){
    res.status(500).json({ error: String(e.message || e) });
  }
});

router.post('/register', async (req,res)=>{
  const { storedName, originalName } = req.body || {};
  if (!storedName) return res.status(400).json({ error: 'storedName required' });
  const id = nanoid(10);
  const key = `uploads/${storedName}`;
  try {
    await s3.send(new HeadObjectCommand({ Bucket: S3_BUCKET, Key: key }));
    const item = {
      id, owner: req.user.sub, originalName: originalName || storedName,
      storedName, s3Key: key, createdAt: Date.now(), status: 'READY'
    };
    await ddbDoc.put({ TableName: DDB_TABLE, Item: item });
    res.json({ file: item });
  } catch(e){
    res.status(400).json({ error: 'S3 object not found or invalid', message: String(e.message || e) });
  }
});

router.get('/', async (_req,res)=>{
  try {
    const out = await ddbDoc.scan({ TableName: DDB_TABLE, Limit: 50 });
    const items = (out.Items || []).sort((a,b)=> (b.createdAt||0)-(a.createdAt||0));
    res.json({ items });
  } catch(e){
    res.status(500).json({ error: String(e.message || e) });
  }
});

export default router;
