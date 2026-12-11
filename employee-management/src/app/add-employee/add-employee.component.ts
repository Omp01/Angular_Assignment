
import { Component, EventEmitter, OnInit, OnDestroy, Output } from '@angular/core';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { Subscription } from 'rxjs';
import { Employee, EmployeeService } from '../employee.service';

@Component({
  selector: 'app-add-employee',
  templateUrl: './add-employee.component.html',
  styleUrls: ['./add-employee.component.css']
})
export class AddEmployeeComponent implements OnInit, OnDestroy {

  employeeForm!: FormGroup;
  isEditMode = false;
  editingEmployeeId: number | null = null;
  loading = false;
  message = '';
  errorMessage = '';

  @Output() employeeSaved = new EventEmitter<void>();

  private editSubscription!: Subscription;

  constructor(
    private fb: FormBuilder,
    private employeeService: EmployeeService
  ) { }

  ngOnInit(): void {
    this.employeeForm = this.fb.group({
      name: [
        '',
        [
          Validators.required,
          Validators.pattern(/^[A-Za-z ]+$/)
        ]
      ],
      salary: [
        '',
        [
          Validators.required,
          Validators.pattern(/^[0-9]+$/)
        ]
      ],
      age: [
        '',
        [
          Validators.required,
          Validators.pattern(/^[0-9]+$/),
          Validators.min(18),
          Validators.max(100)
        ]
      ]
    });

    this.editSubscription =
      this.employeeService.editEmployee$.subscribe(
        (employee: Employee | null) => {
          if (employee) {
            this.isEditMode = true;
            this.editingEmployeeId = employee.id;

            this.employeeForm.patchValue({
              name: employee.employee_name ?? employee.name ?? '',
              salary: employee.employee_salary ?? employee.salary ?? '',
              age: employee.employee_age ?? employee.age ?? ''
            });

            this.message = '';
            this.errorMessage = '';
          } else {
            this.isEditMode = false;
            this.editingEmployeeId = null;

            if (this.employeeForm) {
              this.employeeForm.reset();
            }
          }
        }
      );
  }

  get f() {
    return this.employeeForm.controls;
  }

  onSubmit(): void {
    if (this.employeeForm.invalid || this.loading) {
      this.employeeForm.markAllAsTouched();
      return;
    }

    const employee = {
      name: String(this.employeeForm.value.name).trim(),
      salary: String(this.employeeForm.value.salary),
      age: String(this.employeeForm.value.age)
    };

    this.loading = true;
    this.message = '';
    this.errorMessage = '';

    const request = this.isEditMode && this.editingEmployeeId !== null
      ? this.employeeService.updateEmployee(
          this.editingEmployeeId, employee
        )
      : this.employeeService.createEmployee(employee);

    request.subscribe({
      next: (response: any) => {
        this.loading = false;

        if (response && response.status === 'error') {
          this.errorMessage =
            response.message || 'The operation failed.';
          return;
        }

        this.message = this.isEditMode
          ? 'Employee updated successfully.'
          : 'Employee added successfully.';

        this.employeeService.clearEditEmployee();
        this.employeeForm.reset();
        this.employeeSaved.emit();
      },
      error: (error: any) => {
        this.loading = false;
        this.errorMessage =
          error.error?.message ||
          'Unable to save employee. Check the API connection.';
      }
    });
  }

  cancelEdit(): void {
    this.employeeService.clearEditEmployee();
    this.message = '';
    this.errorMessage = '';
  }

  ngOnDestroy(): void {
    if (this.editSubscription) {
      this.editSubscription.unsubscribe();
    }
  }
}
