# Angular Employee Management — Codebase & Concepts Guide

This guide explains how the **Employee Management** Angular (`~11.1.1`) application works and maps each core Angular/TypeScript concept directly to the files and lines in this codebase.

---

## 1. Codebase Overview

The project lives in `employee-management/` and is a single-page CRUD (Create, Read, Update, Delete) application for managing employee records.

### Key Files
| File | Role |
| :--- | :--- |
| `src/index.html` | Host HTML page containing `<app-root></app-root>` |
| `src/main.ts` | TypeScript bootstrap file that starts `AppModule` |
| `src/app/app.module.ts` | Root NgModule declaring components and importing `BrowserModule`, `HttpClientModule`, `ReactiveFormsModule` |
| `src/app/app.component.ts` / `.html` | Root component (`app-root`) rendering `<app-employee-homepage>` |
| `src/app/employee-homepage/employee-homepage.component.ts` / `.html` | Parent container coordinating `<app-add-employee>` and `<app-list-employee>` |
| `src/app/add-employee/add-employee.component.ts` / `.html` | Reactive form component for adding and editing employees |
| `src/app/list-employee/list-employee.component.ts` / `.html` | Table component for listing, editing, and deleting employees |
| `src/app/employee.service.ts` | Singleton service handling `localStorage` persistence, HTTP calls, and shared edit state |

### Component Tree
```text
AppComponent (<app-root>)
 └── EmployeeHomepageComponent (<app-employee-homepage>)
      ├── AddEmployeeComponent (<app-add-employee>)
      └── ListEmployeeComponent (<app-list-employee>)
```

---

## 2. Where the Entrypoint Is

An Angular application has a **build entrypoint**, an **HTML entrypoint**, and a **TypeScript bootstrap entrypoint**:

1. **Configuration (`angular.json`, lines 21–22):**
   - `"index": "src/index.html"`
   - `"main": "src/main.ts"`
2. **HTML Entrypoint (`src/index.html`, line 11):**
   - The browser loads `index.html` and looks for `<app-root></app-root>`.
3. **TypeScript Bootstrap (`src/main.ts`, line 11):**
   ```ts
   platformBrowserDynamic().bootstrapModule(AppModule)
     .catch(err => console.error(err));
   ```
   This compiles/loads `AppModule` in the browser.
4. **Root Module (`src/app/app.module.ts`, line 25):**
   - `bootstrap: [AppComponent]` tells Angular to instantiate `AppComponent` and mount it onto `<app-root>`.
5. **Root Component (`src/app/app.component.html`, line 2):**
   - Renders `<app-employee-homepage></app-employee-homepage>`, which displays the application UI.

---

## 3. What `localStorage` Is in the Code

### Concept
`window.localStorage` is a browser Web Storage API that stores **key–value pairs of strings** persistently in the user's browser. Unlike normal JavaScript variables (which reset on page refresh), data in `localStorage` survives page reloads and browser restarts. Because `localStorage` only stores strings, arrays and objects must be converted with `JSON.stringify()` when saving and `JSON.parse()` when reading.

### Where It Is in the Code
All `localStorage` logic lives in **`src/app/employee.service.ts`**:

- **Storage Key (line 22):**
  ```ts
  private storageKey = 'app_employee_records';
  ```
- **Initialization (`initLocalStorage`, lines 31–38):**
  Called in the `EmployeeService` constructor. If `'app_employee_records'` does not exist yet in `localStorage`, it initializes it with `'[]'`.
- **Reading (`getLocalEmployees`, lines 40–52):**
  Reads `localStorage.getItem(this.storageKey)` and parses the JSON string into an `Employee[]` array (returning `[]` if empty or invalid JSON).
- **Writing (`setLocalEmployees`, lines 54–58):**
  Serializes the `Employee[]` array with `JSON.stringify(employees)` and saves it via `localStorage.setItem(this.storageKey, ...)`.
- **CRUD Usage:**
  - `getEmployees()` (line 60) and `getEmployeeById()` (line 64) read directly from `localStorage`.
  - `createEmployee()` (line 69), `updateEmployee()` (line 93), and `deleteEmployee()` (line 117) update `localStorage` immediately, and also attempt an HTTP call to `https://dummy.restapiexample.com/api/v1` (falling back to the local result via `catchError` if the external API fails or rate-limits).

---

## 4. Data Communication (Parent ↔ Child & Sibling ↔ Sibling)

Angular components communicate in three ways here:

### A. Child → Parent (`@Output()` + `EventEmitter`)
Used when a child component needs to notify its parent that something happened.

- **`AddEmployeeComponent` (`src/app/add-employee/add-employee.component.ts`):**
  - Line 21: `@Output() employeeSaved = new EventEmitter<void>();`
  - Line 126: `this.employeeSaved.emit();` (fired after saving/updating an employee).
- **`ListEmployeeComponent` (`src/app/list-employee/list-employee.component.ts`):**
  - Line 17: `@Output() employeeChanged = new EventEmitter<void>();`
  - Line 98: `this.employeeChanged.emit();` (fired after deleting an employee).
- **Parent listening (`src/app/employee-homepage/employee-homepage.component.html`, lines 5–11):**
  ```html
  <app-add-employee (employeeSaved)="refreshEmployeeList()"></app-add-employee>
  <app-list-employee (employeeChanged)="refreshEmployeeList()"></app-list-employee>
  ```
  Both child events trigger `refreshEmployeeList()` on `EmployeeHomepageComponent`.

### B. Parent → Child (`@ViewChild`)
*(Note: This codebase does not use `@Input()`. Instead, the parent calls a method on the child directly using `@ViewChild`.)*

- **`EmployeeHomepageComponent` (`src/app/employee-homepage/employee-homepage.component.ts`, lines 12–19):**
  ```ts
  @ViewChild(ListEmployeeComponent)
  employeeList!: ListEmployeeComponent;

  refreshEmployeeList(): void {
    if (this.employeeList) {
      this.employeeList.loadEmployees();
    }
  }
  ```
  `@ViewChild` gives the parent a direct reference to the child `ListEmployeeComponent` instance so it can call `loadEmployees()` to refresh the table.

### C. Sibling ↔ Sibling (Shared Service + RxJS `BehaviorSubject`)
`ListEmployeeComponent` and `AddEmployeeComponent` are siblings under `EmployeeHomepageComponent`. When you click **Edit** in the list, the form in `AddEmployeeComponent` needs to populate with that employee's data:

1. `ListEmployeeComponent.editEmployee(id)` (`list-employee.component.ts`, line 64) calls `this.employeeService.setEmployeeForEdit(employee)`.
2. `EmployeeService` pushes that employee into `editEmployeeSubject` (`BehaviorSubject`).
3. `AddEmployeeComponent.ngOnInit()` (`add-employee.component.ts`, line 58) is subscribed to `this.employeeService.editEmployee$`, switches `isEditMode = true`, and fills the form using `this.employeeForm.patchValue(...)`.

---

## 5. Interpolation in the Code

### Concept
**Interpolation** (`{{ expression }}`) is Angular's one-way data binding syntax that evaluates a component property or expression and inserts the resulting text into the HTML template.

### Where It Is in the Code
- **`src/app/add-employee/add-employee.component.html`:**
  - Line 3: `<h2>{{ isEditMode ? 'Edit Employee' : 'Add Employee' }}</h2>` — dynamically changes the heading.
  - Line 61: `{{ loading ? 'Please wait...' : (isEditMode ? 'Update Employee' : 'Add Employee') }}` — dynamically changes the submit button label.
  - Line 74: `<p class="success" *ngIf="message">{{ message }}</p>` — displays success feedback.
  - Line 75: `<p class="error" *ngIf="errorMessage">{{ errorMessage }}</p>` — displays error feedback.
- **`src/app/list-employee/list-employee.component.html`:**
  - Line 8: `{{ errorMessage }}` and Line 12: `{{ actionMessage }}`
  - Lines 29, 32, 36, 40: `{{ employee.id }}`, `{{ employee.employee_name || employee.name }}`, `{{ employee.employee_age || employee.age }}`, `{{ employee.employee_salary || employee.salary }}` — renders each employee's fields inside the `*ngFor` table rows.

---

## 6. What RxJS Is and Where It Is in the Code

### Concept
**RxJS** (Reactive Extensions for JavaScript, `~6.6.0` in `package.json`) is a library for **reactive programming using `Observable` streams**. An `Observable` represents a stream of values over time (such as an HTTP response or a state change) that components can `.subscribe()` to and transform with operators like `map` and `catchError`.

### Where It Is in the Code
1. **`src/app/employee.service.ts`:**
   - **Imports (lines 3–4):** `BehaviorSubject`, `Observable`, `of` from `'rxjs'`; `catchError`, `map` from `'rxjs/operators'`.
   - **`BehaviorSubject` (lines 24–25, 128–134):**
     `editEmployeeSubject = new BehaviorSubject<Employee | null>(null)` holds the latest selected employee (or `null`) and exposes it as a read-only stream `editEmployee$ = this.editEmployeeSubject.asObservable()`. Calling `.next(...)` broadcasts updates to all subscribers.
   - **`of(...)` (lines 61, 66, 89, 113, 124):** Wraps synchronous `localStorage` data or fallback objects into an `Observable`.
   - **`.pipe(map(...), catchError(...))` (lines 87–90, 111–114, 122–125):** Transforms `HttpClient` responses and catches HTTP errors so the app falls back cleanly to its `localStorage` result.
2. **`src/app/add-employee/add-employee.component.ts`:**
   - Imports `Subscription` (line 4).
   - Subscribes to `editEmployee$` in `ngOnInit()` (line 58) and `request` in `onSubmit()` (line 110).
   - **Unsubscribes** in `ngOnDestroy()` (lines 143–147) via `this.editSubscription.unsubscribe()` to prevent memory leaks when the component is destroyed.
3. **`src/app/list-employee/list-employee.component.ts`:**
   - Subscribes to `getEmployees()` (line 29), `getEmployeeById(id)` (line 55), and `deleteEmployee(id)` (line 89).

---

## 7. Dependency Injection (DI)

### Concept
**Dependency Injection** is a design pattern where Angular creates and provides the dependencies (services/helpers) a class needs, rather than the class instantiating them itself with `new`. This keeps components decoupled and makes services easy to share and test.

### Where It Is in the Code
- **Registering Providers:**
  - `EmployeeService` (`src/app/employee.service.ts`, lines 16–18) uses `@Injectable({ providedIn: 'root' })`. This tells Angular to create **one shared singleton instance** of `EmployeeService` for the entire application.
  - `AppModule` (`src/app/app.module.ts`, lines 19–23) imports `HttpClientModule` and `ReactiveFormsModule`, which provide `HttpClient` and `FormBuilder`.
- **Injecting via Constructors:**
  - `EmployeeService` (line 27): `constructor(private http: HttpClient)`
  - `AddEmployeeComponent` (lines 25–28): `constructor(private fb: FormBuilder, private employeeService: EmployeeService)`
  - `ListEmployeeComponent` (line 19): `constructor(private employeeService: EmployeeService)`

Because `EmployeeService` is a root singleton, both `AddEmployeeComponent` and `ListEmployeeComponent` receive the **exact same instance**, allowing them to share `editEmployee$`.

---

## 8. What the `this` Keyword Does in the Code

### Concept
Inside a TypeScript/JavaScript class, `this` refers to the **current instance** of that class. It is how methods read and update that specific object's properties, call its other methods, and access injected dependencies.

### How It Works in This Codebase
1. **Constructor Parameter Shorthand:**
   Writing `constructor(private employeeService: EmployeeService)` automatically creates a property on the class instance and assigns `this.employeeService = employeeService`.
2. **Accessing Injected Services:**
   - `this.employeeService.getEmployees()` (`list-employee.component.ts`, line 29)
   - `this.fb.group(...)` (`add-employee.component.ts`, line 31)
   - `this.http.post(...)` (`employee.service.ts`, line 87)
3. **Reading/Updating Instance State:**
   - `this.loading = true;`, `this.employees = data;`, `this.isEditMode = true;`
4. **Calling Sibling Methods on the Same Class:**
   - `this.initLocalStorage();` inside `EmployeeService`'s constructor (line 28)
   - `this.loadEmployees();` inside `ListEmployeeComponent.ngOnInit()` (line 22)
5. **Why Arrow Functions (`=>`) Matter with `this`:**
   Inside `.subscribe({ next: (response) => { this.loading = false; ... } })`, using an arrow function (`=>`) preserves the outer class's `this` context. If a regular `function()` were used instead, `this` would become `undefined` (or the callback's own context) and `this.loading` would fail.
