import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { map } from 'rxjs/operators';
import { environment } from '../../../environments/environment';
import { ApiResponse, Post } from '../api/models';

@Injectable({ providedIn: 'root' })
export class RhPostService {
  private readonly http = inject(HttpClient);
  private readonly base = `${environment.apiUrl}/rh/posts`;

  private unwrap<T>(obs: Observable<ApiResponse<T>>): Observable<T> {
    return obs.pipe(map(res => { if (res.status === 0) throw Object.assign(new Error(res.message), { error: { message: res.message } }); return res.data as T; }));
  }

  list(): Observable<Post[]> {
    return this.unwrap(this.http.get<ApiResponse<Post[]>>(this.base));
  }

  create(payload: { libelle: string; is_active?: boolean }): Observable<Post> {
    return this.unwrap(this.http.post<ApiResponse<Post>>(this.base, payload));
  }

  update(id: number, payload: { libelle?: string; is_active?: boolean }): Observable<Post> {
    return this.unwrap(this.http.patch<ApiResponse<Post>>(`${this.base}/${id}`, payload));
  }

  delete(id: number): Observable<void> {
    return this.http.delete<ApiResponse<void>>(`${this.base}/${id}`).pipe(
      map(res => { if (res.status === 0) throw Object.assign(new Error(res.message), { error: { message: res.message } }); })
    );
  }
}
