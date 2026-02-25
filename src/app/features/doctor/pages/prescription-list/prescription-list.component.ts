import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { TableModule } from 'primeng/table';
import { ButtonModule } from 'primeng/button';
import { CardModule } from 'primeng/card';
import { PatientService } from '../../../patient/services/patient.service';
import { ClinicalService } from '../../services/clinical.service';
import { OpdService } from '../../../receptionist/services/opd.service';
import { PrescriptionExportService } from '../../services/prescription-export.service';
import { Patient } from '../../../../core/models/patient.model';
import { VitalsService } from '../../../nursing/services/vitals.service';
import { UserService } from '../../../admin/services/user.service';
import { AppUser } from '../../../../core/models/user.model';
import { UserRole } from '../../../../core/models/enums/user-role.enum';
import { combineLatest, map, take } from 'rxjs';
import { TooltipModule } from 'primeng/tooltip';

@Component({
  selector: 'app-prescription-list',
  standalone: true,
  imports: [CommonModule, TableModule, ButtonModule, CardModule, TooltipModule],
  template: `
    <div class="p-4">
      <p-card header="E-Prescriptions" subheader="View and download patient prescriptions">
        <p-table [value]="enrichedPrescriptions" [rows]="10" [paginator]="true" styleClass="p-datatable-sm">
          <ng-template pTemplate="header">
            <tr>
              <th>Date</th>
              <th>Patient/Appt ID</th>
              <th>Patient Name</th>
              <th>Medicines</th>
              <th style="width: 100px">Action</th>
            </tr>
          </ng-template>
          <ng-template pTemplate="body" let-p>
            <tr>
              <td>{{ p.date | date: 'shortDate' }}</td>
              <td>{{ p.appointmentId || p.patientId }}</td>
              <td>{{ p.patientName }}</td>
              <td>
                <span *ngFor="let med of p.medicines; let last = last">
                  {{ med.medicineName }}{{ !last ? ', ' : '' }}
                </span>
              </td>
              <td>
                <button
                  pButton
                  icon="pi pi-download"
                  class="p-button-rounded p-button-text"
                  (click)="downloadPrescription(p)"
                  pTooltip="Download PDF"
                ></button>
              </td>
            </tr>
          </ng-template>
          <ng-template pTemplate="emptymessage">
            <tr>
              <td colspan="5" class="text-center p-4 text-600">No prescriptions found.</td>
            </tr>
          </ng-template>
        </p-table>
      </p-card>
    </div>
  `,
})
export class PrescriptionListComponent implements OnInit {
  enrichedPrescriptions: any[] = [];

  constructor(
    private clinicalService: ClinicalService,
    private patientService: PatientService,
    private userService: UserService,
    private opdService: OpdService,
    private vitalsService: VitalsService,
    private exportService: PrescriptionExportService,
  ) { }

  ngOnInit() {
    combineLatest([
      this.clinicalService.prescriptions$,
      this.patientService.patients$,
      this.userService.users$,
      this.opdService.tokens$,
    ])
      .pipe(
        map(([prescriptions, patients, users, tokens]: [any[], Patient[], AppUser[], any[]]) => {
          const uniquePrescriptions = new Map<string, any>();

          prescriptions.forEach(p => {
            // Content-aware deduplication key (Case insensitive meds, stable date)
            const medsKey = (p.medicines || []).map((m: any) => (m.medicineName || '').trim().toLowerCase()).sort().join('|');
            const dateObj = new Date(p.date);
            const dateStr = dateObj.toDateString();
            const dateKey = `${dateObj.getFullYear()}-${dateObj.getMonth()}-${dateObj.getDate()}`;
            const dedupeKey = `${p.patientId}-${dateKey}-${medsKey}`;

            if (!uniquePrescriptions.has(dedupeKey)) {
              let patient = (patients || []).find(pat => pat.id === p.patientId);

              // Backfill appointmentId from tokens if missing
              let appointmentId = p.appointmentId;
              if (!appointmentId) {
                const token = (tokens || []).find(t =>
                  t.patientId === p.patientId &&
                  new Date(t.createdAt).toDateString() === dateStr
                );
                appointmentId = token?.appointmentId;
              }

              // Fallback for Portal Users
              if (!patient) {
                const user = (users || []).find(u => u.id === p.patientId && u.role === UserRole.PATIENT);
                if (user) {
                  patient = {
                    id: user.id.trim(),
                    fullName: user.fullName,
                    phone: user.phone || 'Portal User',
                    age: user.age,
                    gender: user.gender as any,
                    email: user.email,
                    createdAt: user.createdAt,
                    updatedAt: user.updatedAt,
                  } as any;
                }
              }

              uniquePrescriptions.set(dedupeKey, {
                ...p,
                appointmentId: appointmentId || null,
                patientName: patient ? patient.fullName : 'Unknown Patient',
                patientObj: patient,
              });
            }
          });

          return Array.from(uniquePrescriptions.values())
            .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
        }),
      )
      .subscribe(enriched => {
        this.enrichedPrescriptions = enriched;
      });
  }

  downloadPrescription(p: any) {
    const patient =
      p.patientObj ||
      ({
        id: p.patientId,
        fullName: 'Unknown Patient',
        phone: 'N/A',
        age: 0,
        gender: undefined,
        createdAt: new Date(),
        updatedAt: new Date(),
      } as any);

    const vitals =
      this.vitalsService
        .getVitalsByPatient(p.patientId)
        .find(v => new Date(v.recordedAt).toDateString() === new Date(p.date).toDateString()) || null;

    const note = this.clinicalService.getNotesByVisit(p.visitId)[0] || null;

    this.exportService.generatePrescriptionPDF(p, patient as Patient, vitals, note);
  }
}
