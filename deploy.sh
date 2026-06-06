#!/usr/bin/env bash
set -euo pipefail

# Deploys CyberChef-Rosebud as an nginx container on the shared server.
# Mirrors the pattern used by the sibling projects (rsync → remote docker
# build → run). The build itself happens inside the multi-stage Dockerfile
# (Node 24 alpine), so no local Node/build toolchain is required.

REMOTE="root@162.243.164.55"
PROJECT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
IMAGE="cyberchef_rosebud"
PORT=8087            # host port; the nginx-unprivileged container listens on 8080

echo "🌹 Syncing source to server..."
ssh "$REMOTE" "mkdir -p /tmp/$IMAGE"
rsync -avz --delete "$PROJECT_DIR/" "$REMOTE:/tmp/$IMAGE/" \
  --exclude='.git' \
  --exclude='.claude' \
  --exclude='node_modules' \
  --exclude='build'

echo "🐳 Building and running container on port $PORT..."
ssh "$REMOTE" bash <<EOF
  set -euo pipefail
  cd /tmp/$IMAGE
  docker build -t $IMAGE .
  docker rm -f $IMAGE 2>/dev/null || true
  docker run -d --name $IMAGE --restart unless-stopped -p $PORT:8080 $IMAGE
EOF

echo "✅ Live on http://162.243.164.55:$PORT"
