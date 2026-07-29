import { AppConfig } from '../../config';

export const environment = {
  production:  true,
  apiUrl:      AppConfig.api.url,
  apiTimeout:  AppConfig.api.timeout,
  apiRetries:  AppConfig.api.retries,
  apiHeaders:  AppConfig.api.headers,

  app:         AppConfig.app,

  storage: {
    userKey:      AppConfig.auth.storageKey,
    adminAuthKey: AppConfig.adminAuth.storageKey,
  },

  adminAuth: {
    code:      AppConfig.adminAuth.demoCode,
    ttlMs:     AppConfig.adminAuth.ttlMs,
    cipherKey: AppConfig.adminAuth.cipherKey,
    salt:      AppConfig.adminAuth.salt,
  },

  pagination:  AppConfig.pagination,
  enableDebug: false,
};
