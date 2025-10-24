import jwkToPem from 'jwk-to-pem';
import jwt from 'jsonwebtoken';
import fetch from 'node-fetch';
import { AWS_REGION } from '../config.js';

let pemCache = {};

async function getPems(userPoolId) {
  if (pemCache[userPoolId]) return pemCache[userPoolId];
  const url = `https://cognito-idp.${AWS_REGION}.amazonaws.com/${userPoolId}/.well-known/jwks.json`;
  const { keys } = await (await fetch(url)).json();
  const pems = {};
  for (const k of keys) pems[k.kid] = jwkToPem(k);
  pemCache[userPoolId] = pems;
  return pems;
}

export function makeCognitoMiddleware(userPoolId) {
  return async (req, res, next) => {
    try {
      const auth = req.headers.authorization || '';
      const token = auth.startsWith('Bearer ') ? auth.slice(7) : null;
      if (!token) return res.status(401).json({ error: 'Missing token' });

      const decoded = jwt.decode(token, { complete: true });
      const pems = await getPems(userPoolId);
      const pem = pems[decoded.header.kid];
      if (!pem) return res.status(401).json({ error: 'Unknown key id' });

      const payload = jwt.verify(token, pem, {
        algorithms: ['RS256'],
        issuer: `https://cognito-idp.${AWS_REGION}.amazonaws.com/${userPoolId}`
      });

      req.user = {
        username: payload['cognito:username'] || payload['username'],
        email: payload.email,
        sub: payload.sub,
        groups: payload['cognito:groups'] || []
      };
      next();
    } catch (e) {
      res.status(401).json({ error: 'Invalid token', detail: e?.message || String(e) });
    }
  };
}
