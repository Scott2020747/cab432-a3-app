import express from 'express';
import fetch from 'node-fetch';
import { YT_API_KEY } from '../settings.js';

const router = express.Router();

router.get('/related', async (req,res)=>{
  const q = (req.query.query || 'video transcoding').toString();
  const url = `https://www.googleapis.com/youtube/v3/search?part=snippet&type=video&maxResults=8&q=${encodeURIComponent(q)}&key=${YT_API_KEY}`;
  const r = await fetch(url);
  const data = await r.json();
  res.json(data);
});

export default router;
