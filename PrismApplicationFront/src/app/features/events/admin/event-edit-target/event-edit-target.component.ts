import { Component, OnInit } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { EventService } from '../../../../services/event.service';
import { EventTargetService } from '../../../../services/event-target.service';

@Component({
  selector: 'app-event-edit-target',
  templateUrl: './event-edit-target.component.html',
})
export class EventEditTargetComponent implements OnInit {
  eventId!: number;
  
  departments: any[] = [];
  courses: any[] = [];
  levels: string[] = [];
  
  selectedDepartmentId: number | null = null;
  selectedCourseIds: number[] = [];
  selectedLevelNames: string[] = [];
  
  isSaving: boolean = false;
  successMessage: string = '';
  errorMessage: string = '';

  constructor(
    private route: ActivatedRoute,
    private router: Router,
    private eventService: EventService,
    private eventTargetService: EventTargetService
  ) {}

  ngOnInit(): void {
    this.eventId = Number(this.route.snapshot.paramMap.get('id'));
    if (!this.eventId) {
      this.router.navigate(['/admin/events']);
      return;
    }
    this.loadData();
  }

  loadData(): void {
    this.eventService.getEventById(this.eventId).subscribe((event: any) => {
      if (event.establishmentId) {
        this.loadEstablishmentData(event.establishmentId);
      }
    });
  }

  private loadEstablishmentData(estId: number): void {
    this.eventTargetService.getDepartmentsByEstablishment(estId).subscribe((depts: any[]) => {
      this.departments = depts;
      // After departments are loaded, load the existing target record
      this.loadTargetingAndInvitations();
    });
    this.eventTargetService.getCoursesByEstablishment(estId).subscribe((courses: any[]) => {
      this.courses = courses;
    });
  }

  private loadTargetingAndInvitations(): void {
    this.eventTargetService.getTargetByEvent(this.eventId).subscribe({
      next: (target: any) => {
        if (target) {
          // 1. Recover Department & Levels
          if (target.departmentName && this.departments.length > 0) {
            const dept = this.departments.find(d => d.name === target.departmentName);
            if (dept) {
              this.selectedDepartmentId = dept.id;
              this.onDepartmentChange();
            }
          }
          this.selectedLevelNames = target.levels || [];

          // 2. Recover Courses (Smart Mapping: Backend sends Names, we need IDs)
          if (target.courseNames && target.courseNames.length > 0) {
            // Wait a small bit for courses to be loaded if they are still in flight
            const interval = setInterval(() => {
              if (this.courses.length > 0) {
                 this.selectedCourseIds = this.courses
                   .filter(c => target.courseNames.includes(c.name))
                   .map(c => c.id);
                 clearInterval(interval);
              }
            }, 100);
            setTimeout(() => clearInterval(interval), 3000); // safety timeout
          }
        }
      },
      error: () => {} // target might not exist yet
    });
  }

  onDepartmentChange(): void {
    if (!this.selectedDepartmentId) {
      this.levels = [];
      return;
    }
    this.eventTargetService.getAvailableLevels(this.selectedDepartmentId).subscribe((lvls: any[]) => {
      this.levels = lvls;
    });
  }

  toggleLevel(lvl: string): void {
    const idx = this.selectedLevelNames.indexOf(lvl);
    if (idx > -1) this.selectedLevelNames.splice(idx, 1);
    else this.selectedLevelNames.push(lvl);
  }

  toggleCourse(courseId: number): void {
    const idx = this.selectedCourseIds.indexOf(courseId);
    if (idx > -1) this.selectedCourseIds.splice(idx, 1);
    else this.selectedCourseIds.push(courseId);
  }

  get canGeneratePreview(): boolean {
    return (this.selectedDepartmentId !== null && this.selectedLevelNames.length > 0) || 
           this.selectedCourseIds.length > 0;
  }

  generatePreview(): void {
    this.isSaving = true;
    
    const payload = {
      eventId: this.eventId,
      departmentId: this.selectedDepartmentId || undefined,
      levels: this.selectedLevelNames.length > 0 ? this.selectedLevelNames : undefined,
      courseIds: this.selectedCourseIds.length > 0 ? this.selectedCourseIds : undefined,
      roleInEvent: 'PARTICIPANT'
    };

    this.eventTargetService.previewTargets(payload).subscribe({
      next: () => {
        this.isSaving = false;
        this.router.navigate(['/admin/events/edit', this.eventId, 'invitations']);
      },
      error: (err: any) => {
        this.isSaving = false;
        const msg = err.error?.message || err.error || 'Failed to generate targeting rules.';
        this.errorMessage = `Targeting Error: ${msg}`;
        window.scrollTo({ top: 0, behavior: 'smooth' });
        console.error(err);
      }
    });
  }

  goBack(): void {
     this.router.navigate(['/admin/events/edit', this.eventId]);
  }
}
