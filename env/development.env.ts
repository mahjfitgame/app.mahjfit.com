// ./env/development.env.ts
import { defaultEnvironment } from "./default.env";
const developmentEnvironment: any = {
    NODE_ENV: 'development',

    BFW_API_SDK_GRAPHQL_URL: 'https://api-mahjfit-com.thatsend.dev/graphql',
    BFW_API_SDK_REST_URL: 'https://api-mahjfit-com.thatsend.dev/rest',
    BFW_API_SDK_WS_URL: 'https://ws-mahjfit-com.thatsend.dev',
};
export const environment: any = { ...defaultEnvironment, ...developmentEnvironment };