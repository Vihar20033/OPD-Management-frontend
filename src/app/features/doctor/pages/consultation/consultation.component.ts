import { Component, OnInit, OnDestroy, ChangeDetectorRef, ChangeDetectionStrategy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule, ReactiveFormsModule, FormBuilder, FormGroup, Validators, FormArray } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { CardModule } from 'primeng/card';
import { ButtonModule } from 'primeng/button';
import { InputTextModule } from 'primeng/inputtext';
import { InputTextareaModule } from 'primeng/inputtextarea';
import { DropdownModule } from 'primeng/dropdown';
import { TableModule } from 'primeng/table';
import { ToastModule } from 'primeng/toast';
import { BadgeModule } from 'primeng/badge';
import { AutoCompleteModule } from 'primeng/autocomplete';
import { DialogModule } from 'primeng/dialog';
import { InputNumberModule } from 'primeng/inputnumber';
import { TagModule } from 'primeng/tag';
import { MessageService } from 'primeng/api';
import { ClinicalService } from '../../services/clinical.service';
import { VitalsService } from '../../../nursing/services/vitals.service';
import { PatientService } from '../../../patient/services/patient.service';
import { OpdService } from '../../../receptionist/services/opd.service';
import { AuthService } from '../../../auth/services/auth.service';
import { PrescriptionExportService } from '../../services/prescription-export.service';
import { Patient } from '../../../../core/models/patient.model';
import { Vitals as OpdVitals } from '../../../../core/models/vitals.model';
import { Subject, takeUntil, map, BehaviorSubject, Observable, finalize } from 'rxjs';
import { TIMING_OPTIONS, ROUTE_OPTIONS, ICD_SUGGESTIONS } from '../../../../core/constants/clinical.constants';

@Component({
  selector: 'app-consultation',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    ReactiveFormsModule,
    CardModule,
    ButtonModule,
    InputTextModule,
    InputTextareaModule,
    DropdownModule,
    TableModule,
    ToastModule,
    BadgeModule,
    AutoCompleteModule,
    DialogModule,
    InputNumberModule,
    TagModule,
  ],
  providers: [MessageService],
  templateUrl: './consultation.component.html',
  styleUrls: ['./consultation.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ConsultationComponent implements OnInit, OnDestroy {
  private readonly destroy$ = new Subject<void>();
  public consultationForm!: FormGroup;
  public tokenId: string | null = null;
  public appointmentId: string | null = null;
  public patient: Patient | null = null;
  public vitals: OpdVitals | null = null;
  public isLoading: boolean = true;
  public displayVitalsDialog: boolean = false;
  public readonly timingOptions = TIMING_OPTIONS;
  public readonly routeOptions = ROUTE_OPTIONS;
  public readonly icdSuggestions = ICD_SUGGESTIONS;

  filteredIcdSuggestions: any[] = [];

  searchIcd(event: any) {
    this.filteredIcdSuggestions = this.icdSuggestions.filter(icd =>
      icd.label.toLowerCase().includes(event.query.toLowerCase()),
    );
  }

  vitalsForm!: FormGroup;

  constructor(
    private fb: FormBuilder,
    private route: ActivatedRoute,
    private router: Router,
    private clinicalService: ClinicalService,
    private vitalsService: VitalsService,
    private patientService: PatientService,
    private opdService: OpdService,
    private authService: AuthService,
    private prescriptionExportService: PrescriptionExportService,
    private messageService: MessageService,
    private cdr: ChangeDetectorRef,
  ) {
    this.initForms();
  }

  private initForms() {
    this.consultationForm = this.fb.group({
      complaints: ['', Validators.required],
      history: [''],
      examination: [''],
      diagnosis: ['', Validators.required],
      plan: ['', Validators.required],
      medicines: this.fb.array([], Validators.required),
    });

    this.vitalsForm = this.fb.group({
      temperature: [null],
      pulse: [null],
      systolic: [null],
      diastolic: [null],
      spo2: [null],
      weight: [null],
      respiratoryRate: [null],
    });
  }

  openVitalsDialog() {
    if (this.vitals) {
      this.vitalsForm.patchValue({
        temperature: this.vitals.temperature,
        pulse: this.vitals.pulse,
        systolic: this.vitals.bloodPressure?.systolic,
        diastolic: this.vitals.bloodPressure?.diastolic,
        spo2: this.vitals.spo2,
        weight: this.vitals.weight,
        respiratoryRate: this.vitals.respiratoryRate,
      });
    }
    this.displayVitalsDialog = true;
  }

  saveVitals() {
    if (!this.patient) return;
    const doctorId = this.authService.currentUserValue?.id || 'SYSTEM';
    const val = this.vitalsForm.value;
    const newVitals: OpdVitals = {
      id: crypto.randomUUID(),
      patientId: this.patient.id,
      recordedBy: doctorId,
      recordedAt: new Date(),
      temperature: val.temperature,
      pulse: val.pulse,
      bloodPressure: { systolic: val.systolic, diastolic: val.diastolic },
      spo2: val.spo2,
      weight: val.weight,
      respiratoryRate: val.respiratoryRate,
      bmi: val.weight ? Number((val.weight / 2.5).toFixed(1)) : 0, // Simplified BMI mock
      createdAt: new Date(),
      updatedAt: new Date(),
    };
    this.vitalsService.recordVitals(newVitals);
    this.vitals = newVitals;
    this.displayVitalsDialog = false;
    this.messageService.add({
      severity: 'success',
      summary: 'Vitals Synced',
      detail: 'Clinical vitals updated successfully',
    });
  }

  ngOnInit() {
    this.route.paramMap.pipe(takeUntil(this.destroy$)).subscribe(params => {
      this.tokenId = params.get('tokenId');
      if (this.tokenId) {
        this.loadPatientAndToken();
      }
    });

    if (this.medicines.length === 0) {
      this.addMedicine();
    }
  }

  private loadPatientAndToken() {
    if (!this.tokenId) return;

    // Try getting patientId from query or token directly
    const patientIdFromQuery = this.route.snapshot.queryParamMap.get('patientId');

    this.opdService.tokens$
      .pipe(
        takeUntil(this.destroy$),
        map(tokens => tokens.find(t => t.id === this.tokenId)),
      )
      .subscribe(token => {
        const patientId = patientIdFromQuery || token?.patientId;
        this.appointmentId = token?.appointmentId || null;

        if (patientId && (!this.patient || this.patient.id !== patientId)) {
          this.loadPatientData(patientId);
        }
      });
  }

  private loadPatientData(patientId: string) {
    this.isLoading = true;
    this.patientService
      .getPatientById(patientId)
      .pipe(takeUntil(this.destroy$))
      .subscribe(p => {
        if (p) {
          this.patient = p;
          // Reactive Vitals Lookup
          this.vitalsService.vitals$
            .pipe(
              takeUntil(this.destroy$),
              map(vList => vList.filter(v => v.patientId === p.id)),
            )
            .subscribe(vFiltered => {
              this.vitals = vFiltered.pop() || null;
              this.cdr.markForCheck();
              this.cdr.detectChanges();
            });
          this.isLoading = false;
        }
        this.cdr.markForCheck();
        this.cdr.detectChanges();
      });

    // Safety timeout to stop loading if not found
    setTimeout(() => {
      if (!this.patient) {
        this.isLoading = false;
        this.cdr.markForCheck();
      }
    }, 3000);
  }

  ngOnDestroy() {
    this.destroy$.next();
    this.destroy$.complete();
  }

  get medicines() {
    return this.consultationForm.get('medicines') as FormArray;
  }

  addMedicine() {
    const medicineForm = this.fb.group({
      medicineName: ['', Validators.required],
      dosage: ['', Validators.required],
      frequency: ['1-0-1', Validators.required],
      duration: ['5 days', Validators.required],
      timing: ['WITH_FOOD', Validators.required],
      route: ['ORAL', Validators.required],
      totalQuantity: [10, [Validators.required, Validators.min(1)]],
    });
    this.medicines.push(medicineForm);
    this.cdr.markForCheck();
  }

  removeMedicine(index: number) {
    this.medicines.removeAt(index);
    this.cdr.markForCheck();
  }

  onSubmit() {
    if (this.isLoading) return;

    const doctorId = this.authService.currentUserValue?.id || 'SYSTEM';

    if (this.consultationForm.valid && this.tokenId && this.patient) {
      this.isLoading = true;
      const formValue = this.consultationForm.value;
      const visitId = crypto.randomUUID();

      const diagnosisStr = this.stringifyDiagnosis(formValue.diagnosis);

      // Record Clinical Note
      this.clinicalService.recordClinicalNote({
        patientId: this.patient.id,
        doctorId: doctorId,
        visitId: visitId,
        date: new Date(),
        complaints: formValue.complaints.split(',').map((c: string) => c.trim()),
        history: formValue.history,
        examination: formValue.examination,
        diagnosis: diagnosisStr,
        plan: formValue.plan,
      });

      // Record Prescription
      if (formValue.medicines.length > 0) {
        this.clinicalService.recordPrescription({
          patientId: this.patient.id,
          doctorId: doctorId,
          visitId: visitId,
          date: new Date(),
          medicines: formValue.medicines,
          instructions: formValue.plan,
          appointmentId: this.appointmentId || undefined,
          doctorName: this.authService.currentUserValue?.fullName,
          department: (this.authService.currentUserValue as any)?.department,
        });
      }

      // Complete OPD Token
      this.opdService.completeVisit(this.tokenId, diagnosisStr, formValue.plan).subscribe({
        next: () => {
          // Generate PDF
          if (formValue.medicines.length > 0) {
            const prescription = {
              patientId: this.patient!.id,
              doctorId: doctorId,
              visitId: visitId,
              date: new Date(),
              medicines: formValue.medicines,
              instructions: formValue.plan,
            } as any;

            const note = {
              patientId: this.patient!.id,
              doctorId: doctorId,
              visitId: visitId,
              date: new Date(),
              complaints: formValue.complaints.split(',').map((c: string) => c.trim()),
              diagnosis: diagnosisStr,
            } as any;

            this.prescriptionExportService.generatePrescriptionPDF(prescription, this.patient!, this.vitals, note);
          }

          this.messageService.add({
            severity: 'success',
            summary: 'Success',
            detail: 'Consultation completed and Prescription generated',
          });
          setTimeout(() => this.router.navigate(['/doctor/queue']), 1500);
        },
        error: err => {
          this.messageService.add({
            severity: 'error',
            summary: 'Error',
            detail: 'Failed to complete consultation: ' + err.message,
          });
        },
      });
    }
  }
  public toggleAiCopilot(): void {
    // Feature removed
  }

  private stringifyDiagnosis(diagnosis: any): string {
    if (!diagnosis) return 'N/A';
    if (typeof diagnosis === 'string') return diagnosis;
    if (typeof diagnosis === 'object' && diagnosis.value) return diagnosis.value;
    return typeof diagnosis === 'object' ? (diagnosis.label || JSON.stringify(diagnosis)) : String(diagnosis);
  }

  public onCancel(): void {
    this.router.navigate(['/doctor/queue']);
  }
}
