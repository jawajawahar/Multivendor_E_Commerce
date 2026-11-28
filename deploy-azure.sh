#!/bin/bash
set -e

echo "=========================================================="
echo "🚀 Setting up Multi-Vendor E-Commerce Platform on Azure VM"
echo "=========================================================="

# 1. Update system
echo "[1/6] Updating system packages..."
sudo apt update -y
sudo apt install -y openjdk-21-jdk maven docker.io docker-compose-v2 nginx curl git ufw

# 2. Install Node.js 20
if ! command -v node &> /dev/null; then
    echo "[2/6] Installing Node.js 20 LTS..."
    curl -fsSL https://deb.nodesource.com/setup_20.x | sudo -E bash -
    sudo apt install -y nodejs
fi
echo "Node version: $(node -v)"
echo "Java version: $(java -version 2>&1 | head -n 1)"

# 3. Add user to docker
sudo usermod -aG docker $USER
sudo systemctl enable --now docker

# 4. Start PostgreSQL container
echo "[3/6] Starting PostgreSQL with all 9 Microservices databases..."
sudo docker compose up -d
sleep 5

# 5. Build Java microservices
echo "[4/6] Building Backend Microservices JARs (Maven)..."
mvn clean package -DskipTests -T 1C

# 6. Build Next.js Frontend
echo "[5/6] Building Next.js Storefront..."
cd frontend
npm install --production=false
npm run build
cd ..

# 7. Configure Nginx Reverse Proxy
echo "[6/6] Configuring Nginx Reverse Proxy on Port 80..."
sudo cat << 'EOF' | sudo tee /etc/nginx/sites-available/default > /dev/null
server {
    listen 80 default_server;
    listen [::]:80 default_server;

    server_name _;
    client_max_body_size 50M;

    location / {
        proxy_pass http://127.0.0.1:3000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_cache_bypass $http_upgrade;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }
}
EOF

sudo nginx -t
sudo systemctl restart nginx

echo "=========================================================="
echo "✅ Environment setup complete! Ready to start services."
echo "=========================================================="
