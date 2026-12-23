// file: src/app/app.config.server.ts
import { ApplicationConfig, mergeApplicationConfig } from '@angular/core';
import { provideHttpClient, withFetch } from '@angular/common/http';
import { provideServerRendering, withRoutes } from '@angular/ssr';
import { TRANSLOCO_LOADER } from '@jsverse/transloco';
import { ServerI18nLoader } from '@base/internationalization/server-loader';
import { appConfig } from '@app/app.config';
import { serverRoutes } from '@app/app.routes.server';

const serverConfig: ApplicationConfig = {
  providers: [
    provideServerRendering(withRoutes(serverRoutes)),
    provideHttpClient(withFetch()),
    { provide: TRANSLOCO_LOADER, useClass: ServerI18nLoader },
  ],
};

export const config = mergeApplicationConfig(appConfig, serverConfig);
