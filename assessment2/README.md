# CAB432 Assignment 2 — Video API (A2 rewrite)

This project upgrades your A1 REST API to meet **A2 core** and **+16 extra marks** using AWS services:
- **Core:** Two persistence services (S3 + DynamoDB), **Cognito** (sign-up/confirm/login), **Statelessness**, **DNS** (manual Route53 allowed)
- **Extras (16):** S3 **presigned URLs** (2), **In-memory cache** via memcached (3), **Parameter Store** (2), **Secrets Manager** (2),
  **Cognito MFA** (2), **Cognito Groups** (2), **IaC** via Terraform for S3+DDB (3)

> Uses **EC2 instance role** for AWS auth (no SSO needed).

---

## 1) Prepare environment

On EC2 (Ubuntu), install Docker and Node if needed. Clone/unzip this repo and copy `.env.example` to `.env`, then edit:

```bash
cp .env.example .env
nano .env
```

Set:
- `S3_BUCKET`, `DDB_TABLE`, `DDB_JOB_TABLE` (from Terraform outputs or Console)
- `COGNITO_USER_POOL_ID`, `COGNITO_CLIENT_ID` (from Cognito Console)
- Optionally set `MEMCACHED_ENDPOINT` to your ElastiCache or the local docker-compose service (`memcached:11211`).

**Important (CAB432 policy):** all AWS resources must be tagged with `qut-username=n11916095@qut.edu.au` and `purpose=assessment 2` (Terraform does this for S3+DDB).

---

## 2) Terraform (IaC for S3 + DynamoDB)

```
cd infra/terraform
# edit terraform.tfvars.example -> terraform.tfvars (pick unique bucket name)
cp terraform.tfvars.example terraform.tfvars
# Init/plan/apply (we recommend running terraform locally or in the hashicorp docker image)
docker run --rm -it --network host -v "$PWD":/workspace -w /workspace   -e AWS_REGION=ap-southeast-2 hashicorp/terraform:1.9.6 init

docker run --rm -it --network host -v "$PWD":/workspace -w /workspace   -e AWS_REGION=ap-southeast-2 hashicorp/terraform:1.9.6 apply
```

Outputs include bucket & table names. Copy them into `.env`.

> **Route53/Cognito** are **manual** per unit notice; the Terraform file treats them as optional and disabled.

---

## 3) Create Cognito manually (per practical)

Console → Cognito:
1. Create **User Pool** (Traditional web app), sign-in **Username**, **Required attribute**: email, **auto-verify email**.
2. App client: enable `ALLOW_USER_PASSWORD_AUTH` + `ALLOW_REFRESH_TOKEN_AUTH` (no secret).
3. Email: use **SES** `@cab432.com` sender (as per practical).
4. (Extra) Enable **MFA** `TOTP`.
5. (Extra) Create **Admin** group.

Put **User pool ID** and **Client ID** into `.env`.

---

## 4) Build & run

### Option A: Docker (recommended)
```bash
docker build -t cab432-a2 .
docker run -d --name cab432-a2 -p 80:8080 --env-file .env --restart unless-stopped cab432-a2
curl -s http://localhost/v1/health | jq .
```

### Option B: docker-compose (includes memcached)
```bash
docker compose up -d --build
curl -s http://localhost/v1/health | jq .
```

---

## 5) Test the flows

### 5.1 Sign-up → confirm → login (Cognito)

Use the built-in endpoints:

- `POST /v1/auth/signup` — body: `{ "username":"alice", "password":"P@ssw0rd!", "email":"you@..." }`
- Check email for confirmation code
- `POST /v1/auth/confirm` — `{ "username":"alice", "code":"123456" }`
- `POST /v1/auth/login` — `{ "username":"alice", "password":"P@ssw0rd!" }` → returns **ID token** (JWT)

Copy the `idToken` and use as `Authorization: Bearer <token>` for protected routes below.

> MFA (optional): if enabled, login may return `challengeName="SOFTWARE_TOKEN_MFA"`. Then call `/v1/auth/mfa/verify` with `{ "username","session","code" }`.

### 5.2 S3 presigned upload → register metadata in DynamoDB

1) Presign PUT:
```
POST /v1/cloud/files/presign/upload
Auth: Bearer <idToken>
{ "filename":"test.mp4", "contentType":"video/mp4" }
→ { url, key }
```

2) Upload directly to S3:
```
curl -X PUT "<url>" --data-binary @test.mp4 -H "Content-Type: video/mp4"
```

3) Register metadata:
```
POST /v1/cloud/files/register
Auth: Bearer <idToken>
{ "key":"<returned key>", "originalName":"test.mp4", "size":12345, "mimeType":"video/mp4" }
```

4) List your files (cached):
```
GET /v1/cloud/files
Auth: Bearer <idToken>
```

### 5.3 Admin-only example (Groups extra)
Add your user to **Admin** group in Cognito Console. Then:
```
GET /v1/admin/ping
Auth: Bearer <idToken>
→ { "ok": true, "role": "Admin" }
```

---

## 6) What to show in the video (order = rubric)

1. **S3 presigned flow** (upload via presign; bucket is private).
2. **DynamoDB** tables show items with partition key **`qut-username`**.
3. **Statelessness:** restart container; data still there.
4. **Cognito auth:** sign up, confirm, login; use token to call protected routes.
5. **MFA:** show TOTP flow briefly (if enabled).
6. **Groups:** admin-only route works for users in **Admin** group.
7. **Param Store/Secrets:** show console entries and app logs showing “loaded from SSM/Secrets (or fallback)“.
8. **IaC:** show Terraform outputs for S3 + DDB.
9. **DNS:** manual CNAME to EC2 public DNS; browse `http://api.<id>.cab432.com/v1/health`.

---

## 7) Health & tags

- `/v1/health` prints region, bucket, tables, cache mode.
- Ensure all AWS resources are tagged: `qut-username=n11916095@qut.edu.au`, `purpose=assessment 2`.

---

## 8) Notes

- The app uses **EC2 instance role** credentials (no SSO needed).
- DynamoDB **partition key** is **`qut-username`** per CAB432 policy; sort key `id` keeps per-item uniqueness.
