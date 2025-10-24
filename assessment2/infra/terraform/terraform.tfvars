region          = "ap-southeast-2"
qut_username    = "n11916095@qut.edu.au"

# must be globally unique
s3_bucket_name  = "cab432-a2-media-n11916095-20250922"

ddb_table_name      = "videos_metadata"
ddb_job_table_name  = "video_jobs"

# Optional: only if you have access to the zone
create_route53_record = false
zone_id         = ""
subdomain       = "api.n11916095.cab432.com"
ec2_public_dns  = "ec2-xx-xx-xx-xx.ap-southeast-2.compute.amazonaws.com"
