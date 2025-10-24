terraform {
  required_providers {
    aws = {
      source  = "hashicorp/aws"
      version = "~> 5.62"
    }
  }
  required_version = ">= 1.6.0"
}

provider "aws" {
  region = var.region
}

# ------------------------
# S3 (object storage)
# ------------------------
resource "aws_s3_bucket" "media" {
  bucket        = var.s3_bucket_name
  force_destroy = true

  tags = {
    "qut-username" = var.qut_username
    "purpose"      = var.purpose
  }
}

resource "aws_s3_bucket_public_access_block" "media" {
  bucket                  = aws_s3_bucket.media.id
  block_public_acls       = true
  block_public_policy     = true
  ignore_public_acls      = true
  restrict_public_buckets = true
}

# ------------------------
# DynamoDB (metadata + jobs)
# NOTE: uses hash_key "id" to match what you already created
# ------------------------
resource "aws_dynamodb_table" "files" {
  name         = var.ddb_table_name
  billing_mode = "PAY_PER_REQUEST"
  hash_key     = "id"

  attribute {
    name = "id"
    type = "S"
  }

  tags = {
    "qut-username" = var.qut_username
    "purpose"      = var.purpose
  }
}

resource "aws_dynamodb_table" "jobs" {
  name         = var.ddb_job_table_name
  billing_mode = "PAY_PER_REQUEST"
  hash_key     = "id"

  attribute {
    name = "id"
    type = "S"
  }

  tags = {
    "qut-username" = var.qut_username
    "purpose"      = var.purpose
  }
}

# ------------------------
# Cognito (optional — often blocked in CAB432)
# ------------------------
resource "aws_cognito_user_pool" "pool" {
  count                    = var.create_cognito ? 1 : 0
  name                     = "cab432-a2-pool"
  auto_verified_attributes = ["email"]

  tags = {
    "qut-username" = var.qut_username
    "purpose"      = var.purpose
  }
}

resource "aws_cognito_user_pool_client" "client" {
  count               = var.create_cognito ? 1 : 0
  name                = "cab432-a2-client"
  user_pool_id        = aws_cognito_user_pool.pool[0].id
  explicit_auth_flows = ["ALLOW_USER_PASSWORD_AUTH", "ALLOW_REFRESH_TOKEN_AUTH"]
  generate_secret     = false
}

resource "aws_cognito_user_group" "admin" {
  count        = var.create_cognito ? 1 : 0
  name         = "Admin"
  user_pool_id = aws_cognito_user_pool.pool[0].id
  description  = "Administrators"
  precedence   = 1
}

# ------------------------
# Route53 (optional per A2 notice)
# ------------------------
resource "aws_route53_record" "api" {
  count   = var.create_route53_record ? 1 : 0
  zone_id = var.zone_id
  name    = var.subdomain
  type    = "CNAME"
  ttl     = 60
  records = [var.ec2_public_dns]
}

# ------------------------
# Outputs
# ------------------------
output "s3_bucket" {
  value = aws_s3_bucket.media.bucket
}

output "ddb_table" {
  value = aws_dynamodb_table.files.name
}

output "ddb_job_table" {
  value = aws_dynamodb_table.jobs.name
}

output "user_pool_id" {
  value = var.create_cognito ? aws_cognito_user_pool.pool[0].id : var.existing_user_pool_id
}

output "user_pool_client_id" {
  value = var.create_cognito ? aws_cognito_user_pool_client.client[0].id : var.existing_user_pool_client_id
}
