import { Injectable } from '@angular/core';
import { ClinicalNote, Prescription } from '../../../core/models/clinical.model';
import { DataSyncService } from '../../../core/services/data-sync.service';

@Injectable({
  providedIn: 'root',
})
export class ClinicalRepository {
  private readonly NOTES_KEY = 'clinical_notes';
  private readonly PRESCRIPTIONS_KEY = 'prescriptions';

  constructor(private readonly dataSync: DataSyncService) { }

  // Clinical Notes
  public getNotes(): ClinicalNote[] {
    return this.dataSync.getItem<ClinicalNote[]>(this.NOTES_KEY, []);
  }

  public saveNotes(notes: ClinicalNote[]): void {
    this.dataSync.setItem(this.NOTES_KEY, notes);
  }

  public getNotesByPatient(patientId: string): ClinicalNote[] {
    return this.getNotes().filter(n => n.patientId === patientId);
  }

  // Prescriptions
  public getPrescriptions(): Prescription[] {
    return this.dataSync.getItem<Prescription[]>(this.PRESCRIPTIONS_KEY, []);
  }

  public savePrescriptions(prescriptions: Prescription[]): void {
    this.dataSync.setItem(this.PRESCRIPTIONS_KEY, prescriptions);
  }

  public getPrescriptionsByPatient(patientId: string): Prescription[] {
    return this.getPrescriptions().filter(p => p.patientId === patientId);
  }

  public addPrescription(prescription: Prescription): void {
    const list = this.getPrescriptions();

    // Check if this prescription already exists (prevent double submit from slow UI or errors)
    const exists = list.some(p =>
      p.visitId === prescription.visitId &&
      p.patientId === prescription.patientId &&
      Math.abs(new Date(p.createdAt).getTime() - new Date(prescription.createdAt).getTime()) < 5000
    );

    if (exists) return;

    list.push(prescription);
    this.savePrescriptions(list);
  }

  public deduplicatePrescriptions(): void {
    const list = this.getPrescriptions();
    const unique = new Map<string, Prescription>();

    list.forEach(p => {
      const medsKey = (p.medicines || []).map(m => m.medicineName.trim().toLowerCase()).sort().join('|');
      const dateKey = new Date(p.date).toISOString().split('T')[0];
      const key = `${p.patientId}-${dateKey}-${medsKey}`;

      if (!unique.has(key)) {
        unique.set(key, p);
      }
    });

    if (unique.size !== list.length) {
      this.savePrescriptions(Array.from(unique.values()));
    }
  }

  public addNote(note: ClinicalNote): void {
    const list = this.getNotes();
    list.push(note);
    this.saveNotes(list);
  }
}
