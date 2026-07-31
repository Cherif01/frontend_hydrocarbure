import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { map } from 'rxjs/operators';
import { environment } from '../../../environments/environment';
import { ApiResponse, Client, CreateClientPayload } from '../api/models';

@Injectable({ providedIn: 'root' })
export class ClientService {
  private readonly http = inject(HttpClient);
  private readonly base = `${environment.apiUrl}/gestions/clients`;

  private unwrap<T>(obs: Observable<ApiResponse<T>>): Observable<T> {
    return obs.pipe(map(res => { if (res.status === 0) throw Object.assign(new Error(res.message), { error: { message: res.message } }); return res.data as T; }));
  }

  list(): Observable<Client[]> {
    return this.unwrap(this.http.get<ApiResponse<Client[]>>(this.base));
  }

  getOne(id: number): Observable<Client> {
    return this.unwrap(this.http.get<ApiResponse<Client>>(`${this.base}/${id}`));
  }

  create(payload: CreateClientPayload): Observable<Client> {
    return this.unwrap(this.http.post<ApiResponse<Client>>(this.base, payload));
  }

  update(id: number, payload: Partial<CreateClientPayload>): Observable<Client> {
    return this.unwrap(this.http.put<ApiResponse<Client>>(`${this.base}/${id}`, payload));
  }

  delete(id: number): Observable<void> {
    return this.http.delete<ApiResponse<void>>(`${this.base}/${id}`).pipe(
      map(res => { if (res.status === 0) throw Object.assign(new Error(res.message), { error: { message: res.message } }); })
    );
  }
}
