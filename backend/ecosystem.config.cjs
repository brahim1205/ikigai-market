// Configuration PM2 de production.
// Le déploiement lance PM2 depuis /var/www/ikigai/current/backend (lien symbolique vers la
// release active) : IKIGAI_APP_DIR fige ce chemin pour qu'un reload bascule sur la nouvelle release.
module.exports = {
  apps: [
    {
      name: 'ikigai-market',
      cwd: process.env.IKIGAI_APP_DIR || __dirname,
      script: 'dist/server.js',
      instances: 1,
      exec_mode: 'fork',
      autorestart: true,
      max_restarts: 10,
      min_uptime: '10s',
      max_memory_restart: '500M',
      kill_timeout: 10000,
      env_production: {
        NODE_ENV: 'production',
        PORT: '3000',
        TRUST_PROXY: '1',
      },
    },
  ],
};
