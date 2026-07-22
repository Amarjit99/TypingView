resource "aws_elasticache_subnet_group" "main" {
  name        = "typequest-${var.environment}-redis-subnet-group"
  subnet_ids  = aws_subnet.private[*].id
}

resource "aws_elasticache_replication_group" "main" {
  replication_group_id          = "typequest-${var.environment}"
  description                   = "TypeQuest Redis cluster"
  node_type                     = var.redis_node_type
  num_cache_clusters            = 2
  multi_az_enabled              = true
  automatic_failover_enabled    = true
  port                          = 6379
  parameter_group_name          = "default.redis7"
  subnet_group_name             = aws_elasticache_subnet_group.main.name
  security_group_ids            = [aws_security_group.redis.id]
  at_rest_encryption_enabled   = true
  transit_encryption_enabled   = true

  tags = {
    Name        = "typequest-${var.environment}-redis"
    Environment = var.environment
  }
}
