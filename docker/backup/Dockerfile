FROM postgres:16-alpine

RUN apk add --no-cache bash postgresql-client openssl aws-cli

COPY backup.sh /usr/local/bin/backup
COPY restore.sh /usr/local/bin/restore

RUN chmod +x /usr/local/bin/backup /usr/local/bin/restore

RUN echo "0 3 * * * /usr/local/bin/backup >> /var/log/backup.log 2>&1" > /etc/crontabs/root

CMD ["crond", "-f", "-l", "2"]
