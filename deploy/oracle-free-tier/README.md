# Docodo.in — Oracle Cloud Always Free (ARM64) Backend Bundle

Run Docodo's distributed rate-limiter (`redis:7-alpine`), workflow orchestrator (`n8n`), and Python clinic lead scraper (`automation`) at **₹0/month** on Oracle Cloud Infrastructure (OCI) Always Free ARM Ampere A1 compute.

## 1. OCI Always Free Compute Spec
- **Shape:** `VM.Standard.A1.Flex` (Ampere ARM64)
- **Resources:** Up to **4 OCPU** & **24 GB RAM** + **200 GB Block Volume** (Always Free tier)
- **OS:** Ubuntu 22.04 LTS (Minimal aarch64)
- **Recommended Region:** Mumbai (`ap-mumbai-1`) or Hyderabad (`ap-hyderabad-1`) for <20ms latency to Indian Vercel/Supabase users.

## 2. Firewall & Network Setup
1. **OCI VCN Security List (Ingress Rules):**
   - Allow `TCP 22` (SSH — restrict to your IP)
   - Allow `TCP 80` and `TCP 443` (Caddy / Nginx reverse proxy for n8n webhooks)
   - **Do NOT** expose `6379` (Redis) publicly; keep it bound to `127.0.0.1` / Docker internal network.
2. **Ubuntu `ufw` + `iptables` (OCI images ship with strict iptables):**
   ```bash
   sudo ufw allow OpenSSH
   sudo ufw allow 80/tcp
   sudo ufw allow 443/tcp
   sudo ufw enable
   ```

## 3. Install Docker & Start the Stack
```bash
curl -fsSL https://get.docker.com | sh
sudo usermod -aG docker $USER
newgrp docker

git clone https://github.com/your-org/Docodo.in.git
cd Docodo.in/deploy/oracle-free-tier

# Set strong secrets before starting
export N8N_USER="docodo_admin"
export N8N_PASSWORD="replace_with_strong_password"
export N8N_HOST="automation.docodo.in"
export N8N_WEBHOOK_URL="https://automation.docodo.in/"

docker compose up -d
```

## 4. Automated Cron Jobs (Clinic Discovery & Health)
If using Playwright browser scraping (not `--dry-run`), install Chromium once inside the container:
```bash
docker exec docodo-automation playwright install chromium --with-deps
```
Add a daily cron job (`crontab -e`) on the OCI host to run the Python clinic lead pipeline and export fresh leads:
```cron
# Run clinic lead scraper every day at 07:00 IST (01:30 UTC)
30 1 * * * docker exec docodo-automation python -m automation.scraper_pipeline >> /var/log/docodo-scraper.log 2>&1

# Prune dangling Docker logs weekly on Sunday 03:00 UTC
0 3 * * 0 docker system prune -f >> /var/log/docodo-prune.log 2>&1
```

## 5. Connecting Vercel Frontend to OCI Redis
Once Redis is fronted via TLS/VPN (e.g., Tailscale or WireGuard tunnel between Vercel/Upstash or direct OCI private gateway), set `REDIS_URL` in your environment so distributed rate-limiting and WhatsApp cooldowns persist across serverless invocations.
