import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { map } from 'rxjs/operators';
import { environment } from '../../../environments/environment';
import { ApiResponse, Approvision } from '../api/models';

export interface CreateApprovisionPayload {
  reference: string;
  station_id: number;
  affectation_citerne_id: number;
  date_approvision: string;
  total_litre_theorique: number;
  total_litre_reel: number;
  appro_compartiment_jauges: {
    hydrocarbure_id: number;
    num_compartiment: number;
    valeur_jauge: number | null;
    volume_reel: number;
    volume_theorique: number;
  }[];
}

@Injectable({ providedIn: 'root' })
export class ApprovisionService {
  private readonly http = inject(HttpClient);
  private readonly base = `${environment.apiUrl}/transport/approvisions`;

  private unwrap<T>(obs: Observable<ApiResponse<T>>): Observable<T> {
    return obs.pipe(map(res => { if (res.status === 0) throw Object.assign(new Error(res.message), { error: { message: res.message } }); return res.data as T; }));
  }

  list(): Observable<Approvision[]> {
    return this.unwrap(this.http.get<ApiResponse<Approvision[]>>(this.base));
  }

  getOne(id: number): Observable<Approvision> {
    return this.unwrap(this.http.get<ApiResponse<Approvision>>(`${this.base}/${id}`));
  }

  create(payload: CreateApprovisionPayload): Observable<Approvision> {
    return this.unwrap(this.http.post<ApiResponse<Approvision>>(this.base, payload));
  }

  update(id: number, payload: Partial<CreateApprovisionPayload>): Observable<Approvision> {
    return this.unwrap(this.http.patch<ApiResponse<Approvision>>(`${this.base}/${id}`, payload));
  }

  delete(id: number): Observable<void> {
    return this.http.delete<ApiResponse<void>>(`${this.base}/${id}`).pipe(
      map(res => { if (res.status === 0) throw Object.assign(new Error(res.message), { error: { message: res.message } }); })
    );
  }
}
