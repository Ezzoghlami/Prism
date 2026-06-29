import { Component, OnInit, PLATFORM_ID, Inject } from '@angular/core';
import { FormBuilder, FormGroup, Validators, AbstractControl, ValidationErrors, ValidatorFn } from '@angular/forms';
import { Router, ActivatedRoute } from '@angular/router';
import { isPlatformBrowser } from '@angular/common';
import { EventService, Establishment, RoomSuggestionResponseDTO, RoomSuggestionDTO, EventRoomResponseDTO, WeatherSuggestionResponseDTO } from '../../../../services/event.service';
import { EventTargetService, Department, Course, InvitationTargetDTO } from '../../../../services/event-target.service';
import { Subject, forkJoin } from 'rxjs';
import { debounceTime, distinctUntilChanged } from 'rxjs/operators';

// We import the types only
import type * as L_types from 'leaflet';

@Component({
  selector: 'app-event-create',
  templateUrl: './event-create.component.html',
  styleUrls: ['./event-create.component.css']
})
export class EventCreateComponent implements OnInit {
  eventForm: FormGroup;
  establishments: Establishment[] = [];
  step = 1;
  isLoading = false;
  isSaving = false;
  newEventId: number | null = null;
  suggestions: RoomSuggestionResponseDTO | null = null;
  selectedSuggestion: RoomSuggestionDTO | null = null;
  errorMessage: string | null = null;
  successMessage: string | null = null;

  // Edit mode properties
  isEditMode = false;
  eventId: number | null = null;

  // Targeting (Step 3) properties
  departments: Department[] = [];
  levels: string[] = []; // Corrected to string[]
  courses: Course[] = [];

  selectedDepartmentId: number | null = null;
  selectedLevelNames: string[] = []; // Renamed and changed to string[]
  selectedCourseIds: number[] = [];
  defaultRole: 'HOST' | 'PARTICIPANT' = 'PARTICIPANT';

  // Preview (Step 4) properties
  studentsList: InvitationTargetDTO[] = [];
  teachersList: InvitationTargetDTO[] = [];
  activeTab: 'STUDENTS' | 'TEACHERS' = 'STUDENTS';
  searchQuery = '';

  // Map properties
  private map: any;
  private marker: any;
  locationCoords: { lat: number, lng: number } | null = null;
  isOutdoor = false;
  selectedRoomIds: number[] = [];

  // Live search subject
  private locationSearchSubject = new Subject<string>();

  weatherSuggestion: WeatherSuggestionResponseDTO | null = null;
  isCheckingWeather = false;

  constructor(
    private fb: FormBuilder,
    private eventService: EventService,
    private eventTargetService: EventTargetService,
    private router: Router,
    private route: ActivatedRoute,
    @Inject(PLATFORM_ID) private platformId: any
  ) {
    this.eventForm = this.fb.group({
      title: ['', Validators.required],
      description: [''],
      establishmentId: [null, Validators.required],
      type: ['ONSITE', Validators.required],
      eventEnvironment: ['INDOOR'],
      visibility: ['PUBLIC', Validators.required],
      isPaid: [false],
      pricePerTicket: [{ value: 0, disabled: true }],
      maxTickets: [{ value: 0, disabled: true }],
      maxHosts: [100, [Validators.required, Validators.min(0)]],
      maxParticipants: [100, [Validators.required, Validators.min(1)]],
      meetingLink: [''],
      eventDate: ['', [Validators.required, futureDateValidator()]],
      imageUrl: ['']
    });
  }

  ngOnInit(): void {
    this.setupFormListeners();
    this.checkEditMode();
    if (this.isEditMode) {
      this.loadEstablishments();
    } else {
      this.bootstrapCreateEstablishmentsAndSuggestion();
    }

    // Debounced location search
    this.locationSearchSubject.pipe(
      debounceTime(500),
      distinctUntilChanged()
    ).subscribe(query => {
      if (query && query.trim().length >= 3) {
        this.searchLocation();
      } else {
        this.locationSearchResults = [];
      }
    });
  }

  /**
   * Loads establishments; if `fromSuggestion` is present, loads the suggestion in parallel
   * so the form can be filled only after both are available (paid fields + establishment name).
   */
  private bootstrapCreateEstablishmentsAndSuggestion(): void {
    const raw = this.route.snapshot.queryParamMap.get('fromSuggestion');
    const suggestionId = raw != null && raw !== '' ? Number(raw) : NaN;
    if (!Number.isFinite(suggestionId) || suggestionId <= 0) {
      this.loadEstablishments();
      return;
    }

    this.isLoading = true;
    this.errorMessage = null;

    forkJoin({
      establishments: this.eventService.getAllEstablishments(),
      suggestion: this.eventService.getSuggestionById(suggestionId)
    }).subscribe({
      next: ({ establishments, suggestion }) => {
        this.establishments = establishments;
        this.applySuggestionToForm(suggestion);
        this.isLoading = false;
      },
      error: (err) => {
        console.error('Error loading suggestion for pre-fill', err);
        this.errorMessage =
          'Could not load the event suggestion. You can still create an event manually.';
        this.isLoading = false;
        this.loadEstablishments();
      }
    });
  }

  /** Maps API date to `datetime-local` without shifting to UTC. */
  private toDatetimeLocalInput(value: unknown): string {
    if (value == null || value === '') return '';
    const d = value instanceof Date ? value : new Date(String(value));
    if (Number.isNaN(d.getTime())) return '';
    const pad = (n: number) => String(n).padStart(2, '0');
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
  }

  private applySuggestionToForm(suggestion: Record<string, unknown>): void {
    const isPaid = !!suggestion['isPaid'];
    if (isPaid) {
      this.eventForm.get('pricePerTicket')?.enable();
      this.eventForm.get('maxTickets')?.enable();
    }

    let establishmentId = suggestion['establishmentId'] != null ? Number(suggestion['establishmentId']) : null;
    if ((establishmentId == null || Number.isNaN(establishmentId)) && suggestion['establishmentName']) {
      const name = String(suggestion['establishmentName']);
      const found = this.establishments.find((e) => e.name === name);
      if (found) establishmentId = found.id;
    }

    const type = (suggestion['type'] as string) || 'ONSITE';
    const meetingLinkCtrl = this.eventForm.get('meetingLink');
    if (type === 'ONLINE') {
      meetingLinkCtrl?.setValidators([Validators.required]);
    } else {
      meetingLinkCtrl?.clearValidators();
    }
    meetingLinkCtrl?.updateValueAndValidity();

    this.eventForm.patchValue({
      title: (suggestion['title'] as string) ?? '',
      description: (suggestion['description'] as string) ?? '',
      establishmentId,
      type,
      isPaid,
      pricePerTicket: suggestion['pricePerTicket'] != null ? Number(suggestion['pricePerTicket']) : 0,
      maxTickets: suggestion['maxTickets'] != null ? Number(suggestion['maxTickets']) : 0,
      eventDate: this.toDatetimeLocalInput(suggestion['eventDate']),
      imageUrl: (suggestion['imageUrl'] as string) ?? ''
    });

    if (!isPaid) {
      this.eventForm.get('pricePerTicket')?.disable();
      this.eventForm.get('maxTickets')?.disable();
    }

    this.successMessage =
      'Form pre-filled from the approved suggestion. Review and complete the remaining steps.';
  }

  checkEditMode(): void {
    const id = this.route.snapshot.params['id'];
    if (id) {
      this.isEditMode = true;
      this.eventId = Number(id);
      this.loadEventData(this.eventId);
    }
  }

  loadEventData(id: number): void {
    this.isLoading = true;
    this.eventService.getEventById(id).subscribe({
      next: (event) => {
        this.eventForm.patchValue({
          title: event.title,
          description: event.description,
          establishmentId: event.establishmentId,
          type: event.type,
          eventEnvironment: event.eventEnvironment,
          visibility: event.visibility,
          isPaid: event.isPaid,
          pricePerTicket: event.pricePerTicket,
          maxTickets: event.maxTickets,
          maxHosts: event.maxHosts,
          maxParticipants: event.maxParticipants,
          meetingLink: event.meetingLink,
          eventDate: event.eventDate ? new Date(event.eventDate).toISOString().slice(0, 16) : '',
          imageUrl: event.imageUrl
        });

        // Handle Location if OUTDOOR
        if (event.eventEnvironment === 'OUTDOOR' && event.location) {
          this.isOutdoor = true;
          this.selectedLocationName = event.location;
          this.locationSearchQuery = event.location;
          // Resolve saved location name to coordinates via forward geocode
          this.eventService.geocodeAddress(event.location).subscribe({
            next: (results) => {
              if (results && results.length > 0) {
                const lat = parseFloat(results[0].lat);
                const lng = parseFloat(results[0].lon);
                if (!isNaN(lat) && !isNaN(lng)) {
                  this.locationCoords = { lat, lng };
                }
              }
            },
            error: (err) => console.error('Error resolving location:', err)
          });
        }

        // If it's onsite and indoor, load assigned rooms
        // If it's onsite and indoor, load assigned rooms
        if (event.type === 'ONSITE' && event.eventEnvironment === 'INDOOR') {
          this.eventService.getAssignedRooms(id).subscribe({
            next: (response: EventRoomResponseDTO) => {
              if (response && response.assignedRooms) {
                this.selectedRoomIds = response.assignedRooms.map((r: any) => r.id);
              }
            },
            error: (err: any) => console.error('Error loading assigned rooms:', err)
          });
        }

        // If targeted, load existing invitations
        if (event.visibility === 'TARGETED') {
          this.eventTargetService.getInvitationsByEvent(id).subscribe({
            next: (invitations: any[]) => {
              // Map InvitationResponseDTO to InvitationTargetDTO
              const mapped: InvitationTargetDTO[] = invitations.map(inv => ({
                userId: inv.userId,
                userFullName: inv.userFullName,
                userEmail: '', // Not returned by invitation DTO
                userType: 'STUDENT', // Default, logic below will refine
                roleInEvent: inv.roleInEvent === 'HOST' ? 'HOST' : 'PARTICIPANT',
                description: inv.description,
                included: true
              }));

              // Categorization based on Role in Event
              this.studentsList = mapped.filter(m => m.roleInEvent === 'PARTICIPANT');
              this.teachersList = mapped.filter(m => m.roleInEvent === 'HOST');

              // Ensure userType matches for UI tabs
              this.studentsList.forEach(s => s.userType = 'STUDENT');
              this.teachersList.forEach(t => t.userType = 'TEACHER');
            },
            error: (err) => console.error('Error loading invitations:', err)
          });
        }

        this.isLoading = false;
      },
      error: (err) => {
        this.isLoading = false;
        this.errorMessage = 'Failed to load event data.';
        console.error(err);
      }
    });
  }

  loadEstablishments(): void {
    this.eventService.getAllEstablishments().subscribe({
      next: (data: Establishment[]) => this.establishments = data,
      error: (err: any) => console.error('Error loading establishments', err)
    });
  }

  setupFormListeners(): void {
    // Pricing logic
    this.eventForm.get('isPaid')?.valueChanges.subscribe(isPaid => {
      const priceCtrl = this.eventForm.get('pricePerTicket');
      const ticketsCtrl = this.eventForm.get('maxTickets');
      if (isPaid) {
        priceCtrl?.enable();
        ticketsCtrl?.enable();
      } else {
        priceCtrl?.disable();
        ticketsCtrl?.disable();
        priceCtrl?.setValue(0);
        ticketsCtrl?.setValue(0);
      }
    });

    // Visibility logic (Capacity required if TARGETED)
    this.eventForm.get('visibility')?.valueChanges.subscribe(visibility => {
      const hostsCtrl = this.eventForm.get('maxHosts');
      const participantsCtrl = this.eventForm.get('maxParticipants');
      if (visibility === 'TARGETED') {
        hostsCtrl?.setValidators([Validators.required, Validators.min(1)]);
        participantsCtrl?.setValidators([Validators.required, Validators.min(1)]);
      } else {
        // For PUBLIC events, we allow 0 hosts
        hostsCtrl?.setValidators([Validators.required, Validators.min(0)]);
        participantsCtrl?.setValidators([Validators.required, Validators.min(1)]);
      }
      hostsCtrl?.updateValueAndValidity();
      participantsCtrl?.updateValueAndValidity();
    });

    // Type logic (Meeting link required if ONLINE, Environment hidden if ONLINE)
    this.eventForm.get('type')?.valueChanges.subscribe(type => {
      const linkCtrl = this.eventForm.get('meetingLink');
      if (type === 'ONLINE') {
        linkCtrl?.setValidators([Validators.required]);
      } else {
        linkCtrl?.clearValidators();
      }
      linkCtrl?.updateValueAndValidity();
    });

    // Environment logic (Initialize map if OUTDOOR in Step 1)
    this.eventForm.get('eventEnvironment')?.valueChanges.subscribe(env => {
      this.isOutdoor = (env === 'OUTDOOR');
      if (this.isOutdoor && this.step === 1) {
        setTimeout(() => {
          this.initMap();
        }, 300);
      } else if (!this.isOutdoor && this.map) {
        this.map.remove();
        this.map = undefined;
        this.marker = undefined;
        this.weatherSuggestion = null;
      }
    });

    this.eventForm.get('eventDate')?.valueChanges.subscribe(() => {
      if (this.isOutdoor) {
        this.checkWeather();
      }
    });
  }

  isEnhancingDescription = false;

  enhanceDescription(): void {
    const currentDesc = this.eventForm.get('description')?.value;
    if (!currentDesc || currentDesc.trim() === '') return;

    this.isEnhancingDescription = true;
    this.eventService.enhanceDescription(currentDesc).subscribe({
      next: (res) => {
        if (res && res.enhanced) {
          this.eventForm.patchValue({ description: res.enhanced });
        }
        this.isEnhancingDescription = false;
      },
      error: (err) => {
        console.error('Error enhancing description:', err);
        this.isEnhancingDescription = false;
      }
    });
  }

  onSaveStep1(): void {
    if (this.eventForm.invalid) {
      this.eventForm.markAllAsTouched();
      return;
    }

    this.isSaving = true;
    this.errorMessage = null;

    // Prepare data
    const formValue = this.eventForm.getRawValue();
    const payload = {
      ...formValue,
      establishmentId: Number(formValue.establishmentId),
      location: this.isOutdoor ? this.selectedLocationName : null,
      createdById: 1 // Default admin ID for now
    };

    if (this.isEditMode && this.eventId) {
      this.eventService.updateEvent(this.eventId, payload).subscribe({
        next: (response) => {
          this.handleNextStep(response);
        },
        error: (err) => {
          this.isSaving = false;
          this.errorMessage = 'Failed to update event.';
          console.error(err);
        }
      });
    } else {
      this.eventService.createEvent(payload).subscribe({
        next: (response) => {
          this.newEventId = response.idEvent;

          // If created from a suggestion, we should technically mark it as approved
          // but calling approveSuggestion would create a second event.
          // For now, we assume the admin manually handles the suggestion status or 
          // we should have a specific 'mark as approved' endpoint.
          // Since the user wants to 'fill fields', we just create the event.

          const suggestionId = this.route.snapshot.queryParamMap.get('fromSuggestion');
          if (suggestionId) {
            // We can call approveSuggestion(suggestionId, adminId) 
            // but it creates another event. 
            // Ideally we'd have a 'suggestionService.markAsApproved(id)'
          }

          this.handleNextStep(response);
        },
        error: (err) => {
          this.isSaving = false;
          this.errorMessage = 'Failed to create event. Please check your data.';
          console.error('Error creating event', err);
        }
      });
    }
  }

  private handleNextStep(response: any): void {
    this.isSaving = false;
    const type = response.type;
    const env = response.eventEnvironment;

    if (this.isEditMode) {
      if (type === 'ONSITE' && env === 'INDOOR') {
        this.isOutdoor = false;
        this.loadRoomSuggestions(response.idEvent);
      } else {
        this.checkTargeting(response);
      }
    } else {
      // In create mode: full wizard flow
      if (type === 'ONSITE') {
        if (env === 'INDOOR') {
          this.isOutdoor = false;
          this.loadRoomSuggestions(response.idEvent);
        } else if (env === 'OUTDOOR') {
          this.isOutdoor = true;
          // Step 2 is now skipped because map is integrated in Step 1
          // We save the location as part of the event creation/update
          this.checkTargeting(response);
        } else {
          this.checkTargeting(response);
        }
      } else {
        this.checkTargeting(response);
      }
    }
  }

  private checkTargeting(response: any): void {
    if (response.visibility === 'TARGETED') {
      this.loadTargetingData(response.establishmentId);
      this.step = 3;
    } else {
      this.router.navigate(['/admin/events']);
    }
  }

  loadTargetingData(establishmentId: number): void {
    this.isLoading = true;
    this.eventTargetService.getDepartmentsByEstablishment(establishmentId).subscribe({
      next: (depts) => {
        this.departments = depts;
        // Try to load temporary targeting criteria if it exists
        const currentEventId = this.eventId || this.newEventId;
        if (currentEventId) {
          this.eventTargetService.getTargetByEvent(currentEventId).subscribe({
            next: (target) => {
              if (target) {
                // Pre-select criteria based on matching names/lists
                this.selectedLevelNames = target.levels || [];
                this.selectedCourseIds = [];

                if (target.departmentName && this.departments.length > 0) {
                  const dept = this.departments.find((d: Department) => d.name === target.departmentName);
                  if (dept) {
                    this.selectedDepartmentId = dept.id;
                    this.loadAvailableLevels(dept.id);
                  }
                }
              }
            },
            error: (err) => {
              // 404 is expected if targeting was already confirmed/sent
            }
          });
        }
        this.eventTargetService.getCoursesByEstablishment(establishmentId).subscribe({
          next: (courses) => {
            this.courses = courses;
            this.isLoading = false;
          },
          error: (err) => {
            console.error(err);
            this.isLoading = false;
          }
        });
      },
      error: (err) => {
        console.error(err);
        this.isLoading = false;
      }
    });
  }

  loadAvailableLevels(departmentId: number): void {
    this.eventTargetService.getAvailableLevels(departmentId).subscribe({
      next: (levels) => {
        this.levels = levels;
      },
      error: (err) => {
        console.error('Error fetching levels:', err);
      }
    });
  }

  onDepartmentChange(deptId: number | null): void {
    const id = Number(deptId);
    this.selectedDepartmentId = (id !== 0) ? id : null;
    this.selectedLevelNames = [];
    this.levels = [];

    if (this.selectedDepartmentId) {
      this.loadAvailableLevels(this.selectedDepartmentId);
    }
  }

  toggleLevel(levelName: string): void {
    const index = this.selectedLevelNames.indexOf(levelName);
    if (index > -1) {
      this.selectedLevelNames.splice(index, 1);
    } else {
      this.selectedLevelNames.push(levelName);
    }
  }

  toggleCourse(courseId: number): void {
    const index = this.selectedCourseIds.indexOf(courseId);
    if (index > -1) {
      this.selectedCourseIds.splice(index, 1);
    } else {
      this.selectedCourseIds.push(courseId);
    }
  }

  get canGeneratePreview(): boolean {
    const studentsSelected = this.selectedDepartmentId && this.selectedLevelNames.length > 0;
    const teachersSelected = this.selectedCourseIds.length > 0;
    return !!(studentsSelected || teachersSelected);
  }

  generatePreview(): void {
    const effectiveId = this.eventId || this.newEventId;
    if (!effectiveId) return;

    this.isSaving = true;
    const payload = {
      eventId: effectiveId,
      departmentId: this.selectedDepartmentId || undefined,
      levels: this.selectedLevelNames.length > 0 ? this.selectedLevelNames : undefined,
      courseIds: this.selectedCourseIds.length > 0 ? this.selectedCourseIds : undefined,
      roleInEvent: this.defaultRole
    };

    this.eventTargetService.previewTargets(payload).subscribe({
      next: (res) => {
        // Correctly filter and categorize students vs teachers from flat list
        const eventTitle = this.eventForm.get('title')?.value || 'the event';
        this.studentsList = res
          .filter(u => u.userType === 'STUDENT')
          .map(u => ({
            ...u,
            included: true,
            description: u.description || `Hi ${u.userFullName}, you are invited to join our event "${eventTitle}"! We look forward to seeing you there.`
          }));

        this.teachersList = res
          .filter(u => u.userType === 'TEACHER' || u.userType === 'PROFESSOR')
          .map(u => ({
            ...u,
            included: true,
            roleInEvent: 'HOST',
            description: u.description || `Hi ${u.userFullName}, we would be honored to have you as a host for "${eventTitle}". We look forward to your expertise.`
          }));

        this.isSaving = false;
        this.step = 4;
      },
      error: (err) => {
        this.isSaving = false;
        const msg = err.error?.message || err.error || 'Failed to generate preview.';
        this.errorMessage = `Targeting Error: ${msg}`;
        window.scrollTo({ top: 0, behavior: 'smooth' });
        console.error(err);
      }
    });
  }

  get filteredStudents(): InvitationTargetDTO[] {
    if (!this.searchQuery) return this.studentsList;
    const q = this.searchQuery.toLowerCase();
    return this.studentsList.filter(s =>
      s.userFullName.toLowerCase().includes(q) || s.userEmail.toLowerCase().includes(q)
    );
  }

  get filteredTeachers(): InvitationTargetDTO[] {
    if (!this.searchQuery) return this.teachersList;
    const q = this.searchQuery.toLowerCase();
    return this.teachersList.filter(t =>
      t.userFullName.toLowerCase().includes(q) || t.userEmail.toLowerCase().includes(q)
    );
  }

  toggleAll(included: boolean): void {
    const list = this.activeTab === 'STUDENTS' ? this.studentsList : this.teachersList;
    list.forEach(item => item.included = included);
  }

  resetDescriptions(): void {
    const list = this.activeTab === 'STUDENTS' ? this.studentsList : this.teachersList;
    list.forEach(item => {
      item.description = ''; // Or some default value if provided by res
    });
  }

  onIndividualDescriptionChange(item: InvitationTargetDTO): void {
    if (item.description) {
      item.included = true;
    }
  }

  get totalSelected(): number {
    return this.studentsList.filter(s => s.included).length +
      this.teachersList.filter(t => t.included).length;
  }

  get isOverCapacity(): boolean {
    const maxP = this.eventForm.get('maxParticipants')?.value || 0;
    const maxH = this.eventForm.get('maxHosts')?.value || 0;

    const selectedParticipants = this.studentsList.filter(s => s.included && s.roleInEvent === 'PARTICIPANT').length +
      this.teachersList.filter(t => t.included && t.roleInEvent === 'PARTICIPANT').length;

    const selectedHosts = this.studentsList.filter(s => s.included && s.roleInEvent === 'HOST').length +
      this.teachersList.filter(t => t.included && t.roleInEvent === 'HOST').length;

    return selectedParticipants > maxP || selectedHosts > maxH;
  }

  onCancelTargeting(): void {
    const effectiveId = this.eventId || this.newEventId;
    if (!effectiveId) return;

    this.isLoading = true;
    this.eventTargetService.cancelTargeting(effectiveId).subscribe({
      next: () => {
        this.isLoading = false;
        this.router.navigate(['/admin/events']);
      },
      error: (err) => {
        this.isLoading = false;
        this.errorMessage = 'Failed to cancel targeting.';
        console.error(err);
      }
    });
  }

  onSendInvitations(): void {
    const effectiveId = this.eventId || this.newEventId;
    if (!effectiveId) {
      console.error('No Event ID found for sending invitations');
      return;
    }

    const maxP = this.eventForm.get('maxParticipants')?.value || 0;
    const maxH = this.eventForm.get('maxHosts')?.value || 0;

    this.isSaving = true;
    const selectedStudents = this.studentsList.filter(s => s.included);
    const selectedTeachers = this.teachersList.filter(t => t.included);

    // Ensure all items have necessary fields and valid roles
    const invitations = [...selectedStudents, ...selectedTeachers].map(item => ({
      userId: item.userId,
      roleInEvent: item.roleInEvent || 'PARTICIPANT',
      description: item.description || ''
    }));

    if (invitations.length === 0) {
      this.isSaving = false;
      this.errorMessage = 'Please select at least one person to invite.';
      return;
    }

    const payload = { eventId: effectiveId, invitations };
    console.log('Sending Invitation Payload:', payload);

    this.eventTargetService.sendInvitations(payload).subscribe({
      next: () => {
        this.isSaving = false;
        this.successMessage = 'Invitations sent successfully!';
        setTimeout(() => this.router.navigate(['/admin/events']), 2000);
      },
      error: (err) => {
        this.isSaving = false;
        this.errorMessage = 'Failed to send invitations. The server returned an error.';
        if (maxP === 0 || maxH === 0) {
          this.errorMessage = 'Capacity Error: Please ensure Max Participants/Hosts are greater than 0 in Step 1.';
        }
        console.error('Send Invitations Error:', err);
      }
    });
  }

  loadRoomSuggestions(eventId: number): void {
    this.isLoading = true;
    this.eventService.suggestRooms(eventId).subscribe({
      next: (data) => {
        this.suggestions = data;
        this.isLoading = false;
        this.step = 2;
      },
      error: (err) => {
        this.isLoading = false;
        this.errorMessage = 'Failed to load room suggestions.';
        console.error('Error loading suggestions', err);
      }
    });
  }

  selectSuggestion(suggestion: RoomSuggestionDTO): void {
    this.selectedSuggestion = suggestion;
    this.selectedRoomIds = suggestion.rooms.map(r => r.id);
  }

  onAssignRooms(): void {
    const effectiveId = this.eventId || this.newEventId;

    if (this.selectedRoomIds.length === 0 || !effectiveId) return;

    this.isSaving = true;
    const roomIds = this.selectedRoomIds;

    this.eventService.assignRooms({ eventId: effectiveId, roomIds }).subscribe({
      next: () => {
        this.isSaving = false;
        this.successMessage = 'Rooms assigned successfully!';

        // After assigning rooms, check if we need targeting
        this.eventService.getEventById(effectiveId).subscribe({
          next: (ev) => {
            if (ev.visibility === 'TARGETED') {
              this.loadTargetingData(ev.establishmentId);
              this.step = 3;
            } else {
              setTimeout(() => this.router.navigate(['/admin/events']), 2000);
            }
          }
        });
      },
      error: (err) => {
        this.isSaving = false;
        this.errorMessage = 'Failed to assign rooms.';
        console.error('Error assigning rooms', err);
      }
    });
  }

  // File upload placeholder
  onFileSelected(event: any): void {
    const file: File | undefined = event?.target?.files?.[0];
    if (!file) {
      return;
    }

    // Validate selected file quickly before previewing/saving.
    if (!file.type.startsWith('image/')) {
      this.errorMessage = 'Please select a valid image file.';
      return;
    }
    const maxBytes = 5 * 1024 * 1024;
    if (file.size > maxBytes) {
      this.errorMessage = 'Image is too large. Maximum allowed size is 5MB.';
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      const result = typeof reader.result === 'string' ? reader.result : '';
      if (!result) {
        this.errorMessage = 'Unable to read selected image.';
        return;
      }
      this.errorMessage = null;
      this.eventForm.patchValue({ imageUrl: result });
      this.eventForm.get('imageUrl')?.markAsDirty();
    };
    reader.onerror = () => {
      this.errorMessage = 'Unable to read selected image.';
    };
    reader.readAsDataURL(file);
  }

  // --- Map Methods ---

  private L: any;
  locationSearchQuery: string = '';
  isSearchingLocation: boolean = false;
  locationSearchResults: any[] = [];
  selectedLocationName: string = '';

  onLocationInput(query: string): void {
    this.locationSearchSubject.next(query);
  }

  private async initMap(): Promise<void> {
    if (!isPlatformBrowser(this.platformId)) return;

    // Dynamically import Leaflet only on the browser
    this.L = await import('leaflet');
    const L = this.L;

    // Cleanup existing map if re-entering Step 2
    if (this.map) {
      this.map.remove();
      this.map = undefined;
      this.marker = undefined;
    }

    const mapElement = document.getElementById('event-map');
    if (!mapElement) {
      console.error('Map element not found!');
      return;
    }

    const center: [number, number] = this.locationCoords
      ? [this.locationCoords.lat, this.locationCoords.lng]
      : [36.8065, 10.1815];

    const map = L.map('event-map').setView(center, 13);

    this.map = map;

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap contributors'
    }).addTo(map);

    // If we have existing coordinates, add the marker immediately
    if (this.locationCoords) {
      this.marker = L.marker([this.locationCoords.lat, this.locationCoords.lng], {
        icon: L.icon({
          iconUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png',
          shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
          iconSize: [25, 41],
          iconAnchor: [12, 41]
        })
      }).addTo(map);
    }

    map.on('click', (e: any) => {
      const { lat, lng } = e.latlng;
      this.locationCoords = { lat, lng };

      if (this.marker) {
        this.marker.setLatLng(e.latlng);
      } else {
        this.marker = L.marker(e.latlng, {
          icon: L.icon({
            iconUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png',
            shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
            iconSize: [25, 41],
            iconAnchor: [12, 41]
          })
        }).addTo(map);
      }

      // Reverse geocode to get the place name
      this.selectedLocationName = 'Resolving location...';
      this.eventService.reverseGeocode(lat, lng).subscribe({
        next: (result) => {
          this.selectedLocationName = result.display_name;
          this.locationSearchQuery = result.display_name;
          this.checkWeather();
        },
        error: () => {
          this.selectedLocationName = `${lat.toFixed(6)}, ${lng.toFixed(6)}`;
          this.checkWeather();
        }
      });
    });

    // Fix for Leaflet map not rendering correctly in hidden containers
    setTimeout(() => {
      map.invalidateSize();
    }, 200);
  }

  isSuggestionSelected(suggestion: any): boolean {
    if (!suggestion || !suggestion.rooms) return false;
    return suggestion.rooms.every((r: any) => this.selectedRoomIds.includes(r.id));
  }

  toggleSuggestion(suggestion: any): void {
    if (!suggestion || !suggestion.rooms) return;

    const ids = suggestion.rooms.map((r: any) => r.id);
    const alreadySelected = this.isSuggestionSelected(suggestion);

    if (alreadySelected) {
      // De-select: Remove these specific IDs
      this.selectedRoomIds = this.selectedRoomIds.filter((id: number) => !ids.includes(id));
    } else {
      // Select: Add these IDs (since currently only one suggestion is usually picked, 
      // we might want to clear others, but keeping it additive for flexibility)
      ids.forEach((id: number) => {
        if (!this.selectedRoomIds.includes(id)) {
          this.selectedRoomIds.push(id);
        }
      });
    }
  }

  onConfirmMapLocation(): void {
    if (this.locationCoords) {
      this.step = 3;
    }
  }

  searchLocation(): void {
    if (!this.locationSearchQuery || this.locationSearchQuery.trim() === '') return;
    this.isSearchingLocation = true;

    this.eventService.geocodeAddress(this.locationSearchQuery).subscribe({
      next: (data) => {
        this.locationSearchResults = data;
        this.isSearchingLocation = false;
      },
      error: (err) => {
        console.error('Error searching location via MapsController:', err);
        this.isSearchingLocation = false;
      }
    });
  }

  selectSearchResult(result: any): void {
    const lat = parseFloat(result.lat);
    const lng = parseFloat(result.lon);

    this.locationCoords = { lat, lng };
    this.locationSearchResults = [];
    this.locationSearchQuery = result.display_name;
    this.selectedLocationName = result.display_name;

    if (this.map && this.L) {
      this.map.setView([lat, lng], 15);
      if (this.marker) {
        this.marker.setLatLng([lat, lng]);
      } else {
        this.marker = this.L.marker([lat, lng], {
          icon: this.L.icon({
            iconUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png',
            shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
            iconSize: [25, 41],
            iconAnchor: [12, 41]
          })
        }).addTo(this.map);
      }
      this.checkWeather();
    }
  }

  onSaveMapLocation(): void {
    const effectiveId = this.eventId || this.newEventId;
    if (!this.locationCoords || !effectiveId) return;

    this.isSaving = true;
    const locationStr = this.selectedLocationName || `${this.locationCoords.lat.toFixed(6)}, ${this.locationCoords.lng.toFixed(6)}`;

    // We update the event with the new location
    // We get the raw value and set the location
    const formValue = this.eventForm.getRawValue();
    const payload = {
      ...formValue,
      idEvent: effectiveId,
      location: locationStr,
      establishmentId: Number(formValue.establishmentId)
    };

    this.eventService.updateEvent(effectiveId, payload).subscribe({
      next: (res) => {
        this.isSaving = false;
        this.successMessage = 'Location saved successfully!';

        if (res.visibility === 'TARGETED') {
          this.loadTargetingData(res.establishmentId);
          this.step = 3;
        } else {
          setTimeout(() => this.router.navigate(['/admin/events']), 2000);
        }
      },
      error: (err) => {
        this.isSaving = false;
        this.errorMessage = 'Failed to save location.';
        console.error(err);
      }
    });
  }

  adjustValue(fieldName: string, delta: number): void {
    const ctrl = this.eventForm.get(fieldName);
    if (!ctrl || ctrl.disabled) return;

    let current = Number(ctrl.value || 0);
    let next = current + delta;

    if (next < 0) next = 0;

    ctrl.setValue(next);
    ctrl.markAsDirty();
    ctrl.markAsTouched();
  }

  checkWeather(): void {
    const date = this.eventForm.get('eventDate')?.value;
    if (this.isOutdoor && this.locationCoords && date) {
      this.isCheckingWeather = true;
      let formattedDate = date;
      if (date.length === 16) formattedDate += ':00';

      this.eventService.getWeatherSuggestion(this.locationCoords.lat, this.locationCoords.lng, formattedDate).subscribe({
        next: (res) => {
          this.weatherSuggestion = res;
          this.isCheckingWeather = false;
        },
        error: (err) => {
          console.error('Weather check failed', err);
          this.isCheckingWeather = false;
        }
      });
    } else {
      this.weatherSuggestion = null;
    }
  }
}

export function futureDateValidator(): ValidatorFn {
  return (control: AbstractControl): ValidationErrors | null => {
    if (!control.value) return null;
    const selectedDate = new Date(control.value);
    const now = new Date();
    return selectedDate > now ? null : { pastDate: true };
  };
}
