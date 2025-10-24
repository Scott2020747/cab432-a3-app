import { Router } from 'express';
import { makeCognitoMiddleware } from '../cognitoAuth.js';
import { COGNITO_USER_POOL_ID, COGNITO_ADMIN_GROUP } from '../../config.js';

const router = Router();
const requireAuth = makeCognitoMiddleware(COGNITO_USER_POOL_ID);

router.get('/ping', requireAuth, (req, res) => {
  const isAdmin = (req.user.groups || []).includes(COGNITO_ADMIN_GROUP);
  if (!isAdmin) return res.status(403).json({ error: 'Admin group required' });
  res.json({ ok: true, role: 'Admin', user: req.user.username });
});

export default router;
