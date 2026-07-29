// ═══════════════════════════════════════════════════════════════
//  HydroGest — Configuration centrale du projet
//
//  ▶  Un seul backend — modifier APP_MODE selon le contexte :
//       'local'      → développement local   (même backend distant)
//       'staging'    → recette               (même backend distant)
//       'production' → production            (même backend distant)
//
//  Backend : https://backend_hydrocarbure-lijwpcjj.on-forge.com
//  Préfixe API : /api/v1
// ═══════════════════════════════════════════════════════════════

export type AppMode = 'local' | 'staging' | 'production';

// ← MODIFIER ICI POUR CIBLER L'ENVIRONNEMENT SOUHAITÉ
export const APP_MODE: AppMode = 'production';

// ─── URL backend unique (on-forge) ────────────────────────────
const BACKEND = 'https://backend_hydrocarbure-lijwpcjj.on-forge.com';

const BASE_URLS: Record<AppMode, string> = {
  local:      BACKEND,
  staging:    BACKEND,
  production: BACKEND,
};

const IS_PRODUCTION   = APP_MODE === ('production' as AppMode);
const BASE_URL        = BASE_URLS[APP_MODE];
const ADMIN_TTL_MS    = IS_PRODUCTION ? 8 * 60 * 60 * 1000 : 24 * 60 * 60 * 1000;
const ADMIN_DEMO_CODE = IS_PRODUCTION ? '' : '1234';
const ENABLE_DEBUG    = !IS_PRODUCTION;

// ─── Configuration globale ──────────────────────────────────────
export const AppConfig = {

  mode:         APP_MODE,
  isProduction: IS_PRODUCTION,

  // ── Connexion API ─────────────────────────────────────────────
  api: {
    baseUrl: BASE_URL,
    prefix:  '/api/v1',
    url:     `${BASE_URL}/api/v1`,
    timeout: 30_000,   // ms avant abandon de requête
    retries: 2,        // tentatives sur erreur réseau
    headers: {
      'Content-Type': 'application/json',
      'Accept':       'application/json',
      'X-App':        'HydroGest',
    },
  },

  // ── Application ───────────────────────────────────────────────
  app: {
    name:     'HydroGest',
    version:  '1.0.0',
    company:  'HydroGest Guinée',
    locale:   'fr-GN',
    currency: 'GNF',
    timezone: 'Africa/Conakry',
  },

  // ── Authentification utilisateur ──────────────────────────────
  auth: {
    storageKey:     'hc_user',
    sessionTimeout: 8 * 60 * 60 * 1000,   // 8 h
    refreshBefore:  5 * 60 * 1000,         // renouveler 5 min avant expiration
  },

  // ── Authentification admin (code PIN) ─────────────────────────
  adminAuth: {
    storageKey: 'hg_adm_auth',
    ttlMs:      ADMIN_TTL_MS,
    cipherKey:  'HydroGest_AdminKey_2024',
    salt:       'hg_v1',
    // ⚠ Code démo uniquement — en production il est géré côté serveur
    demoCode:   ADMIN_DEMO_CODE,
  },

  // ── Fonctionnalités ───────────────────────────────────────────
  features: {
    enableDebug:       ENABLE_DEBUG,
    enableOfflineMode: false,   // IndexedDB — à activer quand implémenté
    enablePWA:         false,
  },

  // ── Pagination ────────────────────────────────────────────────
  pagination: {
    defaultPageSize: 20,
    pageSizeOptions: [10, 20, 50, 100],
  },

  // ── Impression ────────────────────────────────────────────────
  print: {
    thermalWidth: '80mm',   // ticket caisse
    paperFormat:  'A4',     // factures et rapports
  },

} as const;
