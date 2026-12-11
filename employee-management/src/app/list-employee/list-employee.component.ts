
import { Component, EventEmitter, OnInit, Output } from '@angular/core';
import { Employee, EmployeeService } from '../employee.service';

@Component({
  selector: 'app-list-employee',
  templateUrl: './list-employee.component.html',
  styleUrls: ['./list-employee.component.css']
})
export class ListEmployeeComponent implements OnInit {

  employees: Employee[] = [];
  loading = false;
  errorMessage = '';
  actionMessage = '';

  @Output() employeeChanged = new EventEmitter<void>();

  constructor(private employeeService: EmployeeService) { }

  ngOnInit(): void {
    this.loadEmployees();
  }

  loadEmployees(): void {
    this.loading = true;
    this.errorMessage = '';

    this.employeeService.getEmployees().subscribe({
      next: (response: any) => {
        this.loading = false;

        const data = response?.data ?? response;

        if (Array.isArray(data)) {
          this.employees = data;
        } else {
          this.employees = [];
          this.errorMessage = 'The API returned an unexpected employee list.';
        }
      },
      error: (error: any) => {
        this.loading = false;
        this.errorMessage =
          error.error?.message ||
          'Unable to load employees. Check the API connection.';
      }
    });
  }

  editEmployee(id: number): void {
    this.actionMessage = '';
    this.errorMessage = '';

    this.employeeService.getEmployeeById(id).subscribe({
      next: (response: any) => {
        const employee = response?.data ?? response;

        if (!employee || employee.id == null) {
          this.errorMessage = 'Employee details were not found.';
          return;
        }

        this.employeeService.setEmployeeForEdit(employee);

        // Scroll to the form so the user can edit it.
        window.scrollTo({ top: 0, behavior: 'smooth' });
      },
      error: (error: any) => {
        this.errorMessage =
          error.error?.message ||
          'Unable to fetch employee details.';
      }
    });
  }

  deleteEmployee(id: number): void {
    const confirmed = window.confirm(
      'Are you sure you want to delete this employee?'
    );

    if (!confirmed) {
      return;
    }

    this.actionMessage = '';
    this.errorMessage = '';

    this.employeeService.deleteEmployee(id).subscribe({
      next: (response: any) => {
        if (response?.status === 'error') {
          this.errorMessage =
            response.message || 'Unable to delete employee.';
          return;
        }

        this.actionMessage = 'Employee deleted successfully.';
        this.employeeChanged.emit();
      },
      error: (error: any) => {
        this.errorMessage =
          error.error?.message ||
          'Unable to delete employee.';
      }
    });
  }
}
