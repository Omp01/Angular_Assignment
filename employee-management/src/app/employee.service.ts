import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { BehaviorSubject, Observable, of } from 'rxjs';
import { catchError, map } from 'rxjs/operators';

export interface Employee {
  id: number;
  employee_name?: string;
  employee_salary?: number | string;
  employee_age?: number | string;
  name?: string;
  salary?: number | string;
  age?: number | string;
}

@Injectable({
  providedIn: 'root'
})
export class EmployeeService {

  private baseUrl = 'https://dummy.restapiexample.com/api/v1';
  private storageKey = 'app_employee_records';

  private editEmployeeSubject = new BehaviorSubject<Employee | null>(null);
  editEmployee$ = this.editEmployeeSubject.asObservable();

  constructor(private http: HttpClient) {
    this.initLocalStorage();
  }

  private initLocalStorage(): void {
    if (typeof window !== 'undefined' && window.localStorage) {
      const stored = localStorage.getItem(this.storageKey);
      if (!stored) {
        localStorage.setItem(this.storageKey, JSON.stringify([]));
      }
    }
  }

  private getLocalEmployees(): Employee[] {
    if (typeof window !== 'undefined' && window.localStorage) {
      const stored = localStorage.getItem(this.storageKey);
      if (stored) {
        try {
          return JSON.parse(stored);
        } catch (e) {
          return [];
        }
      }
    }
    return [];
  }

  private setLocalEmployees(employees: Employee[]): void {
    if (typeof window !== 'undefined' && window.localStorage) {
      localStorage.setItem(this.storageKey, JSON.stringify(employees));
    }
  }

  getEmployees(): Observable<any> {
    return of({ status: 'success', data: this.getLocalEmployees() });
  }

  getEmployeeById(id: number): Observable<any> {
    const found = this.getLocalEmployees().find(e => e.id === Number(id));
    return of({ status: 'success', data: found });
  }

  createEmployee(employee: { name: string; salary: string; age: string }): Observable<any> {
    const currentList = this.getLocalEmployees();
    const maxId = currentList.reduce((max, e) => (e.id > max ? e.id : max), 0);
    const newId = maxId + 1;

    const newEmp: Employee = {
      id: newId,
      name: employee.name,
      salary: employee.salary,
      age: employee.age,
      employee_name: employee.name,
      employee_salary: employee.salary,
      employee_age: employee.age
    };

    // Prepend newly added employee so it appears right at the top of the list
    this.setLocalEmployees([newEmp, ...currentList]);

    return this.http.post<any>(`${this.baseUrl}/create`, employee).pipe(
      map((response) => response || { status: 'success', data: newEmp }),
      catchError(() => of({ status: 'success', data: newEmp }))
    );
  }

  updateEmployee(id: number, employee: { name: string; salary: string; age: string }): Observable<any> {
    const currentList = this.getLocalEmployees();
    const updatedList = currentList.map(e => {
      if (e.id === Number(id)) {
        return {
          ...e,
          name: employee.name,
          salary: employee.salary,
          age: employee.age,
          employee_name: employee.name,
          employee_salary: employee.salary,
          employee_age: employee.age
        };
      }
      return e;
    });
    this.setLocalEmployees(updatedList);

    return this.http.put<any>(`${this.baseUrl}/update/${id}`, employee).pipe(
      map((response) => response || { status: 'success', data: employee }),
      catchError(() => of({ status: 'success', data: employee }))
    );
  }

  deleteEmployee(id: number): Observable<any> {
    const currentList = this.getLocalEmployees();
    const filtered = currentList.filter(e => e.id !== Number(id));
    this.setLocalEmployees(filtered);

    return this.http.delete<any>(`${this.baseUrl}/delete/${id}`).pipe(
      map((response) => response || { status: 'success', message: 'deleted' }),
      catchError(() => of({ status: 'success', message: 'deleted' }))
    );
  }

  setEmployeeForEdit(employee: Employee): void {
    this.editEmployeeSubject.next(employee);
  }

  clearEditEmployee(): void {
    this.editEmployeeSubject.next(null);
  }
}
