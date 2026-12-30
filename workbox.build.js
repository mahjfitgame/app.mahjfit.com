// file: workbox-build.js
const { injectManifest } = require('workbox-build');

let workboxConfig = {
  /* OLDCODE
  globDirectory: 'dist/bfw-angular-pwa/browser/', // Match your angular.json output path
  OLDCODE */
  /* NEWCODE */
  globDirectory: 'dist/mahjfit/browser/', // Match your angular.json output path
  /* NEWCODE */
  globPatterns: [
    '**/*.{html,js,css,ico,png,svg,webmanifest}',
  ],
  swSrc: 'src/service.worker.js',
  /* OLDCODE
  swDest: 'dist/bfw-angular-pwa/browser/service.worker.js',
  OLDCODE */
  /* NEWCODE */
  swDest: 'dist/mahjfit/browser/service.worker.js',
  /* NEWCODE */
  maximumFileSizeToCacheInBytes: 10 * 1024 * 1024 // Set 10MB to avoid dev build limits
};

injectManifest(workboxConfig).then(({count, size}) => {
  console.log(`Generated ${workboxConfig.swDest}, which will precache ${count} files, totaling ${size} bytes.`);
}).catch((err) => {
  console.error('Workbox generation failed:', err);
});