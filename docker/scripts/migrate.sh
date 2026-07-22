#!/bin/bash
set -e

echo "Running database migrations..."
npx prisma generate
npx prisma db push

echo "Seeding database..."
npx prisma db seed

echo "Starting server..."
node dist/main
