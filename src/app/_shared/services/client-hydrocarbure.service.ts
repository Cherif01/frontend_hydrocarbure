import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { map } from 'rxjs/operators';
import { environment } from '../../../environments/environment';
import { ApiResponse, ClientHydrocarbureItem } from '../api/models';

export interface CreateClientHydrocarburePayload {
  client_id: number;
  hydrocarbure_id: number;
  max_litre?: number;
  prix?: number;
  is_active?: boolean;
}

@Injectable({ providedIn: 'root' })
export class ClientHydrocarbureService {
  private readonly http = inject(HttpClient);
  private readonly base = `${environment.apiUrl}/gestions/client-hydrocarbures`;

  private unwrap<T>(obs: Observable<ApiResponse<T>>): Observable<T> {
    return obs.pipe(map(res => { if (res.status === 0) throw Object.assign(new Error(res.message), { error: { message: res.message } }); return res.data as T; }));
  }

  list(): Observable<ClientHydrocarbureItem[]> {
    return this.unwrap(this.http.get<ApiResponse<ClientHydrocarbureItem[]>>(this.base));
  }

  getOne(id: number): Observable<ClientHydrocarbureItem> {
    return this.unwrap(this.http.get<ApiResponse<ClientHydrocarbureItem>>(`${this.base}/${id}`));
  }

  create(payload: CreateClientHydrocarburePayload): Observable<ClientHydrocarbureItem> {
    return this.unwrap(this.http.post<ApiResponse<ClientHydrocarbureItem>>(this.base, payload));
  }

  update(id: number, payload: Partial<CreateClientHydrocarburePayload>): Observable<ClientHydrocarbureItem> {
    return this.unwrap(this.http.patch<ApiResponse<ClientHydrocarbureItem>>(`${this.base}/${id}`, payload));
  }

  delete(id: number): Observable<void> {
    return this.http.delete<ApiResponse<void>>(`${this.base}/${id}`).pipe(
      map(res => { if (res.status === 0) throw Object.assign(new Error(res.message), { error: { message: res.message } }); })
    );
  }
}
