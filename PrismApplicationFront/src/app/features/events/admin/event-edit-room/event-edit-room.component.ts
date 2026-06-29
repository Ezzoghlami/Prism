import { Component, OnInit } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { EventService, RoomSuggestionResponseDTO } from '../../../../services/event.service';
import { isPlatformBrowser } from '@angular/common';
import { Inject, PLATFORM_ID } from '@angular/core';

@Component({
  selector: 'app-event-edit-room',
  templateUrl: './event-edit-room.component.html',
})
export class EventEditRoomComponent implements OnInit {
  eventId!: number;
  
  isOutdoor: boolean = false;
  
  suggestions: RoomSuggestionResponseDTO | null = null;
  selectedRoomIds: number[] = [];
  assignedRoomsDisplay: { id: number, name: string }[] = [];
  isSaving: boolean = false;
  successMessage: string = '';
  errorMessage: string = '';
  
  private map: any;
  private marker: any;
  locationCoords: {lat: number, lng: number} | null = null;

  constructor(
    private route: ActivatedRoute,
    private router: Router,
    private eventService: EventService,
    @Inject(PLATFORM_ID) private platformId: any
  ) {}

  ngOnInit(): void {
    this.eventId = Number(this.route.snapshot.paramMap.get('id'));
    if (!this.eventId) {
      this.router.navigate(['/admin/events']);
      return;
    }
    this.loadEventData();
  }

  loadEventData(): void {
    this.eventService.getEventById(this.eventId).subscribe(event => {
      this.isOutdoor = event.eventEnvironment === 'OUTDOOR';
      if (this.isOutdoor && event.location) {
        const coords = event.location.split(',');
        if (coords.length === 2) {
          const lat = parseFloat(coords[0].replace('Lat: ', '').trim());
          const lng = parseFloat(coords[1].replace('Lng: ', '').trim());
          if (!isNaN(lat) && !isNaN(lng)) {
            this.locationCoords = { lat, lng };
          }
        }
        setTimeout(() => this.initMap(), 500);
      } else if (!this.isOutdoor) {
        this.fetchAssignedRooms();
        this.refreshRooms();
      }
    });
  }

  refreshRooms(): void {
    this.suggestions = null;
    this.eventService.suggestRooms(this.eventId).subscribe(
      data => this.suggestions = data,
      err => this.errorMessage = 'Could not load room suggestions.'
    );
  }

  toggleSuggestion(suggestion: any): void {
    this.selectedRoomIds = suggestion.rooms.map((r: any) => r.id);
  }

  isSuggestionSelected(suggestion: any): boolean {
    if (this.selectedRoomIds.length === 0 || suggestion.rooms.length !== this.selectedRoomIds.length) return false;
    return suggestion.rooms.every((r: any) => this.selectedRoomIds.includes(r.id));
  }

  fetchAssignedRooms(): void {
    this.eventService.getAssignedRooms(this.eventId).subscribe({
       next: (data) => {
         if (data && data.assignedRooms) {
           // Matching RoomSummaryDTO structure (id, name)
           this.assignedRoomsDisplay = data.assignedRooms.map((r: any) => ({ id: r.id, name: r.name }));
           this.selectedRoomIds = this.assignedRoomsDisplay.map((r: any) => r.id);
         }
       }
    });
  }

  async initMap(): Promise<void> {
    if (!isPlatformBrowser(this.platformId)) return;
    const L = await import('leaflet');

    if (this.map) { this.map.remove(); }
    const defaultLat = this.locationCoords ? this.locationCoords.lat : 36.8065;
    const defaultLng = this.locationCoords ? this.locationCoords.lng : 10.1815;

    this.map = L.map('event-map').setView([defaultLat, defaultLng], 13);
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19, attribution: '© OpenStreetMap'
    }).addTo(this.map);

    if (this.locationCoords) {
      this.marker = L.marker([this.locationCoords.lat, this.locationCoords.lng]).addTo(this.map);
    }

    this.map.on('click', (e: any) => {
      if (this.marker) this.map?.removeLayer(this.marker);
      this.locationCoords = { lat: e.latlng.lat, lng: e.latlng.lng };
      this.marker = L.marker([e.latlng.lat, e.latlng.lng]).addTo(this.map);
    });
  }

  saveLocationAndReturn(): void {
    this.isSaving = true;
    if (!this.isOutdoor && this.selectedRoomIds.length > 0) {
      this.eventService.assignRooms({ eventId: this.eventId, roomIds: this.selectedRoomIds }).subscribe({
         next: () => {
             this.isSaving = false;
             this.router.navigate(['/admin/events/edit', this.eventId]);
         },
         error: (err) => {
             this.isSaving = false;
             this.errorMessage = err.error?.message || "Failed to finalize assignment.";
         }
      });
    } else if (this.isOutdoor && this.locationCoords) {
      const locString = `${this.locationCoords.lat},${this.locationCoords.lng}`;
      this.eventService.confirmMapLocation(this.eventId, locString).subscribe({
         next: () => {
             this.isSaving = false;
             this.router.navigate(['/admin/events/edit', this.eventId]);
         },
         error: (err) => {
             this.isSaving = false;
             this.errorMessage = "Failed to sync map location.";
         }
      });
    } else {
      this.isSaving = false;
      this.errorMessage = "Please map a location or select valid rooms first.";
    }
  }

  goBack(): void {
     this.router.navigate(['/admin/events/edit', this.eventId]);
  }
}
