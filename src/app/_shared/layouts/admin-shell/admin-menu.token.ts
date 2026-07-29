import { InjectionToken } from '@angular/core';
export { TENANT_MENU, APP_INFO } from '../tenant-shell/tenant-menu.token';
export type { MenuItem, AppInfo } from '../tenant-shell/tenant-menu.token';

export const REQUIRE_AUTH_CODE = new InjectionToken<boolean>('REQUIRE_AUTH_CODE');
