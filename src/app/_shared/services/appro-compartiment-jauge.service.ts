import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { map } from 'rxjs/operators';
import { environment } from '../../../environments/environment';
import { ApiResponse, ApproCompartimentJauge } from '../api/models';

export interface CreateApproCompartimentJaugePayload {
  approvision_id: number;
  hydrocarbure_id: number;
  num_compartiment: number;
  valeur_jauge?: number;
  volume_reel: number;
  volume_theorique: number;
}

@Injectable({ providedIn: 'root' })
export class ApproCompartimentJaugeService {
  private readonly http = inject(HttpClient);
  private readonly base = `${environment.apiUrl}/transport/appro-compartiment-jauges`;

  private unwrap<T>(obs: Observable<ApiResponse<T>>): Observable<T> {
    return obs.pipe(map(res => { if (res.status === 0) throw Object.assign(new Error(res.message), { error: { message: res.message } }); return res.data as T; }));
  }

  list(): Observable<ApproCompartimentJauge[]> {
    return this.unwrap(this.http.get<ApiResponse<ApproCompartimentJauge[]>>(this.base));
  }

  getOne(id: number): Observable<ApproCompartimentJauge> {
    return this.unwrap(this.http.get<ApiResponse<ApproCompartimentJauge>>(`${this.base}/${id}`));
  }

  create(payload: CreateApproCompartimentJaugePayload): Observable<ApproCompartimentJauge> {
    return this.unwrap(this.http.post<ApiResponse<ApproCompartimentJauge>>(this.base, payload));
  }

  update(id: number, payload: Partial<CreateApproCompartimentJaugePayload>): Observable<ApproCompartimentJauge> {
    return this.unwrap(this.http.patch<ApiResponse<ApproCompartimentJauge>>(`${this.base}/${id}`, payload));
  }

  delete(id: number): Observable<void> {
    return this.http.delete<ApiResponse<void>>(`${this.base}/${id}`).pipe(
      map(res => { if (res.status === 0) throw Object.assign(new Error(res.message), { error: { message: res.message } }); })
    );
  }
}
