import { Router } from 'express';
import { AWS_REGION, S3_BUCKET, DDB_TABLE, DDB_JOB_TABLE } from '../../config.js';
import { cacheMode } from '../cache.js';

const router = Router();
router.get('/', (_req, res) => {
  res.json({
    ok: true,
    region: AWS_REGION,
    s3: S3_BUCKET,
    ddb_table: DDB_TABLE,
    ddb_job_table: DDB_JOB_TABLE,
    cache: cacheMode
  });
});
export default router;
