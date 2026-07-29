// Environnement de développement — lit sa configuration depuis config.ts (racine).
// Pour changer d'environnement, modifier APP_MODE dans config.ts.
import { AppConfig } from '../../config';

export const environment = {
  production:  AppConfig.isProduction,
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
  enableDebug: AppConfig.features.enableDebug,
};
