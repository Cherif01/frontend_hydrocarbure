import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { map } from 'rxjs/operators';
import { environment } from '../../../environments/environment';
import { ApiResponse, Employee, CreateEmployeePayload } from '../api/models';

@Injectable({ providedIn: 'root' })
export class EmployeeService {
  private readonly http = inject(HttpClient);
  private readonly base = `${environment.apiUrl}/rh/employees`;

  private unwrap<T>(obs: Observable<ApiResponse<T>>): Observable<T> {
    return obs.pipe(map(res => { if (res.status === 0) throw Object.assign(new Error(res.message), { error: { message: res.message } }); return res.data as T; }));
  }

  list(): Observable<Employee[]> {
    return this.unwrap(this.http.get<ApiResponse<Employee[]>>(this.base));
  }

  getOne(id: number): Observable<Employee> {
    return this.unwrap(this.http.get<ApiResponse<Employee>>(`${this.base}/${id}`));
  }

  create(payload: CreateEmployeePayload): Observable<Employee> {
    return this.unwrap(this.http.post<ApiResponse<Employee>>(this.base, payload));
  }

  update(id: number, payload: Partial<CreateEmployeePayload>): Observable<Employee> {
    return this.unwrap(this.http.patch<ApiResponse<Employee>>(`${this.base}/${id}`, payload));
  }

  delete(id: number): Observable<void> {
    return this.http.delete<ApiResponse<void>>(`${this.base}/${id}`).pipe(
      map(res => { if (res.status === 0) throw Object.assign(new Error(res.message), { error: { message: res.message } }); })
    );
  }
}
