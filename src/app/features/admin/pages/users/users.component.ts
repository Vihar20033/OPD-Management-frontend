import { Component, ChangeDetectionStrategy, ViewChild } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule, ReactiveFormsModule, FormBuilder, FormGroup, Validators } from '@angular/forms';
import { CardModule } from 'primeng/card';
import { TableModule, Table } from 'primeng/table';
import { ButtonModule } from 'primeng/button';
import { InputTextModule } from 'primeng/inputtext';
import { DropdownModule } from 'primeng/dropdown';
import { DialogModule } from 'primeng/dialog';
import { TagModule } from 'primeng/tag';
import { ToastModule } from 'primeng/toast';
import { AvatarModule } from 'primeng/avatar';
import { ConfirmDialogModule } from 'primeng/confirmdialog';
import { MessageService, ConfirmationService } from 'primeng/api';
import { AppUser, Department } from '../../../../core/models/user.model';
import { UserRole } from '../../../../core/models/enums/user-role.enum';
import { UserStatus } from '../../../../core/models/enums/user-status.enum';
import { UserService } from '../../services/user.service';
import { Observable } from 'rxjs';
import { USER_ROLE_OPTIONS, USER_STATUS_OPTIONS } from '../../../../core/constants/user.constants';

@Component({
  selector: 'app-super-admin-users',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    ReactiveFormsModule,
    CardModule,
    TableModule,
    ButtonModule,
    InputTextModule,
    DropdownModule,
    DialogModule,
    TagModule,
    ToastModule,
    AvatarModule,
    ConfirmDialogModule,
  ],
  providers: [MessageService, ConfirmationService],
  templateUrl: './users.component.html',
  styleUrls: ['./users.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class UsersComponent {
  @ViewChild('dt') dt!: Table;

  public displayDialog = false;
  public selectedUser: AppUser | null = null;
  public userForm: FormGroup;
  public searchValue = '';
  public selectedRole: string | null = null;
  public readonly users$: Observable<AppUser[]>;

  public readonly statusOptions = USER_STATUS_OPTIONS;
  public readonly roles = USER_ROLE_OPTIONS;

  public readonly departmentOptions = Object.values(Department).map(d => ({ label: d, value: d }));

  constructor(
    private readonly fb: FormBuilder,
    private readonly messageService: MessageService,
    private readonly confirmationService: ConfirmationService,
    private readonly userService: UserService,
  ) {
    this.users$ = this.userService.users$;

    this.userForm = this.fb.group({
      username: ['', [Validators.required, Validators.minLength(3)]],
      fullName: ['', [Validators.required, Validators.minLength(2)]],
      email: ['', [Validators.required, Validators.email]],
      role: ['', Validators.required],
      department: [''],
      status: [UserStatus.ACTIVE, Validators.required],
      password: ['password123', Validators.required],
    });
  }

  public openDialog(): void {
    this.selectedUser = null;
    this.userForm.reset({ status: UserStatus.ACTIVE, password: 'password123' });
    this.displayDialog = true;
  }

  public editUser(user: AppUser): void {
    this.selectedUser = user;
    this.userForm.patchValue(user);
    this.displayDialog = true;
  }

  public saveUser(): void {
    if (this.userForm.invalid) return;

    const userData = this.userForm.value;
    const request$ = this.selectedUser
      ? this.userService.updateUser(this.selectedUser.id, userData)
      : this.userService.addUser(userData);

    request$.subscribe(() => {
      this.messageService.add({
        severity: 'success',
        summary: this.selectedUser ? 'Updated' : 'Created',
        detail: `User ${userData.fullName} saved successfully`,
      });
      this.closeDialog();
    });
  }

  public deleteUser(user: AppUser): void {
    this.confirmationService.confirm({
      message: `Are you sure you want to delete user ${user.fullName}?`,
      header: 'Confirm Deletion',
      icon: 'pi pi-exclamation-triangle',
      accept: () => {
        this.userService.deleteUser(user.id).subscribe(() => {
          this.messageService.add({
            severity: 'success',
            summary: 'Deleted',
            detail: `User ${user.fullName} deleted successfully`,
          });
        });
      },
    });
  }

  public closeDialog(): void {
    this.displayDialog = false;
    this.selectedUser = null;
    this.userForm.reset();
  }

  public getRoleSeverity(role: UserRole): 'danger' | 'info' | 'success' | 'secondary' {
    switch (role) {
      case UserRole.ADMIN:
        return 'danger';
      case UserRole.DOCTOR:
        return 'info';
      case UserRole.RECEPTIONIST:
        return 'success';
      default:
        return 'secondary';
    }
  }

  public getStatusSeverity(status: UserStatus): 'success' | 'warning' {
    return status === UserStatus.ACTIVE ? 'success' : 'warning';
  }

  public getInitials(name: string): string {
    return name
      ? name
        .split(' ')
        .map(n => n[0])
        .join('')
        .toUpperCase()
        .substring(0, 2)
      : '??';
  }

  public filterByRole(value: string | null): void {
    this.dt.filter(value ?? '', 'role', 'equals');
  }

  public clearRoleFilter(): void {
    this.selectedRole = null;
    this.dt.filter('', 'role', 'equals');
  }
}
