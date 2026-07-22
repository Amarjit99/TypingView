# TypeQuest Infrastructure

Terraform configuration for deploying TypeQuest to AWS.

## Architecture

- **VPC** with public/private subnets across 3 AZs
- **ECS Fargate** for API and Web containers
- **RDS PostgreSQL** for persistent storage
- **ElastiCache Redis** for caching and session management
- **ALB** with HTTPS termination via ACM
- **Route53** for DNS management
- **ECR** for container image storage
- **Secrets Manager** for database credentials

## Prerequisites

- Terraform >= 1.6
- AWS CLI configured with appropriate credentials
- Domain name with Route53 (or DNS management transferred)

## Usage

```bash
# Initialize
terraform init

# Review the plan
terraform plan -out=tfplan

# Apply
terraform apply tfplan

# Destroy
terraform destroy
```

## Directory Structure

```
infra/terraform/
├── providers.tf       # Provider configuration
├── variables.tf       # Input variables
├── networking.tf      # VPC, subnets, security groups
├── rds.tf             # PostgreSQL database
├── redis.tf           # ElastiCache Redis
├── ecs.tf             # ECS cluster, tasks, services
├── ecr.tf             # Container registries
├── load-balancer.tf   # ALB, ACM, Route53
├── outputs.tf         # Output values
└── README.md
```

## Variables

| Name | Default | Description |
|------|---------|-------------|
| `aws_region` | `us-east-1` | AWS region |
| `environment` | `prod` | Environment name |
| `domain_name` | `typequest.io` | Domain name |
| `container_tag` | `latest` | Docker image tag |
| `db_instance_class` | `db.t3.medium` | RDS instance class |
| `redis_node_type` | `cache.t3.micro` | ElastiCache node type |

## CI/CD

GitHub Actions workflow at `.github/workflows/terraform.yml`:

- **Validate** on every PR
- **Plan** on PR and manual dispatch
- **Apply** on merge to `main`
