import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { map } from 'rxjs/operators';
import { environment } from '../../../environments/environment';
import { ApiResponse, AffectationCiterneDepense } from '../api/models';

export interface CreateAffectationCiterneDepensePayload {
  affectation_citerne_id: number;
  libelle: string;
  description?: string;
  montant: number;
  date_depense: string;
}

@Injectable({ providedIn: 'root' })
export class AffectationCiterneDepenseService {
  private readonly http = inject(HttpClient);
  private readonly base = `${environment.apiUrl}/transport/affectation-citerne-depenses`;

  private unwrap<T>(obs: Observable<ApiResponse<T>>): Observable<T> {
    return obs.pipe(map(res => { if (res.status === 0) throw Object.assign(new Error(res.message), { error: { message: res.message } }); return res.data as T; }));
  }

  list(): Observable<AffectationCiterneDepense[]> {
    return this.unwrap(this.http.get<ApiResponse<AffectationCiterneDepense[]>>(this.base));
  }

  getOne(id: number): Observable<AffectationCiterneDepense> {
    return this.unwrap(this.http.get<ApiResponse<AffectationCiterneDepense>>(`${this.base}/${id}`));
  }

  create(payload: CreateAffectationCiterneDepensePayload): Observable<AffectationCiterneDepense> {
    return this.unwrap(this.http.post<ApiResponse<AffectationCiterneDepense>>(this.base, payload));
  }

  createWithFile(formData: FormData): Observable<AffectationCiterneDepense> {
    return this.unwrap(this.http.post<ApiResponse<AffectationCiterneDepense>>(this.base, formData));
  }

  update(id: number, payload: Partial<CreateAffectationCiterneDepensePayload>): Observable<AffectationCiterneDepense> {
    return this.unwrap(this.http.patch<ApiResponse<AffectationCiterneDepense>>(`${this.base}/${id}`, payload));
  }

  delete(id: number): Observable<void> {
    return this.http.delete<ApiResponse<void>>(`${this.base}/${id}`).pipe(
      map(res => { if (res.status === 0) throw Object.assign(new Error(res.message), { error: { message: res.message } }); })
    );
  }
}
