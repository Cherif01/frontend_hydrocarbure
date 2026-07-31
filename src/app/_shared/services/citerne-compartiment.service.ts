import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { map } from 'rxjs/operators';
import { environment } from '../../../environments/environment';
import { ApiResponse, CiterneCompartiment } from '../api/models';

export interface CreateCiterneCompartimentPayload {
  citerne_id: number;
  hydrocarbure_id: number;
  numero_compartiment: number;
  capacite_litres: number;
}

@Injectable({ providedIn: 'root' })
export class CiterneCompartimentService {
  private readonly http = inject(HttpClient);
  private readonly base = `${environment.apiUrl}/transport/citerne-compartiments`;

  private unwrap<T>(obs: Observable<ApiResponse<T>>): Observable<T> {
    return obs.pipe(map(res => { if (res.status === 0) throw Object.assign(new Error(res.message), { error: { message: res.message } }); return res.data as T; }));
  }

  list(): Observable<CiterneCompartiment[]> {
    return this.unwrap(this.http.get<ApiResponse<CiterneCompartiment[]>>(this.base));
  }

  getOne(id: number): Observable<CiterneCompartiment> {
    return this.unwrap(this.http.get<ApiResponse<CiterneCompartiment>>(`${this.base}/${id}`));
  }

  create(payload: CreateCiterneCompartimentPayload): Observable<CiterneCompartiment> {
    return this.unwrap(this.http.post<ApiResponse<CiterneCompartiment>>(this.base, payload));
  }

  update(id: number, payload: Partial<CreateCiterneCompartimentPayload>): Observable<CiterneCompartiment> {
    return this.unwrap(this.http.patch<ApiResponse<CiterneCompartiment>>(`${this.base}/${id}`, payload));
  }

  delete(id: number): Observable<void> {
    return this.http.delete<ApiResponse<void>>(`${this.base}/${id}`).pipe(
      map(res => { if (res.status === 0) throw Object.assign(new Error(res.message), { error: { message: res.message } }); })
    );
  }
}
