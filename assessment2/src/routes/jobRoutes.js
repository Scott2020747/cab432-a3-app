import express from 'express';
import { GetObjectCommand, PutObjectCommand } from '@aws-sdk/client-s3';
import { s3, ddbDoc } from '../aws.js';
import { S3_BUCKET, DDB_TABLE, DDB_JOB_TABLE, TMP_DIR } from '../settings.js';
import { spawn } from 'child_process';
import fs from 'fs';
import path from 'path';
import { nanoid } from 'nanoid';
import { getPool } from '../pg.js';

const router = express.Router();

const PRESETS = {
  '1080p': ['-y','-i','INPUT','-vf','scale=-2:1080','-c:v','libx264','-preset','fast','-crf','22','-c:a','aac','OUTPUT'],
  '720p':  ['-y','-i','INPUT','-vf','scale=-2:720','-c:v','libx264','-preset','fast','-crf','23','-c:a','aac','OUTPUT'],
  'low':   ['-y','-i','INPUT','-vf','scale=640:360','-c:v','libx264','-preset','fast','-crf','28','-c:a','aac','OUTPUT']
};

async function s3DownloadToTmp(key){
  const filePath = path.join(TMP_DIR, `in-${nanoid(6)}-${path.basename(key)}`);
  const out = await s3.send(new GetObjectCommand({ Bucket: S3_BUCKET, Key: key }));
  await new Promise((resolve,reject)=>{
    const w = fs.createWriteStream(filePath);
    out.Body.pipe(w);
    out.Body.on('error', reject);
    w.on('finish', resolve); w.on('error', reject);
  });
  return filePath;
}

function runFfmpeg(presetArgs, inputPath){
  const outPath = path.join(TMP_DIR, `out-${nanoid(6)}.mp4`);
  const args = presetArgs.map(a => a==='INPUT'?inputPath : (a==='OUTPUT'?outPath:a));
  return new Promise((resolve,reject)=>{
    const p = spawn('ffmpeg', args);
    let stderr='';
    p.stderr.on('data', d=> stderr += d.toString());
    p.on('exit', code=> code===0 ? resolve(outPath) : reject(new Error(`ffmpeg code ${code}: ${stderr}`)));
  });
}

async function uploadOutputS3(localPath, key){
  const body = fs.readFileSync(localPath);
  await s3.send(new PutObjectCommand({ Bucket: S3_BUCKET, Key: key, Body: body, ContentType: 'video/mp4' }));
}

router.post('/transcode', async (req,res)=>{
  const { fileId, preset='720p' } = req.body || {};
  if (!fileId) return res.status(400).json({ error: 'fileId required' });
  const args = PRESETS[preset] || PRESETS['720p'];

  const file = await ddbDoc.get({ TableName: DDB_TABLE, Key: { id: fileId }});
  if (!file.Item) return res.status(404).json({ error: 'File not found' });

  const jobId = `${Date.now()}_${nanoid(6)}`;
  const jobItem = { id: jobId, owner: req.user.sub, fileId, preset, status: 'running', createdAt: Date.now(), finishedAt: null, outputKey: null, error: null };
  await ddbDoc.put({ TableName: DDB_JOB_TABLE, Item: jobItem });
  res.json({ job: jobItem });

  (async ()=>{
    const pool = getPool();
    try {
      const inPath = await s3DownloadToTmp(file.Item.s3Key);
      const outPath = await runFfmpeg(args, inPath);
      const outKey = `outputs/${fileId}-${preset}.mp4`;
      await uploadOutputS3(outPath, outKey);

      jobItem.status = 'completed';
      jobItem.outputKey = outKey;
      jobItem.finishedAt = Date.now();
      await ddbDoc.put({ TableName: DDB_JOB_TABLE, Item: jobItem });

      await pool.query('CREATE TABLE IF NOT EXISTS audit_jobs(id text, owner text, file_id text, preset text, status text, ts timestamptz default now())');
      await pool.query('INSERT INTO audit_jobs(id, owner, file_id, preset, status) VALUES ($1,$2,$3,$4,$5)', [jobId, req.user.sub, fileId, preset, 'completed']);
    } catch(e){
      jobItem.status = 'failed';
      jobItem.error = String(e.message || e);
      jobItem.finishedAt = Date.now();
      await ddbDoc.put({ TableName: DDB_JOB_TABLE, Item: jobItem });
      await pool.query('CREATE TABLE IF NOT EXISTS audit_jobs(id text, owner text, file_id text, preset text, status text, ts timestamptz default now(), error text)');
      await pool.query('INSERT INTO audit_jobs(id, owner, file_id, preset, status, error) VALUES ($1,$2,$3,$4,$5,$6)',
        [jobId, req.user.sub, fileId, preset, 'failed', jobItem.error]);
    }
  })();
});

router.get('/', async (_req,res)=>{
  const out = await ddbDoc.scan({ TableName: DDB_JOB_TABLE, Limit: 50 });
  const items = (out.Items || []).sort((a,b)=> (b.createdAt||0)-(a.createdAt||0));
  res.json({ items });
});

export default router;
