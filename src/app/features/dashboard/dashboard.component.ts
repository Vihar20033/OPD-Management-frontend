import { Component, OnInit, ChangeDetectionStrategy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { CardModule } from 'primeng/card';
import { ChartModule } from 'primeng/chart';
import { SkeletonModule } from 'primeng/skeleton';
import { ToastModule } from 'primeng/toast';
import { TableModule } from 'primeng/table';
import { TagModule } from 'primeng/tag';
import { AuthService } from '../auth/services/auth.service';
import { AnalyticsService, ChartData, StatCard } from '../../core/services/analytics.service';
import { AppointmentService } from '../receptionist/services/appointment.service';
import { User } from '../../core/models/user.model';
import { Appointment } from '../../core/models/appointment.model';
import { Observable } from 'rxjs';
import { map } from 'rxjs/operators';
import { DAILY_VISITS_CHART_OPTIONS, DEMOGRAPHIC_CHART_OPTIONS, WORKLOAD_CHART_OPTIONS } from '../../core/constants/dashboard.constants';

interface ChartOptions {
  maintainAspectRatio?: boolean;
  aspectRatio?: number;
  cutout?: string;
  plugins?: Record<string, unknown>;
  scales?: Record<string, unknown>;
}

@Component({
  // Consultant Dashboard View
  selector: 'app-dashboard',
  standalone: true,
  imports: [CommonModule, CardModule, ChartModule, SkeletonModule, ToastModule, TableModule, TagModule],
  templateUrl: './dashboard.component.html',
  styleUrls: ['./dashboard.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class DashboardComponent implements OnInit {
  public readonly currentUser$: Observable<User | null>;
  public readonly chartData$: Observable<ChartData>;
  public readonly demographicData$: Observable<ChartData>;
  public readonly workloadData$: Observable<ChartData>;
  public readonly insightStats$: Observable<StatCard[]>;
  public readonly recentAppointments$: Observable<Appointment[]>;

  public chartOptions: ChartOptions | null = null;
  public demographicOptions: ChartOptions | null = null;
  public workloadOptions: ChartOptions | null = null;

  constructor(
    private readonly authService: AuthService,
    private readonly analyticsService: AnalyticsService,
    private readonly appointmentService: AppointmentService,
  ) {
    this.currentUser$ = this.authService.currentUser$;
    this.chartData$ = this.analyticsService.getDailyVisits();
    this.demographicData$ = this.analyticsService.getDepartmentDistribution();
    this.workloadData$ = this.analyticsService.getWorkloadStats();
    this.insightStats$ = this.analyticsService.getDashboardStats();

    this.recentAppointments$ = this.appointmentService.appointments$.pipe(
      map((appointments: Appointment[]) => {
        return [...appointments]
          .sort((a, b) => {
            const dateA = new Date(a.createdAt || a.appointmentDate).getTime();
            const dateB = new Date(b.createdAt || b.appointmentDate).getTime();
            return dateB - dateA;
          })
          .slice(0, 10);
      }),
    );
  }

  ngOnInit(): void {
    this.initChartOptions();
  }

  private initChartOptions(): void {
    this.chartOptions = DAILY_VISITS_CHART_OPTIONS;
    this.demographicOptions = DEMOGRAPHIC_CHART_OPTIONS;
    this.workloadOptions = WORKLOAD_CHART_OPTIONS;
  }

  public getStatusSeverity(status: string): 'success' | 'info' | 'warning' | 'danger' {
    switch (status) {
      case 'SCHEDULED':
        return 'info';
      case 'CHECKED_IN':
        return 'warning';
      case 'COMPLETED':
        return 'success';
      case 'CANCELLED':
        return 'danger';
      default:
        return 'warning';
    }
  }

  public getDemographicValue(index: number, demographics: ChartData): number {
    const dataset = demographics.datasets[0];
    if (!dataset || !dataset.data) return 0;
    return dataset.data[index] || 0;
  }

  public getDemographicColor(index: number, demographics: ChartData): string {
    const dataset = demographics.datasets[0];
    if (!dataset || !dataset.backgroundColor) return '#000';

    if (Array.isArray(dataset.backgroundColor)) {
      return dataset.backgroundColor[index] || '#000';
    }

    return dataset.backgroundColor;
  }
}
