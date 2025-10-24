import { s3 } from './aws.js';
import { PutObjectCommand, GetObjectCommand } from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';
import { S3_BUCKET } from '../config.js';

export async function presignPut({ key, contentType, username, expires = 900 }) {
  const cmd = new PutObjectCommand({
    Bucket: S3_BUCKET,
    Key: key,
    ContentType: contentType || 'application/octet-stream',
    Metadata: { owner: username || 'unknown' }
  });
  const url = await getSignedUrl(s3, cmd, { expiresIn: expires });
  return { url, bucket: S3_BUCKET, key, method: 'PUT' };
}

export async function presignGet({ key, expires = 900 }) {
  const cmd = new GetObjectCommand({ Bucket: S3_BUCKET, Key: key });
  const url = await getSignedUrl(s3, cmd, { expiresIn: expires });
  return { url, bucket: S3_BUCKET, key, method: 'GET' };
}
