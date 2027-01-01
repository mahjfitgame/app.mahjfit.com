// ./env/development.env.ts
import { defaultEnvironment } from "./default.env";
const developmentEnvironment: any = {
    // NEWCODE: Cloudflare test key, always passes
    CAPTCHA_SITE_KEY: '1x00000000000000000000AA',
    NODE_ENV: 'development',

    APP_HOST_GRAPHQL_DOMAIN: 'http://0.0.0.0:20147',
    APP_HOST_WEBSOCKET_DOMAIN: 'ws://0.0.0.0:20150',
    APP_HOST_REST_DOMAIN: 'http://0.0.0.0:20152',
    APP_HOST_WEB_DOMAIN: 'http://0.0.0.0:20153',
    APP_HOST_AI_DOMAIN: 'http://0.0.0.0:20156',
    /* OLDCODE
    APP_HOST_WEBSITE_DOMAIN: 'https://192.168.0.230:20180', // Frontend Website
    OLDCODE */
    /* NEWCODE: staging website URL */
    APP_HOST_WEBSITE_DOMAIN: 'https://mahjfit-com.thatsend.dev',
    /* NEWCODE */
    APP_HOST_BACKOFFICE_WEB_DOMAIN: 'https://192.168.0.230:20181', // Frontend BACKOFFICE

    APP_LISTEN_HOST: '0.0.0.0',

    BFW_API_SDK_GRAPHQL_URL: 'https://192.168.0.231:20180/graphql',
    BFW_API_SDK_REST_URL: 'https://192.168.0.231:20180/rest',
    BFW_API_SDK_WS_URL: 'https://192.168.0.231:20180',

    /* BFW_API_SDK_GRAPHQL_URL: 'https://api-mahjfit-com.thatsend.dev/graphql',
    BFW_API_SDK_REST_URL: 'https://api-mahjfit-com.thatsend.dev/rest',
    BFW_API_SDK_WS_URL: 'https://ws-mahjfit-com.thatsend.dev', */
};
export const environment: any = { ...defaultEnvironment, ...developmentEnvironment };