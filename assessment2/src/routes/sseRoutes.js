import express from 'express';
import { ddbDoc } from '../aws.js';
import { DDB_JOB_TABLE } from '../settings.js';

const router = express.Router();

router.get('/progress', async (req,res)=>{
  const id = (req.query.id || '').toString();
  if (!id) return res.status(400).end();
  res.writeHead(200, {
    'Content-Type': 'text/event-stream',
    'Cache-Control': 'no-cache',
    'Connection': 'keep-alive',
  });

  function send(ev){ res.write(`data: ${JSON.stringify(ev)}\n\n`); }

  let closed = false;
  req.on('close', ()=> { closed = true; });

  try {
    const out = await ddbDoc.get({ TableName: DDB_JOB_TABLE, Key: { id } });
    if (out.Item) send({ id, status: out.Item.status, outputKey: out.Item.outputKey || null });
  } catch {}

  const timer = setInterval(async ()=>{
    if (closed) { clearInterval(timer); return; }
    try {
      const out = await ddbDoc.get({ TableName: DDB_JOB_TABLE, Key: { id } });
      const it = out.Item;
      if (it) {
        send({ id, status: it.status, outputKey: it.outputKey || null });
        if (it.status === 'completed' || it.status === 'failed') {
          clearInterval(timer);
          res.end();
        }
      }
    } catch {}
  }, 1000);
});

export default router;
