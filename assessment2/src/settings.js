import dotenv from 'dotenv';
dotenv.config();

export const API_PREFIX = process.env.API_PREFIX || '/v1';
export const PORT = Number(process.env.PORT || 8080);
export const TMP_DIR = '/tmp'; // stateless tmp workspace
export const AWS_REGION = process.env.AWS_REGION || 'ap-southeast-2';
export const S3_BUCKET = process.env.S3_BUCKET;
export const DDB_TABLE = process.env.DDB_TABLE || 'videos_metadata';
export const DDB_JOB_TABLE = process.env.DDB_JOB_TABLE || 'video_jobs';
export const COGNITO_USER_POOL_ID = process.env.COGNITO_USER_POOL_ID || '';
export const COGNITO_CLIENT_ID = process.env.COGNITO_CLIENT_ID || '';
export const PG = {
  host: process.env.PG_HOST,
  port: Number(process.env.PG_PORT || 5432),
  database: process.env.PG_DATABASE,
  user: process.env.PG_USER,
  password: process.env.PG_PASSWORD
};
export const YT_API_KEY = process.env.YT_API_KEY || '';
