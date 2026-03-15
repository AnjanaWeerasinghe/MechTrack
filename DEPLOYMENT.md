# MechTrack Deployment Guide

This guide covers deploying MechTrack without Docker using traditional methods.

## Prerequisites

- Node.js 18+ installed
- MongoDB (local or MongoDB Atlas)
- PM2 process manager
- Web server (Nginx recommended)

## Quick Deployment

### 1. Install Dependencies

```bash
# Windows
.\install.ps1

# Linux/macOS  
./install.sh
```

### 2. Configure Environment

Edit `backend/.env` with your production values:
```env
NODE_ENV=production
PORT=5000
MONGODB_URI=mongodb://localhost:27017/mechtrack
JWT_SECRET=your-secure-jwt-secret
CLIENT_URL=https://yourdomain.com
ALLOWED_ORIGINS=https://yourdomain.com
```

### 3. Build and Deploy

```bash
# Build frontend for production
npm run build:prod

# Deploy with PM2
npm run deploy

# Check status
pm2 status
npm run logs
```

## Web Server Configuration

### Nginx Configuration

Create `/etc/nginx/sites-available/mechtrack`:

```nginx
server {
    listen 80;
    server_name yourdomain.com;

    # Frontend files
    location / {
        root /path/to/MechTrack/frontend/build;
        try_files $uri /index.html;
        expires 1y;
        add_header Cache-Control "public, immutable";
    }

    # API proxy
    location /api {
        proxy_pass http://localhost:5000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_cache_bypass $http_upgrade;
    }

    # Security headers
    add_header X-Frame-Options "SAMEORIGIN" always;
    add_header X-XSS-Protection "1; mode=block" always;
    add_header X-Content-Type-Options "nosniff" always;
}
```

Enable the site:
```bash
sudo ln -s /etc/nginx/sites-available/mechtrack /etc/nginx/sites-enabled/
sudo nginx -t
sudo systemctl reload nginx
```

## SSL Configuration

### Using Certbot (Let's Encrypt)

```bash
sudo apt install certbot python3-certbot-nginx
sudo certbot --nginx -d yourdomain.com
```

## Process Management

### PM2 Commands

```bash
# Start application
npm run deploy

# Stop application  
npm run stop

# Restart application
npm run restart

# View logs
npm run logs

# Monitor
pm2 monit

# Save PM2 configuration
pm2 save
pm2 startup
```

## Database Management

### MongoDB Local Setup

```bash
# Install MongoDB
# Ubuntu/Debian
sudo apt update
sudo apt install mongodb-server

# Start MongoDB
sudo systemctl start mongodb
sudo systemctl enable mongodb
```

### MongoDB Atlas (Recommended)

1. Create account at [MongoDB Atlas](https://cloud.mongodb.com)
2. Create cluster
3. Get connection string
4. Update `MONGODB_URI` in `.env`

## Monitoring and Maintenance

### Log Files

- Application logs: `./logs/`
- Nginx logs: `/var/log/nginx/`
- PM2 logs: `~/.pm2/logs/`

### Health Checks

```bash
# Check application status
curl http://localhost:5000/api/health

# Check PM2 status
pm2 status

# Check Nginx status
sudo systemctl status nginx
```

### Backup Strategy

```bash
# Database backup (MongoDB)
mongodump --uri="mongodb://localhost:27017/mechtrack" --out=/backup/$(date +%Y%m%d)

# Application backup
tar -czf mechtrack-backup-$(date +%Y%m%d).tar.gz /path/to/MechTrack
```

## Troubleshooting

### Common Issues

1. **Port already in use:**
   ```bash
   sudo lsof -i :5000
   sudo kill -9 [PID]
   ```

2. **Permission denied:**
   ```bash
   sudo chown -R $USER:$USER /path/to/MechTrack
   ```

3. **MongoDB connection issues:**
   - Check MongoDB status: `sudo systemctl status mongodb`
   - Verify connection string in `.env`
   - Check firewall settings

4. **PM2 not starting:**
   ```bash
   pm2 kill
   pm2 resurrect
   ```

## Performance Optimization

### PM2 Cluster Mode

Update `ecosystem.config.js`:
```js
module.exports = {
  apps: [{
    name: 'mechtrack-backend',
    script: 'server.js',
    cwd: './backend', 
    instances: 'max', // Use all CPU cores
    exec_mode: 'cluster'
  }]
};
```

### Nginx Optimization

Add to nginx configuration:
```nginx
# Enable gzip compression
gzip on;
gzip_vary on;
gzip_min_length 1024;
gzip_types text/plain text/css application/json application/javascript text/xml application/xml;

# Enable caching
location ~* \.(js|css|png|jpg|jpeg|gif|ico|svg)$ {
    expires 1y;
    add_header Cache-Control "public, immutable";
}
```

## Security Best Practices

1. **Environment Variables:** Never commit `.env` files
2. **JWT Secret:** Use strong, random secrets
3. **Database:** Enable authentication and use strong passwords  
4. **Firewall:** Only allow necessary ports (80, 443, SSH)
5. **Updates:** Keep Node.js, MongoDB, and dependencies updated
6. **SSL:** Always use HTTPS in production
7. **Backups:** Regular automated backups

## Support

For deployment issues:
- Check application logs: `npm run logs`
- Review troubleshooting section
- Ensure all prerequisites are installed
- Verify environment configuration