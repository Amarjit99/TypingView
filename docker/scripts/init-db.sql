SELECT 'CREATE DATABASE typequest'
WHERE NOT EXISTS (SELECT FROM pg_database WHERE datname = 'typequest')\gexec
