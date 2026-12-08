// ./env/debug.env.ts
import { defaultEnvironment } from "./default.env";
const debugEnvironment: any = {
    NODE_ENV: 'debug',

    DEBUG: true,
    // All app host domain list
    // APP_HOST_GRAPHQL_DOMAIN: 'http://localhost:20147', // GRAPHQL APP gateway supergraph microservice port
    // APP_HOST_WEBSOCKET_DOMAIN: 'ws://localhost:20150', // WEBSOCKET app port
    // APP_HOST_REST_DOMAIN: 'http://localhost:20152', // REST app port
    // APP_HOST_WEB_DOMAIN: 'http://localhost:20153', // WEB app port
    // APP_HOST_AI_DOMAIN: 'http://localhost:20156', // Python AI app port
    // APP_LISTEN_HOST: 'localhost',


    APP_HOST_GRAPHQL_DOMAIN: 'http://0.0.0.0:20147',
    APP_HOST_WEBSOCKET_DOMAIN: 'ws://0.0.0.0:20150',
    APP_HOST_REST_DOMAIN: 'http://0.0.0.0:20152',
    APP_HOST_WEB_DOMAIN: 'http://0.0.0.0:20153',
    APP_HOST_AI_DOMAIN: 'http://0.0.0.0:20156',
    APP_HOST_WEBSITE_DOMAIN: 'https://192.168.0.230:20180', // Frontend Website
    APP_HOST_BACKOFFICE_WEB_DOMAIN: 'https://192.168.0.230:20181', // Frontend BACKOFFICE

    APP_LISTEN_HOST: '0.0.0.0',

    BFW_API_SDK_JWT_ACCESS_TOKEN: 'eyJhbGciOiJSUzI1NiIsInR5cCI6IkpXVCIsImtpZCI6ImF2MSJ9.eyJzdWIiOiJkakV1T0ZCRFlVTm5XVFUwV2xsM2FHVlZUaTVyZDB3eVFUTm5VbmhzTjB0NmQxbFBUalZ4V1dSblBUMHVSbEU5UFEiLCJ1IjoiZGpFdWQyaEZWV05FT0hoeFlWWkVLemczUkM0NU1qbHNTR0VyUjJ0bVNrNTFWbkYyUVU1blQyNVJQVDB1WVRoYVJtUlRiMnRoZHowOSIsImUiOiJkakV1VW1VMFRFeGhWVXhqWmt0RmEzbGxkaTVhTW1kbmNtWlJNRzVpVEhBMFVIbzBZMDFGT1c5M1BUMHVNM0pMZEcxMFVDOURSMU5OZWtOUk1qRlZaRE56YWxrMU9HUlRSQSIsInIiOiJkakV1WmtaVGFXOHhZV3BYS3pZMGNIcHFlUzQ0VVU4elpsSnhWMWhNV1ZVNVZVNU9lRVkwTldGQlBUMHVNMmM5UFEiLCJ0eXBlIjoiYWNjZXNzIiwiaWF0IjoxNzk1NTgyNTkyLCJleHAiOjE3OTU2Njg5OTIsImF1ZCI6IkFwcGxpY2F0aW9uIiwiaXNzIjoiVEhBVFNFTkQifQ.HyJrLzOYdnf47I7QroiMkAJo5Ew2DFO-g8fLHKp_DfQGAb-xHwGgb5Y5rP1fCAzfJY0EvcnBwYehyAoHjrlxsJABul2JP-Lrk6wc8jcO9YZbZtG0lsophExlRen4Oh8469akbEIUP-jkavS-azoq5eHcjTRo6MbABIGT1lPrgGOGMOhJYeTHNDJiB-1A1W4wJGFmc2v0fmFB0kjs6NLA4wJkZdlRW-KHLj_nlC1NsXH-edeqeemnQb-x_hy7bqUn_I6KpfPasjHA4KanKvZmCQLC5_UAaYi0BLeWZA8Y-Z8wgCPqoZC5o-5czvA9coGOjcxsA_gC2tqG0UeAZHEYDg',
    BFW_API_SDK_JWT_REFRESH_TOKEN: 'eyJhbGciOiJSUzI1NiIsInR5cCI6IkpXVCIsImtpZCI6InJ2MSJ9.eyJzdWIiOiJkakV1T0ZCRFlVTm5XVFUwV2xsM2FHVlZUaTVyZDB3eVFUTm5VbmhzTjB0NmQxbFBUalZ4V1dSblBUMHVSbEU5UFEiLCJ1IjoiZGpFdWQyaEZWV05FT0hoeFlWWkVLemczUkM0NU1qbHNTR0VyUjJ0bVNrNTFWbkYyUVU1blQyNVJQVDB1WVRoYVJtUlRiMnRoZHowOSIsImUiOiJkakV1VW1VMFRFeGhWVXhqWmt0RmEzbGxkaTVhTW1kbmNtWlJNRzVpVEhBMFVIbzBZMDFGT1c5M1BUMHVNM0pMZEcxMFVDOURSMU5OZWtOUk1qRlZaRE56YWxrMU9HUlRSQSIsInIiOiJkakV1WmtaVGFXOHhZV3BYS3pZMGNIcHFlUzQ0VVU4elpsSnhWMWhNV1ZVNVZVNU9lRVkwTldGQlBUMHVNMmM5UFEiLCJ0eXBlIjoicmVmcmVzaCIsImlhdCI6MTc5NTU4MjU5MiwiZXhwIjoxNzk4MTc0NTkyLCJhdWQiOiJBcHBsaWNhdGlvbiIsImlzcyI6IlRIQVRTRU5EIn0.MoVgbaT_8GtHhvQYIJOm_4lQ1bQ8XBc0hPy8ovm2hL0GU0PPTxnj0aQcp7tfL34sMlYxLAsUTHFHStCDl-9OQk2Fl6LdDCn2qKTPgN8jUDE-f2gDkfCAW9LfJaH5nMcWEHUK_RxqEPDtn6-IFIk1-s6r8sSuWTf7EhOg-x084s0MBUsMj-MeatJXt3TKa1t5uyv2nhxd7RrXg3r-di5yBn8ZDyKHGxKfjb8mf7kNcC9oXs9HAMoQUUuKaCSIzDI85f1pfw-N_AoqbWTzwddI2e2B_AMH3z4vvhK-buk6MDfUsSpn4TEGpuxmePWpfKK2nJcDHiggfgPBHTKCl1iLPw',
    //BFW_API_SDK_JWT_REFRESH_TOKEN: 'eyJhbGciOiJSUzI1NiIsInR5cCI6IkpXVCIsImtpZCI6InJ2MSJ9.eyJzdWIiOiJkakV1YkdKYU0xVmtPRFE0VDA5MVlUbFBPUzV5TVRONk5VdzJaMlJ1ZWpCVlQzbDVWbXRaUjB4blBUMHVTVUU5UFEiLCJ1IjoiZGpFdVlsWlNkMDlGYjBaUFJrdDZOVGgyVXk1bVZGUnZaRk0xYWtkNkswRnRWMHh6WTA1VFZXRm5QVDB1ZERobVJGbE5XSE5tUVQwOSIsImUiOiJkakV1SzNNeGNuVkNkV1pEUm05UEwwbHpUaTQzY0dsU2FYSnpRakZMUW1KMGF6aGlRak5MUVdKUlBUMHVOazVDYkd0MmFsWXpRazlwUzJKSGJpdGFOalV5U0cxcFRWZFVOUSIsInIiOiJkakV1ZEhZeVUyRnpUekpFT0Zkd0sxZFJPUzV3ZFVoa1pqZFpVVmwyY3pKVGVIZzJZWGRoVVd4M1BUMHVUa0U5UFEiLCJ0eXBlIjoicmVmcmVzaCIsImlhdCI6MTc5Mzc5NDg0NCwiZXhwIjoxNzk2Mzg2ODQ0LCJhdWQiOiJBcHBsaWNhdGlvbiIsImlzcyI6IlRIQVRTRU5EIn0.GFoeFjL9BT26G1uPUOWXIw2TZcD134ZXMU13F62Ap154maiykyNmgEGkin5_REPW4usdYqEDZSHjP8QaA58rsbB4bVsFXI8MEf8atgriWoaDUpArvgUq1MXtIB13QPeeR3KC9jRYzRwgrlpHiAuGVhclZw8bRRa6UQcivbSmZbH8lQel6_T2VbAuE_o2UQNLNMwvVmE52kpVyIw2w5qJUPt0ymBn4wNhBWGlLhSMYMCfWVmI2NAovT59PFmI--30H_jQT508xOVYc0BQZW8K7g0g3aEBML0w49JU7D7rV5cy05SLgmKQsB33Kk92yIZueYxVJckk0VxulG_4tuK4Pw',


    /* BFW_API_SDK_GRAPHQL_URL: 'https://localhost:20178/graphql',
    BFW_API_SDK_REST_URL: 'https://localhost:20152/rest',
    BFW_API_SDK_WS_URL: 'https://localhost:20179', */

    // direct API on LAN (cross-site from the app, Safari blocks the session cookie)
    //BFW_API_SDK_GRAPHQL_URL: 'https://192.168.0.200:20178/graphql',
    //BFW_API_SDK_REST_URL: 'https://192.168.0.200:20178/rest',
    //BFW_API_SDK_WS_URL: 'https://192.168.0.200:20179',

    // via ng serve proxy (proxy.conf.json forwards to 192.168.0.200), same-site so Safari keeps cookies
    BFW_API_SDK_GRAPHQL_URL: 'https://192.168.0.231:20180/graphql',
    BFW_API_SDK_REST_URL: 'https://192.168.0.231:20180/rest',
    BFW_API_SDK_WS_URL: 'https://192.168.0.231:20180',

    // via ng serve proxy (proxy.conf.json forwards to 192.168.0.230), same-site so Safari keeps cookies
    /* BFW_API_SDK_GRAPHQL_URL: 'https://192.168.0.230:20180/graphql',
    BFW_API_SDK_REST_URL: 'https://192.168.0.230:20180/rest',
    BFW_API_SDK_WS_URL: 'https://192.168.0.230:20180', */

    /*BFW_API_SDK_GRAPHQL_URL: 'https://api-mahjfit-com.thatsend.dev/graphql',
    BFW_API_SDK_REST_URL: 'https://api-mahjfit-com.thatsend.dev/rest',
    BFW_API_SDK_WS_URL: 'https://ws-mahjfit-com.thatsend.dev',*/
};
export const environment: any = { ...defaultEnvironment, ...debugEnvironment };