#!/bin/bash
set -e

APP_DIR="/var/www/baxthifududeye"
cd "$APP_DIR"

echo "=== 1. Pulling latest code from GitHub ==="
git pull origin main

echo "=== 2. Updating Backend dependencies ==="
cd "$APP_DIR/backend"
npm install --omit=dev --script-shell=/bin/sh

echo "=== 3. Rebuilding Frontend ==="
cd "$APP_DIR/frontend"
npm install --script-shell=/bin/sh
npm run build

echo "=== 4. Restarting Backend via PM2 ==="
pm2 restart baxthi-backend

echo "=== Update Complete! https://baxthifududeye.online is updated. ==="
