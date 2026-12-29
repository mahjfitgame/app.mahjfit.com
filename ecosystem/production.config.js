const path = require("path");

// Build first:  npm run build.prod
// Start:        pm2 start ecosystem/production.config.js
module.exports = {
    apps: [
        {
            name: "mahjfit.com_prod",
            script: "serve",
            // Project root, so PM2_SERVE_PATH works wherever pm2 is started from
            cwd: path.resolve(__dirname, ".."),
            env: {
                // OLDCODE
                // PM2_SERVE_PATH: "./dist/bfw-angular-pwa/browser",
                // NEWCODE: the deploy workflow copies each good build to www/
                PM2_SERVE_PATH: "./www",
                PM2_SERVE_PORT: 20180,
                PM2_SERVE_SPA: "true",
                PM2_SERVE_HOMEPAGE: "/index.html",
            },
            instances: 1,
            exec_mode: "fork",
            watch: false,
            max_memory_restart: "4G",
        },
    ],
};
