variable "region" {
  type    = string
  default = "ap-southeast-2"
}

variable "s3_bucket_name" {
  type = string
}

variable "ddb_table_name" {
  type    = string
  default = "videos_metadata"
}

variable "ddb_job_table_name" {
  type    = string
  default = "video_jobs"
}

# Tagging
variable "qut_username" {
  type = string
}

variable "purpose" {
  type    = string
  default = "assessment 2"
}

# Optional features (match A2 notice)
variable "create_route53_record" {
  type    = bool
  default = false
}

variable "zone_id" {
  type    = string
  default = ""
}

variable "subdomain" {
  type    = string
  default = "api.example.com"
}

variable "ec2_public_dns" {
  type    = string
  default = ""
}

# Optional Cognito creation (often blocked by perms)
variable "create_cognito" {
  type    = bool
  default = false
}

variable "existing_user_pool_id" {
  type    = string
  default = ""
}

variable "existing_user_pool_client_id" {
  type    = string
  default = ""
}
