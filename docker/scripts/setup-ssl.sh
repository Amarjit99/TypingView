#!/bin/bash
set -euo pipefail

DOMAIN="${1:-typequest.app}"
EMAIL="${2:-admin@typequest.app}"
SSL_DIR="$(cd "$(dirname "$0")/.." && pwd)/ssl"

echo "=== TypeQuest SSL Certificate Setup ==="
echo "Domain: $DOMAIN"
echo "Email: $EMAIL"
echo "SSL Directory: $SSL_DIR"
echo ""

# Check if certbot is installed
if ! command -v certbot &> /dev/null; then
  echo "Installing certbot..."
  if command -v apt-get &> /dev/null; then
    sudo apt-get update
    sudo apt-get install -y certbot
  elif command -v yum &> /dev/null; then
    sudo yum install -y certbot
  elif command -v apk &> /dev/null; then
    sudo apk add certbot
  else
    echo "ERROR: Package manager not supported. Install certbot manually."
    exit 1
  fi
fi

# Create SSL directory
mkdir -p "$SSL_DIR"

# Stop any running nginx container to free port 80
if docker ps --format '{{.Names}}' | grep -q "typequest-nginx"; then
  echo "Stopping nginx container to acquire port 80..."
  docker stop typequest-nginx || true
fi

# Obtain certificate
echo "Obtaining SSL certificate for $DOMAIN..."
sudo certbot certonly \
  --standalone \
  --agree-tos \
  --non-interactive \
  --email "$EMAIL" \
  --domains "$DOMAIN" \
  --domains "www.$DOMAIN"

# Copy certificates to SSL directory
echo "Copying certificates to $SSL_DIR..."
sudo cp -L /etc/letsencrypt/live/$DOMAIN/fullchain.pem "$SSL_DIR/fullchain.pem"
sudo cp -L /etc/letsencrypt/live/$DOMAIN/privkey.pem "$SSL_DIR/privkey.pem"
sudo chown -R $(id -u):$(id -g) "$SSL_DIR"
sudo chmod 600 "$SSL_DIR/privkey.pem"
sudo chmod 644 "$SSL_DIR/fullchain.pem"

# Set up auto-renewal
echo "Setting up auto-renewal..."
(crontab -l 2>/dev/null || true; echo "0 3 * * * sudo certbot renew --quiet --deploy-hook 'cp -L /etc/letsencrypt/live/$DOMAIN/fullchain.pem $SSL_DIR/fullchain.pem && cp -L /etc/letsencrypt/live/$DOMAIN/privkey.pem $SSL_DIR/privkey.pem && docker exec typequest-nginx nginx -s reload'") | crontab -

echo ""
echo "=== SSL Setup Complete ==="
echo "Certificates installed at: $SSL_DIR"
echo "Auto-renewal configured via cron (daily at 3 AM)"
echo ""
echo "Start nginx with: docker compose -f docker/docker-compose.prod.yml up -d nginx"
