
import { Component, ViewChild } from '@angular/core';
import { ListEmployeeComponent } from '../list-employee/list-employee.component';

@Component({
  selector: 'app-employee-homepage',
  templateUrl: './employee-homepage.component.html',
  styleUrls: ['./employee-homepage.component.css']
})
export class EmployeeHomepageComponent {

  @ViewChild(ListEmployeeComponent)
  employeeList!: ListEmployeeComponent;

  refreshEmployeeList(): void {
    if (this.employeeList) {
      this.employeeList.loadEmployees();
    }
  }
}
