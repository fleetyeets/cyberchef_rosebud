#!/usr/bin/env bash
set -euo pipefail

# Build CyberChef-Rosebud locally and ship the static output to the server,
# where it's served by a tiny nginx container. The webpack build is heavy
# (~4GB RAM), so we run it here rather than on the droplet (which OOM-kills it).

REMOTE="root@162.243.164.55"
PROJECT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
IMAGE="cyberchef_rosebud"
PORT=8087            # host port; the nginx-unprivileged container listens on 8080

cd "$PROJECT_DIR"

echo "🌹 Building CyberChef-Rosebud locally..."
# The repo's package.json asks for Node 24; a newer Node works fine too. The
# heap bump avoids OOM during the webpack bundle.
NODE_OPTIONS="--max-old-space-size=4096" npm run build

if [ ! -f build/prod/index.html ]; then
  echo "❌ Build did not produce build/prod/index.html — aborting." >&2
  exit 1
fi

echo "🌹 Syncing build to server..."
ssh "$REMOTE" "mkdir -p /tmp/$IMAGE"
rsync -avz --delete "$PROJECT_DIR/build/prod/" "$REMOTE:/tmp/$IMAGE/html/"
rsync -avz "$PROJECT_DIR/Dockerfile.deploy" "$REMOTE:/tmp/$IMAGE/Dockerfile"

echo "🐳 Building and running container on port $PORT..."
ssh "$REMOTE" bash <<EOF
  set -euo pipefail
  cd /tmp/$IMAGE
  docker build -t $IMAGE .
  docker rm -f $IMAGE 2>/dev/null || true
  docker run -d --name $IMAGE --restart unless-stopped -p $PORT:8080 $IMAGE
EOF

echo "✅ Live on http://162.243.164.55:$PORT"
