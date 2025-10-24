import { ddbDoc } from './aws.js';
import { PutCommand, QueryCommand, GetCommand, UpdateCommand } from '@aws-sdk/lib-dynamodb';
import { DDB_TABLE, DDB_JOB_TABLE } from '../config.js';

export async function putFileMeta(partitionUser, item) {
  await ddbDoc.send(new PutCommand({
    TableName: DDB_TABLE,
    Item: {
      'qut-username': partitionUser,
      ...item
    }
  }));
}

export async function listFiles(partitionUser, { limit = 50, nextKey } = {}) {
  const out = await ddbDoc.send(new QueryCommand({
    TableName: DDB_TABLE,
    KeyConditionExpression: '#u = :u',
    ExpressionAttributeNames: { '#u': 'qut-username' },
    ExpressionAttributeValues: { ':u': partitionUser },
    Limit: limit,
    ExclusiveStartKey: nextKey
  }));
  return out;
}

export async function putJob(partitionUser, item) {
  await ddbDoc.send(new PutCommand({
    TableName: DDB_JOB_TABLE,
    Item: {
      'qut-username': partitionUser,
      ...item
    }
  }));
}

export async function listJobs(partitionUser, { limit = 50, nextKey } = {}) {
  const out = await ddbDoc.send(new QueryCommand({
    TableName: DDB_JOB_TABLE,
    KeyConditionExpression: '#u = :u',
    ExpressionAttributeNames: { '#u': 'qut-username' },
    ExpressionAttributeValues: { ':u': partitionUser },
    Limit: limit,
    ExclusiveStartKey: nextKey
  }));
  return out;
}
