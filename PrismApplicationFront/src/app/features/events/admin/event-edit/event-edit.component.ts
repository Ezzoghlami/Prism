import { Component, OnInit } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { FormBuilder, FormGroup, Validators, AbstractControl, ValidationErrors, ValidatorFn } from '@angular/forms';
import { EventService, Establishment, WeatherSuggestionResponseDTO } from '../../../../services/event.service';
import { Inject, PLATFORM_ID } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { Subject, debounceTime, distinctUntilChanged } from 'rxjs';

@Component({
  selector: 'app-event-edit',
  templateUrl: './event-edit.component.html',
  styleUrls: ['./event-edit.component.css']
})
export class EventEditComponent implements OnInit {
  eventId!: number;
  eventForm: FormGroup;

  establishments: Establishment[] = [];

  isLoading = true;
  isSaving = false;
  errorMessage = '';
  successMessage = '';

  isOutdoor = false;
  assignedRoomsDisplay: any[] = [];
  hasTargeting: boolean = false;
  isEnhancingDescription = false;

  // Map properties
  private L: any;
  map: any;
  marker: any;
  locationSearchQuery = '';
  locationSearchResults: any[] = [];
  isSearchingLocation = false;
  locationCoords: { lat: number; lng: number } | null = null;
  selectedLocationName = '';
  weatherSuggestion: WeatherSuggestionResponseDTO | null = null;
  isCheckingWeather = false;

  private locationSearchSubject = new Subject<string>();

  constructor(
    private route: ActivatedRoute,
    private router: Router,
    private fb: FormBuilder,
    private eventService: EventService,
    @Inject(PLATFORM_ID) private platformId: any
  ) {
    this.eventForm = this.fb.group({
      title: ['', Validators.required],
      description: ['', Validators.required],
      eventDate: ['', [Validators.required, futureDateValidator()]],
      pricePerTicket: [0, [Validators.min(0)]],
      maxParticipants: [50, [Validators.required, Validators.min(1)]],
      maxTickets: [0, [Validators.min(0)]],
      maxHosts: [1, [Validators.required, Validators.min(0)]],
      type: ['ONSITE', Validators.required],
      eventEnvironment: ['INDOOR', Validators.required],
      visibility: ['PUBLIC', Validators.required],
      status: ['DRAFT', Validators.required],
      isPaid: [false],
      establishmentId: [null, Validators.required],
      imageUrl: [''],
      meetingLink: ['']
    });

    // Handle conditional validation for Paid events
    this.eventForm.get('isPaid')?.valueChanges.subscribe(isPaid => {
      const priceCtrl = this.eventForm.get('pricePerTicket');
      const ticketsCtrl = this.eventForm.get('maxTickets');

      if (isPaid) {
        priceCtrl?.setValidators([Validators.required, Validators.min(0.01)]);
        ticketsCtrl?.setValidators([Validators.required, Validators.min(1)]);
      } else {
        priceCtrl?.clearValidators();
        ticketsCtrl?.clearValidators();
        priceCtrl?.setValidators([Validators.min(0)]);
        ticketsCtrl?.setValidators([Validators.min(0)]);
      }
      priceCtrl?.updateValueAndValidity();
      ticketsCtrl?.updateValueAndValidity();
    });

    // Handle environment changes to update UI state
    this.eventForm.get('eventEnvironment')?.valueChanges.subscribe(env => {
      this.isOutdoor = (env === 'OUTDOOR');
      if (this.isOutdoor) {
        setTimeout(() => this.initMap(), 300);
      } else {
        if (this.map) {
          this.map.remove();
          this.map = undefined;
          this.weatherSuggestion = null;
        }
        if (this.assignedRoomsDisplay.length === 0) {
          this.fetchAssignedRooms();
        }
      }
    });

    this.eventForm.get('eventDate')?.valueChanges.subscribe(() => {
      if (this.isOutdoor) {
        this.checkWeather();
      }
    });

    // Handle visibility changes for capacity validation
    this.eventForm.get('visibility')?.valueChanges.subscribe(visibility => {
      const hostsCtrl = this.eventForm.get('maxHosts');
      if (visibility === 'TARGETED') {
        hostsCtrl?.setValidators([Validators.required, Validators.min(1)]);
      } else {
        hostsCtrl?.setValidators([Validators.required, Validators.min(0)]);
      }
      hostsCtrl?.updateValueAndValidity();
    });
  }

  ngOnInit(): void {
    this.eventId = Number(this.route.snapshot.paramMap.get('id'));
    if (!this.eventId) {
      this.router.navigate(['/admin/events']);
      return;
    }
    this.loadAllData();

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

  private loadAllData(): void {
    this.isLoading = true;

    this.eventService.getEventById(this.eventId).subscribe({
      next: (event) => {
        this.isOutdoor = event.eventEnvironment === 'OUTDOOR';
        let parsedDate = '';
        if (event.eventDate) {
          if (Array.isArray(event.eventDate)) {
            const arr: any[] = event.eventDate;
            const y = arr[0], m = arr[1] || 1, d = arr[2] || 1, h = arr[3] || 0, min = arr[4] || 0;
            parsedDate = `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}T${String(h).padStart(2, '0')}:${String(min).padStart(2, '0')}`;
          } else if (typeof event.eventDate === 'string') {
            parsedDate = event.eventDate.substring(0, 16);
          }
        }

        try {
          this.eventForm.patchValue({
            title: event.title,
            description: event.description,
            eventDate: parsedDate,
            pricePerTicket: event.pricePerTicket,
            maxParticipants: event.maxParticipants,
            maxTickets: event.maxTickets,
            maxHosts: event.maxHosts,
            type: event.type,
            eventEnvironment: event.eventEnvironment,
            visibility: event.visibility,
            status: event.status,
            isPaid: event.isPaid || false,
            establishmentId: event.establishmentId,
            imageUrl: event.imageUrl,
            meetingLink: event.meetingLink || ''
          });
        } catch(e) {
          console.error("Error patching form", e);
        }

        if (!this.isOutdoor) {
          this.fetchAssignedRooms();
        }

        if (event.visibility === 'TARGETED') {
          this.hasTargeting = true;
        }

          if (this.isOutdoor) {
            this.selectedLocationName = event.location || '';
            this.locationSearchQuery = this.selectedLocationName;
            setTimeout(() => this.initMap(), 500);
            this.checkWeather();
          }
  
          this.isLoading = false;
        },
      error: (err) => {
        this.errorMessage = 'Failed to load event data.';
        this.isLoading = false;
      }
    });

    this.eventService.getAllEstablishments().subscribe(data => this.establishments = data);
  }

  fetchAssignedRooms(): void {
    this.eventService.getAssignedRooms(this.eventId).subscribe({
      next: (response: any) => {
        if (response && response.assignedRooms) {
          this.assignedRoomsDisplay = response.assignedRooms;
        }
      },
      error: (err) => { }
    });
  }

  onSave(): void {
    // If the event is free, manually set required-but-unused fields to valid defaults
    if (!this.eventForm.get('isPaid')?.value) {
      if (!this.eventForm.get('pricePerTicket')?.value) this.eventForm.patchValue({ pricePerTicket: 0 });
      if (!this.eventForm.get('maxTickets')?.value) this.eventForm.patchValue({ maxTickets: 1 });
    }

    if (this.eventForm.invalid) {
      this.eventForm.markAllAsTouched();

      // Find invalid fields for debugging
      const invalidFields = [];
      const controls = this.eventForm.controls;
      for (const name in controls) {
        if (controls[name].invalid) {
          invalidFields.push(name);
        }
      }

      console.error('Form contains invalid fields:', invalidFields);
      this.errorMessage = `Please fix the errors in: ${invalidFields.join(', ')}`;

      setTimeout(() => this.errorMessage = '', 8000);
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }

    this.isSaving = true;

    const formValue = this.eventForm.getRawValue();

    // 1. Prepare Date (Append :00 for java.time.LocalDateTime compatibility)
    let eventDate = formValue.eventDate;
    if (eventDate && eventDate.length === 16) {
      eventDate += ':00';
    }

    // 2. Strict Payload Construction (MATCHING EventRequestDTO.java EXACTLY)
    const payload: any = {
      title: formValue.title,
      description: formValue.description,
      eventDate: eventDate,
      establishmentId: Number(formValue.establishmentId),
      type: formValue.type,
      eventEnvironment: formValue.eventEnvironment,
      visibility: formValue.visibility,
      isPaid: !!formValue.isPaid,
      pricePerTicket: Number(formValue.pricePerTicket || 0),
      maxParticipants: Number(formValue.maxParticipants || 0),
      maxTickets: Number(formValue.maxTickets || 0),
      maxHosts: Number(formValue.maxHosts || 0),
      imageUrl: formValue.imageUrl,
      status: formValue.status,
      createdById: 1 // Required by DTO structure
    };

    // Note: status is NOT part of EventRequestDTO. It's updated via separate patch endpoint.
    // Including it often causes a 400 error in strict backend environments.

    // Handle conditional requirements for ONLINE/ONSITE
    if (formValue.type === 'ONLINE') {
      payload.meetingLink = formValue.meetingLink;
      payload.location = null;
    } else {
      payload.location = this.isOutdoor ? this.selectedLocationName : (formValue.location || null);
      payload.meetingLink = null;
    }

    // Handle image safety (don't send massive base64 if it's too big)
    if (payload.imageUrl && payload.imageUrl.startsWith('data:image')) {
      payload.imageUrl = 'https://images.unsplash.com/photo-1501281668745-f7f57925c3b4?auto=format&fit=crop&q=80&w=1000';
    }

    this.eventService.updateEvent(this.eventId, payload).subscribe({
      next: (response) => {
        this.isSaving = false;
        this.router.navigate(['/admin/events/list']);
      },
      error: (err: any) => {
        this.isSaving = false;
        const detail = err.error?.message || err.error || 'Check fields (Date/Capacity/Price)';
        this.errorMessage = `System Error: ${detail}`;
        window.scrollTo({ top: 0, behavior: 'smooth' });
        console.error('Save failed:', err);
      }
    });
  }

  onFileSelected(event: any): void {
    const file = event.target.files[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (e: any) => {
        this.eventForm.patchValue({ imageUrl: e.target.result });
      };
      reader.readAsDataURL(file);
    }
  }

  // --- LEAFLET MAP LOGIC ---
  private async initMap(): Promise<void> {
    if (!isPlatformBrowser(this.platformId)) return;

    // Wait for the container to be available in the DOM
    const container = document.getElementById('event-map');
    if (!container) {
      console.warn('Map container not found, retrying...');
      setTimeout(() => this.initMap(), 500);
      return;
    }

    if (this.map) {
      this.map.remove();
      this.map = undefined;
    }

    this.L = await import('leaflet');
    const L = this.L;
    
    // Default to Tunisia coordinates if no location set
    const defaultLat = 36.8065;
    const defaultLng = 10.1815;
    
    let startLat = defaultLat;
    let startLng = defaultLng;

    // If we have coordinates already (from title/location string), try to parse or just use default
    // In a real app, we'd store lat/lng in DB. Here we use the location string.
    
    this.map = L.map('event-map').setView([startLat, startLng], 13);

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '© OpenStreetMap contributors'
    }).addTo(this.map);

    // Initial Marker if we have a location name
    if (this.selectedLocationName) {
      this.eventService.geocodeAddress(this.selectedLocationName).subscribe(results => {
        if (results && results.length > 0) {
          const coords = results[0];
          const latlng = [parseFloat(coords.lat), parseFloat(coords.lon)] as [number, number];
          this.locationCoords = { lat: parseFloat(coords.lat), lng: parseFloat(coords.lon) };
          this.marker = L.marker(latlng, { draggable: true }).addTo(this.map);
          this.map.setView(latlng, 15);
          this.setupMarkerListeners(L);
        }
      });
    }

    this.map.on('click', (e: any) => {
      const { lat, lng } = e.latlng;
      this.updateMarker(lat, lng, L);
    });
  }

  private setupMarkerListeners(L: any): void {
    if (!this.marker) return;
    this.marker.on('dragend', (e: any) => {
      const { lat, lng } = e.target.getLatLng();
      this.updateMarker(lat, lng, L);
    });
  }

  private updateMarker(lat: number, lng: number, L: any): void {
    this.locationCoords = { lat, lng };
    if (this.marker) {
      this.marker.setLatLng([lat, lng]);
    } else {
      this.marker = L.marker([lat, lng], { draggable: true }).addTo(this.map);
      this.setupMarkerListeners(L);
    }

    // Reverse Geocode to get address
    this.eventService.reverseGeocode(lat, lng).subscribe(result => {
      this.selectedLocationName = result?.display_name || `${lat.toFixed(4)}, ${lng.toFixed(4)}`;
      this.locationSearchQuery = this.selectedLocationName;
      this.checkWeather();
    });
  }

  onLocationInput(query: string): void {
    this.locationSearchSubject.next(query);
  }

  searchLocation(): void {
    if (!this.locationSearchQuery.trim()) return;
    this.isSearchingLocation = true;
    this.eventService.geocodeAddress(this.locationSearchQuery).subscribe({
      next: (results: any) => {
        this.locationSearchResults = Array.isArray(results) ? results : [results].filter(r => r);
        this.isSearchingLocation = false;
      },
      error: () => this.isSearchingLocation = false
    });
  }

  async selectSearchResult(result: any): Promise<void> {
    const lat = parseFloat(result.lat);
    const lon = parseFloat(result.lon);
    this.selectedLocationName = result.display_name;
    this.locationSearchQuery = this.selectedLocationName;
    this.locationSearchResults = [];

    if (this.map && this.L) {
      this.updateMarker(lat, lon, this.L);
      this.map.setView([lat, lon], 16);
    }
  }

  enhanceDescription(): void {
    const desc = this.eventForm.get('description')?.value;
    if (!desc) return;

    this.isEnhancingDescription = true;
    this.eventService.enhanceDescription(desc).subscribe({
      next: (res) => {
        if (res && res.enhanced) {
          this.eventForm.patchValue({ description: res.enhanced });
          this.successMessage = '✨ Description enhanced by AI!';
        }
        this.isEnhancingDescription = false;
        setTimeout(() => this.successMessage = '', 3000);
      },
      error: () => {
        this.isEnhancingDescription = false;
        this.errorMessage = 'Failed to enhance description.';
        setTimeout(() => this.errorMessage = '', 3000);
      }
    });
  }

  saveAndNavigate(destination: 'room' | 'target'): void {
    if (this.eventForm.invalid) {
      this.eventForm.markAllAsTouched();
      this.errorMessage = 'Please complete all required fields (like Title, Date, Establishment) in the Event Info before proceeding.';
      setTimeout(() => this.errorMessage = '', 5000);
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }

    this.isSaving = true;
    const formData = { ...this.eventForm.value };
    this.eventService.updateEvent(this.eventId, formData).subscribe({
      next: () => {
        this.isSaving = false;
        this.router.navigate(['/admin/events/edit', this.eventId, destination]);
      },
      error: () => {
        this.isSaving = false;
        this.errorMessage = 'Failed to sync event details before transitioning.';
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }
    });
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
