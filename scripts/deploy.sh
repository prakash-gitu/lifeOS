#!/bin/bash

set -Eeuo pipefail
umask 077

APP_DIR="/home/ec2-user/lifeos-app"
BACKUP_DIR="/home/ec2-user/lifeos-backups"
TIMESTAMP=$(date +%Y%m%d-%H%M%S)
TARGET_COMMIT="${1:?Provide validated commit SHA}"

cd "$APP_DIR"

exec 9>"$HOME/.lifeos-deploy.lock"
flock -n 9 || {
    echo "Another deployment is running"
    exit 1
}

export GIT_SSH_COMMAND="ssh -i /home/ec2-user/.ssh/lifeos_deploy -o IdentitiesOnly=yes -o BatchMode=yes -o StrictHostKeyChecking=yes"

echo "Starting LifeOS deployment"

[[ "$TARGET_COMMIT" =~ ^[0-9a-f]{40}$ ]]

if [ -n "$(git status --porcelain)" ]; then
    echo "Working tree is not clean"
    exit 1
fi

[ "$(git branch --show-current)" = "main" ]

OLD_COMMIT=$(git rev-parse HEAD)

git fetch origin main

[ "$TARGET_COMMIT" = "$(git rev-parse origin/main)" ]

git merge-base --is-ancestor "$OLD_COMMIT" "$TARGET_COMMIT"

# Reject database and Compose changes for now
if ! git diff --quiet "$OLD_COMMIT" "$TARGET_COMMIT" -- compose.yaml database/; then
    echo "Infrastructure changes require manual review"
    exit 1
fi

echo "Current commit: $OLD_COMMIT"
echo "Target commit: $TARGET_COMMIT"

mkdir -p "$BACKUP_DIR"

echo "Backing up PostgreSQL"

sudo docker exec lifeos-db \
    pg_dump -U lifeos_admin -d lifeos_db -Fc \
    > "$BACKUP_DIR/lifeos-$TIMESTAMP.dump"

pg_backup="$BACKUP_DIR/lifeos-$TIMESTAMP.dump"

test -s "$pg_backup"

sudo docker exec -i lifeos-db \
    pg_restore -l < "$pg_backup" > /dev/null

echo "Preserving running Docker images"

sudo docker tag \
    "$(sudo docker inspect -f '{{.Image}}' lifeos-backend)" \
    lifeos-backend:rollback

sudo docker tag \
    "$(sudo docker inspect -f '{{.Image}}' lifeos-web)" \
    lifeos-frontend:rollback

health_check() {
    for attempt in $(seq 1 30); do
        if curl -fsS --max-time 5 \
            http://localhost/api/health \
            && curl -fsS --max-time 5 \
            http://localhost/ > /dev/null; then
            echo
            return 0
        fi
        sleep 3
    done
    return 1
}

rollback() {
    trap - ERR
    set +e

    echo "Deployment failed. Starting rollback."

    git reset --keep "$OLD_COMMIT" &&
    sudo docker tag lifeos-backend:rollback lifeos-backend:1.0 &&
    sudo docker tag lifeos-frontend:rollback lifeos-frontend:1.0 &&
    sudo docker compose up -d --no-build --no-deps \
        --force-recreate backend web &&
    health_check

    if [ $? -eq 0 ]; then
        echo "Application rollback successful"
    else
        echo "Rollback failed. Manual intervention required."
    fi

    exit 1
}

trap rollback ERR

echo "Updating source code"

git merge --ff-only "$TARGET_COMMIT"

echo "Building backend"

sudo docker compose build backend

echo "Building frontend"

sudo docker compose build web

echo "Deploying application"

sudo docker compose up -d --no-build --no-deps \
    --force-recreate backend web

echo "Performing health checks"

health_check

trap - ERR

echo "Deployment completed successfully"

sudo docker compose ps
