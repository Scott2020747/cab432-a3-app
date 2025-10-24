import { Router } from 'express';
import {
  CognitoIdentityProviderClient,
  SignUpCommand,
  ConfirmSignUpCommand,
  InitiateAuthCommand,
  AssociateSoftwareTokenCommand,
  VerifySoftwareTokenCommand,
  RespondToAuthChallengeCommand
} from '@aws-sdk/client-cognito-identity-provider';
import { COGNITO_USER_POOL_ID, COGNITO_CLIENT_ID, COGNITO_REQUIRE_MFA } from '../../config.js';
import { makeCognitoMiddleware } from '../cognitoAuth.js';

const router = Router();
const region = process.env.AWS_REGION || 'ap-southeast-2';
const idp = new CognitoIdentityProviderClient({ region });

function ensureConfigured(res) {
  if (!COGNITO_CLIENT_ID) {
    res.status(500).json({ error: 'COGNITO_CLIENT_ID not set' });
    return false;
  }
  return true;
}

router.post('/signup', async (req, res) => {
  if (!ensureConfigured(res)) return;
  const { username, password, email } = req.body || {};
  if (!username || !password || !email) return res.status(400).json({ error: 'username, password, email required' });
  try {
    const cmd = new SignUpCommand({
      ClientId: COGNITO_CLIENT_ID,
      Username: username,
      Password: password,
      UserAttributes: [{ Name: 'email', Value: email }]
    });
    const out = await idp.send(cmd);
    res.json({ userConfirmed: out.UserConfirmed, userSub: out.UserSub });
  } catch (e) {
    res.status(400).json({ error: e?.name || 'SignupFailed', detail: e?.message || String(e) });
  }
});

router.post('/confirm', async (req, res) => {
  if (!ensureConfigured(res)) return;
  const { username, code } = req.body || {};
  if (!username || !code) return res.status(400).json({ error: 'username, code required' });
  try {
    await idp.send(new ConfirmSignUpCommand({ ClientId: COGNITO_CLIENT_ID, Username: username, ConfirmationCode: code }));
    res.json({ ok: true });
  } catch (e) {
    res.status(400).json({ error: e?.name || 'ConfirmFailed', detail: e?.message || String(e) });
  }
});

router.post('/login', async (req, res) => {
  if (!ensureConfigured(res)) return;
  const { username, password } = req.body || {};
  if (!username || !password) return res.status(400).json({ error: 'username, password required' });
  try {
    const out = await idp.send(new InitiateAuthCommand({
      AuthFlow: 'USER_PASSWORD_AUTH',
      ClientId: COGNITO_CLIENT_ID,
      AuthParameters: { USERNAME: username, PASSWORD: password }
    }));

    if (out.ChallengeName === 'SOFTWARE_TOKEN_MFA') {
      return res.json({ challengeName: out.ChallengeName, session: out.Session });
    }
    if (out.ChallengeName === 'MFA_SETUP' && COGNITO_REQUIRE_MFA) {
      // associate a TOTP device to get secret code (the client should generate QR code)
      const assoc = await idp.send(new AssociateSoftwareTokenCommand({ Session: out.Session }));
      return res.json({ challengeName: 'MFA_SETUP', session: assoc.Session || out.Session, secretCode: assoc.SecretCode });
    }
    res.json({
      idToken: out.AuthenticationResult?.IdToken,
      accessToken: out.AuthenticationResult?.AccessToken,
      refreshToken: out.AuthenticationResult?.RefreshToken,
      expiresIn: out.AuthenticationResult?.ExpiresIn
    });
  } catch (e) {
    res.status(400).json({ error: e?.name || 'AuthFailed', detail: e?.message || String(e) });
  }
});

router.post('/mfa/verify', async (req, res) => {
  if (!ensureConfigured(res)) return;
  const { username, session, code } = req.body || {};
  if (!session || !code) return res.status(400).json({ error: 'session, code required' });
  try {
    // If coming from MFA_SETUP
    try {
      await idp.send(new VerifySoftwareTokenCommand({ Session: session, UserCode: code, FriendlyDeviceName: 'totp' }));
    } catch {}

    // Respond to MFA challenge
    const out = await idp.send(new RespondToAuthChallengeCommand({
      ClientId: COGNITO_CLIENT_ID,
      ChallengeName: 'SOFTWARE_TOKEN_MFA',
      Session: session,
      ChallengeResponses: { USERNAME: username, SOFTWARE_TOKEN_MFA_CODE: code }
    }));
    res.json({
      idToken: out.AuthenticationResult?.IdToken,
      accessToken: out.AuthenticationResult?.AccessToken,
      refreshToken: out.AuthenticationResult?.RefreshToken
    });
  } catch (e) {
    res.status(400).json({ error: e?.name || 'MFAFailed', detail: e?.message || String(e) });
  }
});

// Handy: verify token endpoint
router.get('/me', makeCognitoMiddleware(COGNITO_USER_POOL_ID), (req, res) => {
  res.json({ user: req.user });
});

export default router;
