// Konfigurasi PM2 untuk backend Web MPM KM UNAND.
// Jalankan dari root repo: pm2 start deploy/ecosystem.config.cjs
module.exports = {
  apps: [
    {
      name: 'mpm-api',
      cwd: __dirname + '/../backend',
      script: 'src/server.js',
      instances: 1,
      exec_mode: 'fork',
      env: {
        NODE_ENV: 'production',
      },
      max_memory_restart: '400M',
      time: true,
    },
  ],
};
