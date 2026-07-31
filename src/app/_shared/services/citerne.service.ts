import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { map } from 'rxjs/operators';
import { environment } from '../../../environments/environment';
import { ApiResponse, Citerne } from '../api/models';

export interface CreateCiternePayload {
  immatriculation: string;
  type_citerne: string;
  marque?: string;
  modele?: string;
  statut: string;
  etat: string;
  annee_fabrication?: number;
  capacite_nominale_litres: number;
  capacite_utile_litres?: number;
  is_active?: boolean;
}

@Injectable({ providedIn: 'root' })
export class CiterneService {
  private readonly http = inject(HttpClient);
  private readonly base = `${environment.apiUrl}/transport/citernes`;

  private unwrap<T>(obs: Observable<ApiResponse<T>>): Observable<T> {
    return obs.pipe(map(res => { if (res.status === 0) throw Object.assign(new Error(res.message), { error: { message: res.message } }); return res.data as T; }));
  }

  list(): Observable<Citerne[]> {
    return this.unwrap(this.http.get<ApiResponse<Citerne[]>>(this.base));
  }

  getOne(id: number): Observable<Citerne> {
    return this.unwrap(this.http.get<ApiResponse<Citerne>>(`${this.base}/${id}`));
  }

  create(payload: CreateCiternePayload): Observable<Citerne> {
    return this.unwrap(this.http.post<ApiResponse<Citerne>>(this.base, payload));
  }

  update(id: number, payload: Partial<CreateCiternePayload>): Observable<Citerne> {
    return this.unwrap(this.http.patch<ApiResponse<Citerne>>(`${this.base}/${id}`, payload));
  }

  delete(id: number): Observable<void> {
    return this.http.delete<ApiResponse<void>>(`${this.base}/${id}`).pipe(
      map(res => { if (res.status === 0) throw Object.assign(new Error(res.message), { error: { message: res.message } }); })
    );
  }
}
