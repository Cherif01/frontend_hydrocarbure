import { Injectable } from '@angular/core';
import { environment } from '../../../environments/environment';

const { adminAuthKey: STORAGE_KEY, } = environment.storage;
const { code: DEMO_CODE, ttlMs: TTL_MS, cipherKey: CIPHER_KEY, salt: SALT } = environment.adminAuth;

@Injectable({ providedIn: 'root' })
export class AdminAuthService {

  isAuthorized(): boolean {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return false;
    const data = this.decrypt(raw);
    if (!data) return false;
    return Date.now() - data.ts < TTL_MS;
  }

  authorize(code: string): boolean {
    if (code !== DEMO_CODE) return false;
    localStorage.setItem(STORAGE_KEY, this.encrypt(code));
    return true;
  }

  revoke(): void {
    localStorage.removeItem(STORAGE_KEY);
  }

  private encrypt(text: string): string {
    const payload = JSON.stringify({ code: text, ts: Date.now(), salt: SALT });
    const xored = Array.from(payload)
      .map((c, i) => String.fromCharCode(c.charCodeAt(0) ^ CIPHER_KEY.charCodeAt(i % CIPHER_KEY.length)))
      .join('');
    return btoa(xored);
  }

  private decrypt(encoded: string): { code: string; ts: number } | null {
    try {
      const xored = atob(encoded);
      const payload = Array.from(xored)
        .map((c, i) => String.fromCharCode(c.charCodeAt(0) ^ CIPHER_KEY.charCodeAt(i % CIPHER_KEY.length)))
        .join('');
      const data = JSON.parse(payload);
      if (data.salt !== SALT) return null;
      return { code: data.code, ts: data.ts };
    } catch {
      return null;
    }
  }
}
