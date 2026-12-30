const path = require("path");

// OLDCODE
// Build first:  npm run build.prod
// NEWCODE: build first with npm run build.ssr, then copy dist/bfw-angular-pwa/ to release/
// Start:        pm2 start ecosystem/production.config.js
module.exports = {
    apps: [
        {
            name: "mahjfit.com_prod",
            // OLDCODE
            // script: "serve",
            // NEWCODE: the Angular SSR server
            script: "./release/server/server.mjs",
            // Project root, so PM2_SERVE_PATH works wherever pm2 is started from
            cwd: path.resolve(__dirname, ".."),
            env: {
                // OLDCODE
                // PM2_SERVE_PATH: "./dist/bfw-angular-pwa/browser",
                // OLDCODE: static file server settings
                // PM2_SERVE_PATH: "./www",
                // PM2_SERVE_PORT: 20180,
                // PM2_SERVE_SPA: "true",
                // PM2_SERVE_HOMEPAGE: "/index.html",
                // NEWCODE: port read by src/server.ts
                PORT: 20180,
            },
            instances: 1,
            exec_mode: "fork",
            watch: false,
            max_memory_restart: "4G",
        },
    ],
};
