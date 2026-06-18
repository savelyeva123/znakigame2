#!/bin/bash
export PATH="/tmp/node-v22.14.0-darwin-arm64/bin:$PATH"
DIR="$(cd "$(dirname "$0")" && pwd)"

echo "Building..."
$DIR/node_modules/.bin/next build 2>&1 | tail -5

echo "Starting server..."
$DIR/node_modules/.bin/next start -p 3000 &
NEXT_PID=$!

sleep 4

echo "Starting tunnel..."
lt --port 3000 --subdomain znaki-training > /tmp/lt.log 2>&1 &
LT_PID=$!

sleep 6
echo ""
echo "======================================"
echo "  Публичная ссылка: https://znaki-training.loca.lt"
echo "======================================"
echo ""

wait $NEXT_PID
