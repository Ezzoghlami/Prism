import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { TimeSlotService, TimeSlot } from '../../../../services/time-slot.service';

@Component({
  selector: 'app-establishment-time-slot-config',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink],
  templateUrl: './time-slot-config.component.html',
  styleUrl: './time-slot-config.component.css'
})
export class EstablishmentTimeSlotConfigComponent implements OnInit {
  establishmentId!: number;
  slots: TimeSlot[] = [];
  saving = false;
  successMsg = '';
  errorMsg = '';
  showRegenerateWarning = false;
  editingIndex: number | null = null;

  presets = [
    {
      name: 'Standard (2 slots)',
      description: '08:00–12:00 and 13:30–17:30',
      slots: [
        { label: 'Morning', startTime: '08:00', endTime: '12:00' },
        { label: 'Afternoon', startTime: '13:30', endTime: '17:30' }
      ]
    },
    {
      name: 'University style (3 slots)',
      description: '08:00–10:00, 10:00–12:00, 14:00–16:00',
      slots: [
        { label: 'Morning 1', startTime: '08:00', endTime: '10:00' },
        { label: 'Morning 2', startTime: '10:00', endTime: '12:00' },
        { label: 'Afternoon', startTime: '14:00', endTime: '16:00' }
      ]
    },
    {
      name: 'Extended (4 slots)',
      description: '08:00–10:00, 10:00–12:00, 13:00–15:00, 15:00–17:00',
      slots: [
        { label: 'Morning 1', startTime: '08:00', endTime: '10:00' },
        { label: 'Morning 2', startTime: '10:00', endTime: '12:00' },
        { label: 'Afternoon 1', startTime: '13:00', endTime: '15:00' },
        { label: 'Afternoon 2', startTime: '15:00', endTime: '17:00' }
      ]
    },
    {
      name: 'Long morning (2 slots)',
      description: '09:00–12:00 and 13:30–16:45',
      slots: [
        { label: 'Morning', startTime: '09:00', endTime: '12:00' },
        { label: 'Afternoon', startTime: '13:30', endTime: '16:45' }
      ]
    }
  ];

  constructor(
    private service: TimeSlotService,
    private route: ActivatedRoute
  ) {}

  ngOnInit() {
    this.establishmentId = Number(this.route.snapshot.paramMap.get('id'));
    this.service.getByEstablishment(this.establishmentId).subscribe({
      next: data => {
        this.slots = data.map(s => ({
          ...s,
          startTime: this.normalizeTime(s.startTime),
          endTime: this.normalizeTime(s.endTime)
        }));
      },
      error: () => (this.errorMsg = 'Failed to load time slots.')
    });
  }

  private normalizeTime(time: unknown): string {
    if (!time && time !== 0) return '';
    if (typeof time === 'string') {
      return time.slice(0, 5);
    }
    if (Array.isArray(time)) {
      const h = (time[0] ?? 0).toString().padStart(2, '0');
      const m = (time[1] ?? 0).toString().padStart(2, '0');
      return `${h}:${m}`;
    }
    if (typeof time === 'object' && time !== null) {
      const o = time as { hour?: number; minute?: number };
      const h = (o.hour ?? 0).toString().padStart(2, '0');
      const m = (o.minute ?? 0).toString().padStart(2, '0');
      return `${h}:${m}`;
    }
    return String(time);
  }

  addSlot() {
    this.slots.push({
      label: 'Slot ' + (this.slots.length + 1),
      startTime: '08:00',
      endTime: '10:00'
    });
  }

  removeSlot(index: number) {
    this.slots.splice(index, 1);
  }

  applyPreset(preset: { slots: { label: string; startTime: string; endTime: string }[] }) {
    this.slots = preset.slots.map(s => ({ ...s }));
  }

  loadPreset() {
    this.applyPreset(this.presets[0]);
  }

  save() {
    if (this.slots.length === 0) {
      this.errorMsg = 'Please add at least one time slot.';
      return;
    }

    for (const slot of this.slots) {
      if (!slot.startTime || !slot.endTime) {
        this.errorMsg = 'All slots must have a start and end time.';
        return;
      }
      if (slot.startTime >= slot.endTime) {
        this.errorMsg = `Slot "${slot.label}": end time must be after start time.`;
        return;
      }
    }

    this.saving = true;
    this.errorMsg = '';
    this.showRegenerateWarning = false;

    const payload = this.slots.map(s => ({
      ...s,
      startTime: s.startTime + ':00',
      endTime: s.endTime + ':00'
    }));

    this.service.saveSlots(this.establishmentId, payload).subscribe({
      next: () => {
        this.saving = false;
        this.successMsg = 'Schedule configuration saved successfully!';
        this.showRegenerateWarning = true;
      },
      error: err => {
        this.saving = false;
        this.errorMsg = err.error?.message || 'Failed to save configuration.';
      }
    });
  }

  slotDuration(slot: TimeSlot): string {
    if (!slot.startTime || !slot.endTime) return '';
    const startStr = this.normalizeTime(slot.startTime);
    const endStr = this.normalizeTime(slot.endTime);
    if (!startStr || !endStr) return '';
    const [sh, sm] = startStr.split(':').map(Number);
    const [eh, em] = endStr.split(':').map(Number);
    const mins = eh * 60 + em - (sh * 60 + sm);
    if (mins <= 0) return '';
    const h = Math.floor(mins / 60);
    const m = mins % 60;
    return h > 0 ? `${h}h${m > 0 ? m + 'min' : ''}` : `${m}min`;
  }

  formatTime(time: unknown): string {
    return this.normalizeTime(time);
  }
}
