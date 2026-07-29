import { InjectionToken } from '@angular/core';

export interface MenuItem {
  label: string;
  icon: string;
  route: string;
  badge?: string;
  section?: string;
}

export interface AppInfo {
  name: string;
  icon: string;
  color: string;
}

export const TENANT_MENU = new InjectionToken<MenuItem[]>('TENANT_MENU');
export const APP_INFO    = new InjectionToken<AppInfo>('APP_INFO');
