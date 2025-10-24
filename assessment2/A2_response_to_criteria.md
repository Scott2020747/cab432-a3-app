# Assignment 2 - Cloud Services Exercises - Response to Criteria

## Instructions

* Keep this file named A2_response_to_criteria.md, do not change the name
* Upload this file along with your code in the root directory of your project
* Upload this file in the current Markdown format (.md extension)
* Do not delete or rearrange sections.  If you did not attempt a criterion, leave it blank
* Text inside [ ] like [eg. S3 ] are examples and should be removed

## Overview

* **Name:** Scott Bilau
* **Student number:** n11916095
* **Partner name (if applicable):**
* **Application name:** Video Transcoder App
* **Two line description:** Uploads media to S3 via presigned URLs and stores metadata/jobs in DynamoDB. Cognito handles signup/confirmation/login with Admin group gating; config is loaded from SSM Parameter Store and Secrets Manager; app runs on EC2 behind a Route53 subdomain.
* **EC2 instance name or ID:** i-0cc32a66c48f49f09

---

### Core - First data persistence service

* **AWS service name:** S3
* **What data is being stored?:** Uploaded media files and outputs (object blobs)
* **Why is this service suited to this data?:** Scalable object storage for large binary files; supports direct client upload/download via presigned URLs
* **Why is are the other services used not suitable for this data?:** DynamoDB/RDS are not appropriate for large binary object storage/streaming
* **Bucket/instance/table name:** cab432-a2-media-n11916095-20250922
* **Video timestamp:**
* **Relevant files:**

  * /src/routes/presignRoutes.js
  * /src/routes/cloudRoutes.js
  * /s3Presign.js
  * /cloudStore.js
  * /aws.js
  * /public/index.html

### Core - Second data persistence service

* **AWS service name:** DynamoDB
* **What data is being stored?:** File metadata (S3 key, filename, size, mime, owner) and job records/progress
* **Why is this service suited to this data?:** Flexible schema, high-throughput key access, low-latency reads/writes per user/job
* **Why is are the other services used not suitable for this data?:** S3 lacks query capabilities; RDS not needed for simple key-based access at scale
* **Bucket/instance/table name:** videos_metadata, video_jobs
* **Video timestamp:**
* **Relevant files:**

  * /cloudStore.js
  * /src/routes/cloudRoutes.js
  * /src/routes/jobRoutes.js
  * /settings.js
  * /aws.js

### Third data service

* **AWS service name:**
* **What data is being stored?:**
* **Why is this service suited to this data?:**
* **Why is are the other services used not suitable for this data?:**
* **Bucket/instance/table name:**
* **Video timestamp:**
* ## **Relevant files:**

### S3 Pre-signed URLs

* **S3 Bucket names:** cab432-a2-media-n11916095-20250922
* **Video timestamp:**
* **Relevant files:**

  * /s3Presign.js
  * /src/routes/presignRoutes.js
  * /src/routes/cloudRoutes.js
  * /public/index.html

### In-memory cache

* **ElastiCache instance name:**
* **What data is being cached?:**
* **Why is this data likely to be accessed frequently?:**
* **Video timestamp:**
* ## **Relevant files:**

### Core - Statelessness

* **What data is stored within your application that is not stored in cloud data services?:** Ephemeral /tmp files during processing; in-process cache
* **Why is this data not considered persistent state?:** It is regenerated from S3/DynamoDB as needed; safe to lose on restart
* **How does your application ensure data consistency if the app suddenly stops?:** Durable data is written to S3/DynamoDB; operations are keyed/idempotent by S3 key; clients reconnect; a fresh instance reads the same cloud state
* **Relevant files:**

  * /server.js
  * /cloudStore.js
  * /src/routes/jobRoutes.js
  * /src/routes/sseRoutes.js
  * /settings.js

### Graceful handling of persistent connections

* **Type of persistent connection and use:** Server-Sent Events for progress/notifications
* **Method for handling lost connections:** Client reconnects; server streams progress from DynamoDB so any stateless instance can resume
* **Relevant files:**

  * /src/routes/sseRoutes.js
  * /cloudStore.js

### Core - Authentication with Cognito

* **User pool name:** ap-southeast-2_oa3fmMLFN
* **How are authentication tokens handled by the client?:** Front end stores idToken in memory and sends `Authorization: Bearer <token>` with requests
* **Video timestamp:**
* **Relevant files:**

  * /src/routes/authRoutes.js
  * /cognitoAuth.js
  * /authz.js
  * /public/index.html

### Cognito multi-factor authentication

* **What factors are used for authentication:**
* **Video timestamp:**
* ## **Relevant files:**

### Cognito federated identities

* **Identity providers used:**
* **Video timestamp:**
* ## **Relevant files:**

### Cognito groups

* **How are groups used to set permissions?:** `Admin` group gates /v1/admin/* endpoints; non-admins receive 403
* **Video timestamp:**
* **Relevant files:**

  * /authz.js
  * /src/routes/adminRoutes.js
  * /src/routes/authRoutes.js

### Core - DNS with Route53

* **Subdomain**: n11916095.cab432.com
* **Video timestamp:**

### Parameter store

* **Parameter names:** /cab432/a2-cfn/S3_BUCKET, /cab432/a2-cfn/DDB_TABLE, /cab432/a2-cfn/DDB_JOB_TABLE
* **Video timestamp:**
* **Relevant files:**

  * /settings.js
  * /aws.js
  * /.env
  * /config.js

### Secrets manager

* **Secrets names:** n11916095-cab432/a2/app-secrets-cfn
* **Video timestamp:**
* **Relevant files:**

  * /settings.js
  * /aws.js
  * /.env
  * /pg.js

### Infrastructure as code

* **Technology used:** AWS CloudFormation
* **Services deployed:** SSM Parameters (/cab432/a2-cfn/*), Secrets Manager secret (n11916095-cab432/a2/app-secrets-cfn)
* **Video timestamp:**
* **Relevant files:**

  * a2-iac.yml

### Other (with prior approval only)

* **Description:**
* **Video timestamp:**
* ## **Relevant files:**

### Other (with prior permission only)

* **Description:**
* **Video timestamp:**
* **Relevant files:**
