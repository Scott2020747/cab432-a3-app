import { Pool } from 'pg';
import { PG } from './settings.js';
let pool;
export function getPool(){
  if (!pool) pool = new Pool(PG);
  return pool;
}
