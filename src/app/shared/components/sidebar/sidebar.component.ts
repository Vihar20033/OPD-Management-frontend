import {
  Component,
  Input,
  Output,
  EventEmitter,
  OnInit,
  ChangeDetectionStrategy,
  OnChanges,
  SimpleChanges,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, RouterModule } from '@angular/router';
import { UserRole } from '../../../core/models/user.model';
import { TooltipModule } from 'primeng/tooltip';
import { AuthService } from '../../../features/auth/services/auth.service';
import { ButtonModule } from 'primeng/button';
import { RippleModule } from 'primeng/ripple';

interface MenuItem {
  label: string;
  icon: string;
  route: string;
  roles: UserRole[];
  group?: 'Overview' | 'Clinical' | 'Operations' | 'Admin' | 'Patient Services';
}

@Component({
  selector: 'app-sidebar',
  standalone: true,
  imports: [CommonModule, RouterModule, TooltipModule, ButtonModule, RippleModule],
  templateUrl: './sidebar.component.html',
  styleUrls: ['./sidebar.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SidebarComponent implements OnInit, OnChanges {
  @Input() public isCollapsed = false;
  @Input() public isMobile = false;
  @Input() public isMobileOpen = false;
  @Input() public userRole: string | null = null;
  @Output() public closeSidebar = new EventEmitter<void>();

  private readonly menuItems: MenuItem[] = [

    // ─── SHARED ────────────────────────────────────────────────────────
    {
      label: 'Dashboard',
      icon: 'pi pi-th-large',
      route: '/dashboard',
      roles: [UserRole.ADMIN, UserRole.DOCTOR, UserRole.RECEPTIONIST],
      group: 'Overview',
    },

    // ─── DOCTOR ────────────────────────────────────────────────────────
    {
      label: 'OPD Queue',
      icon: 'pi pi-list',
      route: '/doctor/queue',
      roles: [UserRole.DOCTOR],
      group: 'Clinical',
    },
    {
      label: 'My Appointments',
      icon: 'pi pi-calendar',
      route: '/doctor/appointments',
      roles: [UserRole.DOCTOR],
      group: 'Clinical',
    },
    {
      label: 'E-Prescriptions',
      icon: 'pi pi-file-edit',
      route: '/doctor/prescriptions',
      roles: [UserRole.DOCTOR],
      group: 'Clinical',
    },

    // ─── RECEPTIONIST ─────────────────────────────────────────────────
    {
      label: 'New Patient',
      icon: 'pi pi-user-plus',
      route: '/patient/register',
      roles: [UserRole.RECEPTIONIST],
      group: 'Overview',
    },
    {
      label: 'OPD Check-in',
      icon: 'pi pi-check-circle',
      route: '/receptionist/checkin',
      roles: [UserRole.RECEPTIONIST],
      group: 'Overview',
    },
    {
      label: 'Patient Records',
      icon: 'pi pi-users',
      route: '/receptionist/patients',
      roles: [UserRole.RECEPTIONIST],
      group: 'Operations',
    },
    {
      label: 'Appointments',
      icon: 'pi pi-calendar-plus',
      route: '/receptionist/appointments',
      roles: [UserRole.RECEPTIONIST],
      group: 'Operations',
    },
    {
      label: 'Vitals Station',
      icon: 'pi pi-heart',
      route: '/receptionist/vitals',
      roles: [UserRole.RECEPTIONIST],
      group: 'Clinical',
    },
    {
      label: 'Billing & Invoices',
      icon: 'pi pi-receipt',
      route: '/receptionist/billing',
      roles: [UserRole.RECEPTIONIST],
      group: 'Operations',
    },
    {
      label: 'E-Prescriptions',
      icon: 'pi pi-file-edit',
      route: '/receptionist/prescriptions',
      roles: [UserRole.RECEPTIONIST],
      group: 'Clinical',
    },

    // ─── ADMIN ────────────────────────────────────────────────────────
    {
      label: 'Admin Insights',
      icon: 'pi pi-chart-line',
      route: '/admin/dashboard',
      roles: [UserRole.ADMIN],
      group: 'Admin',
    },
    {
      label: 'Patient Management',
      icon: 'pi pi-user-edit',
      route: '/admin/patients',
      roles: [UserRole.ADMIN],
      group: 'Admin',
    },
    {
      label: 'System Users',
      icon: 'pi pi-shield',
      route: '/admin/users',
      roles: [UserRole.ADMIN],
      group: 'Admin',
    },
    {
      label: 'Billing & Invoices',
      icon: 'pi pi-receipt',
      route: '/receptionist/billing',
      roles: [UserRole.ADMIN],
      group: 'Operations',
    },

    // ─── PATIENT PORTAL ───────────────────────────────────────────────
    {
      label: 'Patient Portal',
      icon: 'pi pi-id-card',
      route: '/patient-portal',
      roles: [UserRole.PATIENT],
      group: 'Patient Services',
    },
    {
      label: 'Book Appointment',
      icon: 'pi pi-calendar-plus',
      route: '/patient-portal/book',
      roles: [UserRole.PATIENT],
      group: 'Patient Services',
    },
    {
      label: 'My Appointments',
      icon: 'pi pi-history',
      route: '/patient-portal/appointments',
      roles: [UserRole.PATIENT],
      group: 'Patient Services',
    },
    {
      label: 'Medical Bills',
      icon: 'pi pi-wallet',
      route: '/patient-portal/bills',
      roles: [UserRole.PATIENT],
      group: 'Patient Services',
    },
    {
      label: 'My Prescriptions',
      icon: 'pi pi-file-pdf',
      route: '/patient-portal/prescriptions',
      roles: [UserRole.PATIENT],
      group: 'Patient Services',
    },
  ];

  public get groups() {
    return ['Overview', 'Clinical', 'Operations', 'Admin', 'Patient Services'] as const;
  }

  public getItemsByGroup(group: string) {
    return this.filteredMenu.filter(item => item.group === group);
  }

  public filteredMenu: MenuItem[] = [];

  constructor(
    private readonly authService: AuthService,
    private readonly router: Router,
  ) { }

  public ngOnInit(): void {
    this.filterMenu();
  }

  public ngOnChanges(changes: SimpleChanges): void {
    if (changes['userRole']) {
      this.filterMenu();
    }
  }

  private filterMenu(): void {
    if (!this.userRole) {
      this.filteredMenu = [];
      return;
    }
    this.filteredMenu = this.menuItems.filter((item: MenuItem) => item.roles.includes(this.userRole as UserRole));
  }

  public logout(): void {
    this.authService.logout();
    this.router.navigate(['/auth/login']);
  }
}
