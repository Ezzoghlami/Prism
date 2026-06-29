import { Pipe, PipeTransform } from '@angular/core';

/** Returns a valid Date or null so Angular's DatePipe does not throw (NG02100). */
@Pipe({ name: 'safeDate' })
export class SafeDatePipe implements PipeTransform {
  transform(value: unknown): Date | null {
    if (value == null || value === '') {
      return null;
    }
    if (value instanceof Date) {
      return Number.isNaN(value.getTime()) ? null : value;
    }
    if (Array.isArray(value)) {
      const [y, m, d, h = 0, min = 0, sec = 0] = value.map(Number);
      const dt = new Date(y, m - 1, d, h, min, sec);
      return Number.isNaN(dt.getTime()) ? null : dt;
    }
    const d = new Date(value as string | number);
    return Number.isNaN(d.getTime()) ? null : d;
  }
}
