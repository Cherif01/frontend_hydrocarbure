import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { map } from 'rxjs/operators';
import { environment } from '../../../environments/environment';
import { ApiResponse, CiterneDocument } from '../api/models';

export interface CreateCiterneDocumentPayload {
  citerne_id: number;
  type_document: string;
  numero_document: string;
  date_emission?: string;
  date_expiration?: string;
}

@Injectable({ providedIn: 'root' })
export class CiterneDocumentService {
  private readonly http = inject(HttpClient);
  private readonly base = `${environment.apiUrl}/transport/citerne-documents`;

  private unwrap<T>(obs: Observable<ApiResponse<T>>): Observable<T> {
    return obs.pipe(map(res => { if (res.status === 0) throw Object.assign(new Error(res.message), { error: { message: res.message } }); return res.data as T; }));
  }

  list(): Observable<CiterneDocument[]> {
    return this.unwrap(this.http.get<ApiResponse<CiterneDocument[]>>(this.base));
  }

  getOne(id: number): Observable<CiterneDocument> {
    return this.unwrap(this.http.get<ApiResponse<CiterneDocument>>(`${this.base}/${id}`));
  }

  create(payload: CreateCiterneDocumentPayload): Observable<CiterneDocument> {
    return this.unwrap(this.http.post<ApiResponse<CiterneDocument>>(this.base, payload));
  }

  createWithFile(formData: FormData): Observable<CiterneDocument> {
    return this.unwrap(this.http.post<ApiResponse<CiterneDocument>>(this.base, formData));
  }

  update(id: number, payload: Partial<CreateCiterneDocumentPayload>): Observable<CiterneDocument> {
    return this.unwrap(this.http.patch<ApiResponse<CiterneDocument>>(`${this.base}/${id}`, payload));
  }

  delete(id: number): Observable<void> {
    return this.http.delete<ApiResponse<void>>(`${this.base}/${id}`).pipe(
      map(res => { if (res.status === 0) throw Object.assign(new Error(res.message), { error: { message: res.message } }); })
    );
  }
}
