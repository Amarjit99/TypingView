resource "aws_db_subnet_group" "main" {
  name        = "typequest-${var.environment}-db-subnet-group"
  subnet_ids  = aws_subnet.private[*].id
  description = "Database subnet group for TypeQuest"
}

resource "aws_db_parameter_group" "main" {
  name        = "typequest-${var.environment}-pg"
  family      = "postgres16"
  description = "PostgreSQL parameter group for TypeQuest"

  parameter {
    name  = "max_connections"
    value = "200"
  }

  parameter {
    name  = "shared_buffers"
    value = "1024MB"
  }

  parameter {
    name  = "effective_cache_size"
    value = "3072MB"
  }

  parameter {
    name  = "work_mem"
    value = "5242"
  }

  parameter {
    name  = "maintenance_work_mem"
    value = "256MB"
  }
}

resource "random_string" "db_password" {
  length  = 32
  special = false
}

resource "aws_secretsmanager_secret" "db" {
  name = "typequest-${var.environment}-db-credentials"
}

resource "aws_secretsmanager_secret_version" "db" {
  secret_id = aws_secretsmanager_secret.db.id
  secret_string = jsonencode({
    username = "typequest"
    password = random_string.db_password.result
    host     = aws_db_instance.main.address
    port     = 5432
    database = "typequest"
  })
}

resource "aws_db_instance" "main" {
  identifier             = "typequest-${var.environment}"
  engine                 = "postgres"
  engine_version         = "16.3"
  instance_class         = var.db_instance_class
  allocated_storage      = 100
  max_allocated_storage  = 500
  storage_type           = "gp3"
  storage_encrypted      = true

  db_name  = "typequest"
  username = "typequest"
  password = random_string.db_password.result

  db_subnet_group_name   = aws_db_subnet_group.main.name
  parameter_group_name   = aws_db_parameter_group.main.name
  vpc_security_group_ids = [aws_security_group.rds.id]

  backup_retention_period = var.backup_retention_days
  backup_window          = "03:00-04:00"
  maintenance_window     = "sun:04:00-sun:05:00"

  deletion_protection = var.environment == "prod" ? true : false
  skip_final_snapshot = var.environment != "prod"

  enabled_cloudwatch_logs_exports = ["postgresql", "upgrade"]

  tags = {
    Name        = "typequest-${var.environment}-db"
    Environment = var.environment
  }
}
