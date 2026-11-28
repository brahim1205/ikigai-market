module.exports = {
  apps: [
    {
      name: 'ikigai-market',
      cwd: __dirname,
      script: 'dist/server.js',
      instances: 1,
      exec_mode: 'fork',
      autorestart: true,
      max_restarts: 10,
      min_uptime: '10s',
      max_memory_restart: '500M',
      env_production: {
        NODE_ENV: 'production',
        PORT: '3000',
        TRUST_PROXY: '1',
      },
    },
  ],
};
