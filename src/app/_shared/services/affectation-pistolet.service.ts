import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { map } from 'rxjs/operators';
import { environment } from '../../../environments/environment';
import { ApiResponse, AffectationPistolet, CreateAffectationPistoletPayload, CloseAffectationPistoletPayload } from '../api/models';

@Injectable({ providedIn: 'root' })
export class AffectationPistoletService {
  private readonly http = inject(HttpClient);
  private readonly base = `${environment.apiUrl}/gestions/affectation-pistolets`;

  private unwrap<T>(obs: Observable<ApiResponse<T>>): Observable<T> {
    return obs.pipe(map(res => { if (res.status === 0) throw Object.assign(new Error(res.message), { error: { message: res.message } }); return res.data as T; }));
  }

  list(): Observable<AffectationPistolet[]> {
    return this.unwrap(this.http.get<ApiResponse<AffectationPistolet[]>>(this.base));
  }

  getOne(id: number): Observable<AffectationPistolet> {
    return this.unwrap(this.http.get<ApiResponse<AffectationPistolet>>(`${this.base}/${id}`));
  }

  create(payload: CreateAffectationPistoletPayload): Observable<AffectationPistolet> {
    return this.unwrap(this.http.post<ApiResponse<AffectationPistolet>>(this.base, payload));
  }

  close(id: number, payload: CloseAffectationPistoletPayload): Observable<AffectationPistolet> {
    return this.unwrap(this.http.patch<ApiResponse<AffectationPistolet>>(`${this.base}/${id}`, payload));
  }

  delete(id: number): Observable<void> {
    return this.http.delete<ApiResponse<void>>(`${this.base}/${id}`).pipe(
      map(res => { if (res.status === 0) throw Object.assign(new Error(res.message), { error: { message: res.message } }); })
    );
  }
}
