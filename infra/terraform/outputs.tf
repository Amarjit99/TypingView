output "alb_dns_name" {
  value       = aws_lb.main.dns_name
  description = "ALB DNS name"
}

output "website_url" {
  value       = "https://${var.domain_name}"
  description = "TypeQuest website URL"
}

output "api_url" {
  value       = "https://api.${var.domain_name}"
  description = "TypeQuest API URL"
}

output "database_host" {
  value       = aws_db_instance.main.address
  description = "RDS hostname"
  sensitive   = true
}

output "redis_host" {
  value       = aws_elasticache_replication_group.main.primary_endpoint_address
  description = "Redis hostname"
  sensitive   = true
}

output "ecr_api_repository" {
  value       = aws_ecr_repository.api.repository_url
  description = "API ECR repository URL"
}

output "ecr_web_repository" {
  value       = aws_ecr_repository.web.repository_url
  description = "Web ECR repository URL"
}

output "ecs_cluster_name" {
  value       = aws_ecs_cluster.main.name
  description = "ECS cluster name"
}
