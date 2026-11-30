#!/bin/bash
set -e

# Clear screen if interactive
clear || true

echo "=========================================================="
echo "    Baxthi Academic Research Assistant - Linux VPS Setup  "
echo "=========================================================="

# 1. Update Packages & Install System Tools
echo "[1/6] Updating system and installing dependencies..."
export DEBIAN_FRONTEND=noninteractive
apt update -y
apt install -y curl wget git gnupg nginx certbot python3-certbot-nginx \
  libnss3 libatk1.0-0 libatk-bridge2.0-0 libcups2 libdrm2 libxkbcommon0 \
  libxcomposite1 libxdamage1 libxrandr2 libgbm1 libasound2 build-essential
apt install -y fonts-hosny-amiri 2>/dev/null || true

# 2. Install Node.js 20 LTS & PM2
echo "[2/6] Installing Node.js 20 LTS and PM2..."
if ! command -v node &> /dev/null; then
  curl -fsSL https://deb.nodesource.com/setup_20.x | bash -
  apt install -y nodejs
fi
npm install -g pm2

# 3. Install & Start MongoDB
echo "[3/6] Setting up MongoDB..."
if ! command -v mongod &> /dev/null && ! command -v mongosh &> /dev/null; then
  curl -fsSL https://www.mongodb.org/static/pgp/server-7.0.asc | gpg -o /usr/share/keyrings/mongodb-server-7.0.gpg --dearmor --yes || true
  echo "deb [ arch=amd64,arm64 signed-by=/usr/share/keyrings/mongodb-server-7.0.gpg ] https://repo.mongodb.org/apt/ubuntu jammy/mongodb-org/7.0 multiverse" | tee /etc/apt/sources.list.d/mongodb-org-7.0.list
  apt update -y || true
  apt install -y mongodb-org || apt install -y mongodb || true
fi

systemctl daemon-reload || true
systemctl enable mongod 2>/dev/null || systemctl enable mongodb 2>/dev/null || true
systemctl restart mongod 2>/dev/null || systemctl restart mongodb 2>/dev/null || true

# 4. Install Dependencies & Build
echo "[4/6] Installing Backend & Frontend packages..."
APP_DIR="/var/www/baxthifududeye"
cd "$APP_DIR/backend"

# Prepare production .env if not present
if [ ! -f .env ]; then
  cat << 'ENVEOF' > .env
PORT=5000
NODE_ENV=production
DB_DRIVER=mongodb
MONGODB_URI=mongodb://127.0.0.1:27017/academic_research
JWT_SECRET=academic_research_jwt_secret_2026_vps_prod
JWT_EXPIRES_IN=7d
COOKIE_SECRET=academic_research_cookie_secret_2026_vps_prod
FRONTEND_URL=https://baxthifududeye.online
CLIENT_URL=https://baxthifududeye.online
UPLOAD_DIR=/var/www/baxthifududeye/uploads
MAX_UPLOAD_MB=25
CLERK_PUBLISHABLE_KEY=pk_test_YWxlcnQtbW9sbHVzay0xODI2LmNsZXJrLmFjY291bnRzLmRldiQ
CLERK_SECRET_KEY=sk_test_jMTZMSTlJtdDpAIn4aeHOVVOamDsIgNS3mF09bVxKp
SUPER_ADMIN_EMAILS=abdikrimmireahmd@gmail.com
ENVEOF
fi

mkdir -p /var/www/baxthifududeye/uploads
npm install --omit=dev

cd "$APP_DIR/frontend"
if [ ! -f .env ]; then
  cat << 'ENVFEOF' > .env
VITE_API_URL=/api
VITE_CLERK_PUBLISHABLE_KEY=pk_test_YWxlcnQtbW9sbHVzay0xODI2LmNsZXJrLmFjY291bnRzLmRldiQ
ENVFEOF
fi

npm install
npm run build

# 5. Start Backend Process with PM2
echo "[5/6] Starting Backend Service via PM2..."
cd "$APP_DIR/backend"
pm2 delete baxthi-backend 2>/dev/null || true
pm2 start src/server.js --name "baxthi-backend"
pm2 save
pm2 startup systemd -u root --hp /root || true

# 6. Configure Nginx Reverse Proxy
echo "[6/6] Configuring Nginx Web Server..."
cat << 'NGINX_EOF' > /etc/nginx/sites-available/baxthifududeye
server {
    listen 80;
    server_name baxthifududeye.online www.baxthifududeye.online 104.237.13.156;

    root /var/www/baxthifududeye/frontend/dist;
    index index.html;

    client_max_body_size 30M;

    location / {
        try_files $uri $uri/ /index.html;
    }

    location /api/ {
        proxy_pass http://127.0.0.1:5000/api/;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }

    location /uploads/ {
        proxy_pass http://127.0.0.1:5000/uploads/;
    }
}
NGINX_EOF

ln -sf /etc/nginx/sites-available/baxthifududeye /etc/nginx/sites-enabled/
rm -f /etc/nginx/sites-enabled/default
nginx -t
systemctl restart nginx

echo ""
echo "=========================================================="
echo "  SUCCESS! Baxthi Academic Studio is now LIVE on VPS!     "
echo "  Visit: http://104.237.13.156 or http://baxthifududeye.online "
echo "=========================================================="
