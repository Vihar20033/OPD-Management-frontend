import {
  Component,
  OnInit,
  HostListener,
  ChangeDetectionStrategy,
  ChangeDetectorRef,
  ViewChild,
  ElementRef,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule, Router, NavigationEnd } from '@angular/router';
import { filter } from 'rxjs/operators';
import { HeaderComponent } from '../header/header.component';
import { SidebarComponent } from '../sidebar/sidebar.component';
import { AuthService } from '../../../features/auth/services/auth.service';
import { User } from '../../../core/models/user.model';

@Component({
  selector: 'app-layout',
  standalone: true,
  imports: [CommonModule, RouterModule, HeaderComponent, SidebarComponent],
  templateUrl: './layout.component.html',
  styleUrls: ['./layout.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class LayoutComponent implements OnInit {
  public isSidebarCollapsed: boolean = false;
  public isMobileOpen: boolean = false;
  public isMobile: boolean = false;
  public userRole: string | null = null;
  @ViewChild('mainContent') mainContent!: ElementRef<HTMLElement>;

  constructor(
    private readonly authService: AuthService,
    private readonly cdr: ChangeDetectorRef,
    private readonly router: Router,
  ) {}

  public ngOnInit(): void {
    this.checkMobile();
    this.authService.currentUser$.subscribe((user: User | null) => {
      if (user) {
        this.userRole = user.role;
        this.cdr.markForCheck();
      }
    });

    this.router.events.pipe(filter(event => event instanceof NavigationEnd)).subscribe(() => {
      if (this.mainContent) {
        this.mainContent.nativeElement.scrollTop = 0;
      }
    });
  }

  @HostListener('window:resize')
  onResize(): void {
    this.checkMobile();
    this.cdr.markForCheck();
  }

  private checkMobile(): void {
    this.isMobile = window.innerWidth < 768;
    if (!this.isMobile) {
      this.isMobileOpen = false;
    }
  }

  toggleSidebar(): void {
    if (this.isMobile) {
      this.isMobileOpen = !this.isMobileOpen;
    } else {
      this.isSidebarCollapsed = !this.isSidebarCollapsed;
    }
  }

  closeMobileSidebar(): void {
    this.isMobileOpen = false;
    this.cdr.markForCheck();
  }
}
