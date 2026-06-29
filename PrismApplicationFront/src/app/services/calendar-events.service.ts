import { Injectable } from '@angular/core';
import { TimetableSlot, Course } from './timetable.service';

export interface CalendarEvent {
  id?: string;
  title: string;
  start: string;
  end: string;
  backgroundColor?: string;
  borderColor?: string;
  textColor?: string;
  extendedProps?: {
    courseId: number;
    courseName?: string;
    teacherId: number;
    teacherName?: string;
    room: string;
    sessionType: string;
    className?: string;
    classId?: number;
    slotDate?: string;
    sessionCategory?: string;
  };
}

@Injectable({ providedIn: 'root' })
export class CalendarEventsService {
  slotsToEvents(slots: TimetableSlot[], courses: Course[] = []): CalendarEvent[] {
    return slots
      .filter(s => s.slotDate)
      .map(s => {
        const foundCourse = courses.find(c => c.id === s.courseId);
        const cName = foundCourse ? foundCourse.name : 'Course ' + s.courseId;
        return {
          id: String(s.id),
          title: this.buildTitle(s, cName),
          start: `${s.slotDate}T${s.startTime}`,
          end: `${s.slotDate}T${s.endTime}`,
          backgroundColor: this.sessionColor(s),
          borderColor: s.sessionCategory === 'RATTRAPAGE' ? '#f59e0b' : this.sessionBorder(s.sessionType),
          textColor: s.sessionCategory === 'RATTRAPAGE' ? '#92400e' : this.sessionTextColor(s.sessionType),
          extendedProps: {
            courseId: s.courseId,
            courseName: cName,
            teacherId: s.teacher?.id || s.teacherId,
            teacherName: s.teacher ? `${s.teacher.prenom} ${s.teacher.nom}` : `Teacher ${s.teacherId}`,
            room: s.room?.name || '—',
            sessionType: s.sessionType,
            sessionCategory: s.sessionCategory,
            className: s.timetable?.schoolClass?.name,
            classId: s.timetable?.schoolClass?.id,
            slotDate: s.slotDate
          }
        };
      });
  }

  private buildTitle(s: TimetableSlot, courseName: string): string {
    const parts = [courseName];
    if (s.room?.name) parts.push(s.room.name);
    if (s.sessionCategory === 'RATTRAPAGE') parts.push('🔄 RATTRAPAGE');
    else if (s.sessionType) parts.push(s.sessionType);
    return parts.join(' · ');
  }

  private sessionColor(s: TimetableSlot): string {
    if (s.sessionCategory === 'RATTRAPAGE') return '#fef3c7';
    const map: Record<string, string> = {
      LECTURE: '#dbeafe',
      TD: '#dcfce7',
      TP: '#fef9c3',
      EXAM: '#fee2e2',
      OTHER: '#f3f4f6'
    };
    return map[s.sessionType] || '#f3f4f6';
  }

  private sessionBorder(type: string): string {
    const map: Record<string, string> = {
      LECTURE: '#3b82f6',
      TD: '#22c55e',
      TP: '#eab308',
      EXAM: '#ef4444',
      OTHER: '#9ca3af'
    };
    return map[type] || '#9ca3af';
  }

  private sessionTextColor(type: string): string {
    const map: Record<string, string> = {
      LECTURE: '#1e40af',
      TD: '#166534',
      TP: '#854d0e',
      EXAM: '#991b1b',
      OTHER: '#374151'
    };
    return map[type] || '#374151';
  }
}
