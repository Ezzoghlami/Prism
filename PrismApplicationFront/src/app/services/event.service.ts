import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';

export interface EventResponse {
  idEvent: number;
  title: string;
  description: string;
  establishmentName: string;
  establishmentId: number;
  type: 'ONLINE' | 'ONSITE';
  eventEnvironment: 'INDOOR' | 'OUTDOOR';
  visibility: string;
  isPaid: boolean;
  pricePerTicket: number | null;
  maxTickets: number | null;
  maxHosts: number | null;
  maxParticipants: number;
  location: string | null;
  meetingLink: string | null;
  status: 'DRAFT' | 'PUBLISHED' | 'CANCELLED';
  createdByName: string;
  createdAt: string;
  eventDate: string;
  imageUrl: string | null;
  acceptedParticipants: number;
  acceptedHosts: number;
}

export interface MyEventResponseDTO {
  eventId: number;
  title: string;
  description?: string;
  type: string;                  // e.g., "ONLINE" or "ONSITE"
  eventEnvironment: string;      // e.g., "INDOOR" or "OUTDOOR"
  visibility: string;            // e.g., "PUBLIC" or "TARGETED"
  status: string;                // e.g., "PUBLISHED" or "DRAFT"
  establishmentName: string;
  establishmentId: number;
  eventDate: string;             // ISO date string
  imageUrl: string | null;
  isPaid?: boolean;
  pricePerTicket?: number | null;
  acceptedParticipants: number;
  maxParticipants: number;
  location?: string;
  meetingLink?: string;
  maxHosts: number | null;
  acceptedHosts: number;
  createdByName?: string;
  createdAt?: string;

  // Role-specific matching fields
  host: boolean;
  participant: boolean;
  invitedAsHost: boolean;
  invitedAsParticipant: boolean;
  participationStatus: string;   // e.g., "ACCEPTED", "PENDING", "REJECTED"
  invitationId?: number;
  roleInEvent?: string;          // "HOST" or "PARTICIPANT"
}

export interface RoomSummaryDTO {
  id: number;
  name: string;
  capacity: number;
  floor: number | null;
  building: string | null;
  hasProjector: boolean;
  hasComputers: boolean;
}

export interface RoomSuggestionDTO {
  suggestionType: 'SINGLE' | 'COMBINATION';
  rooms: RoomSummaryDTO[];
  totalCapacity: number;
  available: boolean;
}

export interface RoomAlternativeDTO {
  rooms: RoomSummaryDTO[];
  totalCapacity: number;
  availableFrom: string; // LocalTime
  message: string;
}

export interface RoomSuggestionResponseDTO {
  availableSuggestions: RoomSuggestionDTO[];
  hasAvailableSuggestions: boolean;
  adviceMessage: string | null;
  alternatives: RoomAlternativeDTO[];
}

export interface EventRoomResponseDTO {
  eventId: number;
  eventTitle: string;
  assignedRooms: RoomSummaryDTO[];
  totalCapacity: number;
  location: string;
}

export interface Establishment {
  id: number;
  name: string;
}

export interface EventFilterRequest {
  title?: string;
  dateFrom?: string;
  dateTo?: string;
  type?: 'ONLINE' | 'ONSITE';
  environment?: 'INDOOR' | 'OUTDOOR';
  status?: 'DRAFT' | 'PUBLISHED' | 'CANCELLED';
  establishmentId?: number;
}

export interface WeatherSuggestionResponseDTO {
  isOutdoorSafe: boolean;
  recommendation: string;
  currentCondition: string;
  temperature: number;
  humidity: number;
  windSpeed: number;
  icon: string;
}

@Injectable({
  providedIn: 'root'
})
export class EventService {
  private readonly BASE_URL = `${environment.apiUrl}/events`;
  private readonly SUGGEST_URL = `${environment.apiUrl}/event-rooms`;
  private readonly ESTABLISHMENT_URL = `${environment.apiUrl}/establishments`;
  private readonly INVITATION_URL = `${environment.apiUrl}/invitations`;
  private readonly SUGGESTION_URL = `${environment.apiUrl}/suggestions`;
  private readonly WEATHER_URL = `${environment.apiUrl}/weather`;

  constructor(private http: HttpClient) {}

  getWeatherSuggestion(lat: number, lon: number, date: string): Observable<WeatherSuggestionResponseDTO> {
    return this.http.get<WeatherSuggestionResponseDTO>(`${this.WEATHER_URL}/suggestion`, {
      params: { lat: lat.toString(), lon: lon.toString(), date }
    });
  }

  getAllEvents(): Observable<EventResponse[]> {
    return this.http.get<EventResponse[]>(this.BASE_URL);
  }

  filterEvents(filter: EventFilterRequest): Observable<EventResponse[]> {
    return this.http.post<EventResponse[]>(`${this.BASE_URL}/filter`, filter);
  }

  getEventsByEstablishment(establishmentId: number): Observable<EventResponse[]> {
    return this.http.get<EventResponse[]>(`${this.BASE_URL}/establishment/${establishmentId}`);
  }

  // Fetch only PUBLISHED events
  getPublishedEvents(): Observable<EventResponse[]> {
    return this.http.get<EventResponse[]>(`${this.BASE_URL}/status/PUBLISHED`);
  }

  // Unified method to fetch events visible to a student/prof:
  // 1. All PUBLISHED events (Public Catalog)
  // 2. Plus logic to handle user-specific mapping if needed (handled via Invitations/Suggestions)
  getVisibleEvents(userId: number): Observable<EventResponse[]> {
    // Legacy method, transitioning to getMyEvents
    return this.getPublishedEvents();
  }

  // New method for Student/Prof personalized event feed (Public + Invited)
  getMyEvents(userId: number): Observable<MyEventResponseDTO[]> {
    return this.http.get<MyEventResponseDTO[]>(`${this.BASE_URL}/my-events/${userId}`);
  }

  getEventById(id: number): Observable<EventResponse> {
    return this.http.get<EventResponse>(`${this.BASE_URL}/${id}`);
  }

  createEvent(event: any): Observable<EventResponse> {
    return this.http.post<EventResponse>(this.BASE_URL, event);
  }

  deleteEvent(id: number): Observable<void> {
    return this.http.delete<void>(`${this.BASE_URL}/${id}`);
  }

  getAllEstablishments(): Observable<Establishment[]> {
    return this.http.get<Establishment[]>(this.ESTABLISHMENT_URL);
  }

  suggestRooms(eventId: number): Observable<RoomSuggestionResponseDTO> {
    return this.http.get<RoomSuggestionResponseDTO>(`${this.SUGGEST_URL}/suggest/${eventId}`);
  }

  assignRooms(dto: { eventId: number; roomIds: number[] }): Observable<any> {
    return this.http.post(`${this.SUGGEST_URL}/assign`, dto);
  }

  private readonly ROOM_URL = `${environment.apiUrl}/event-rooms`;

  getAssignedRooms(eventId: number): Observable<EventRoomResponseDTO> {
    return this.http.get<EventRoomResponseDTO>(`${this.ROOM_URL}/event/${eventId}`);
  }

  updateEvent(id: number, event: any): Observable<EventResponse> {
    return this.http.put<EventResponse>(`${this.BASE_URL}/${id}`, event);
  }

  confirmMapLocation(eventId: number, location: string): Observable<any> {
    return this.http.post(`${this.ROOM_URL}/confirm-map`, { eventId, location });
  }

  // --- INVITATIONS ---
  // Using getMyEvents (Public + Invited) as the source for the inbox as well
  // because it returns the rich MyEventResponseDTO required by the UI.
  getMyInvitations(userId: number): Observable<MyEventResponseDTO[]> {
    return this.http.get<MyEventResponseDTO[]>(`${this.BASE_URL}/my-events/${userId}`);
  }

  respondToInvitation(invitationId: number, userId: number, status: 'ACCEPTED' | 'REJECTED'): Observable<any> {
    return this.http.patch(`${this.INVITATION_URL}/respond`, { invitationId, userId, status });
  }

  // --- SUGGESTIONS ---
  getAllSuggestions(): Observable<any[]> {
    return this.http.get<any[]>(this.SUGGESTION_URL);
  }

  getMySuggestions(userId: number): Observable<any[]> {
    return this.http.get<any[]>(`${this.SUGGESTION_URL}/user/${userId}`);
  }

  submitSuggestion(suggestion: any): Observable<any> {
    return this.http.post(this.SUGGESTION_URL, suggestion);
  }

  deleteSuggestion(id: number, userId?: number): Observable<void> {
    const url = userId ? `${this.SUGGESTION_URL}/${id}?userId=${userId}` : `${this.SUGGESTION_URL}/${id}`;
    return this.http.delete<void>(url);
  }

  updateSuggestion(id: number, suggestion: any, userId?: number): Observable<any> {
    const url = userId ? `${this.SUGGESTION_URL}/${id}?userId=${userId}` : `${this.SUGGESTION_URL}/${id}`;
    return this.http.put(url, suggestion);
  }

  rejectSuggestion(suggestionId: number, adminComment: string): Observable<any> {
    return this.http.patch(`${this.SUGGESTION_URL}/${suggestionId}/reject?adminComment=${encodeURIComponent(adminComment)}`, {});
  }

  approveSuggestion(suggestionId: number, adminId: number): Observable<any> {
    return this.http.patch<any>(`${this.SUGGESTION_URL}/${suggestionId}/approve?adminId=${adminId}`, {});
  }

  getSuggestionById(id: number, userId?: number): Observable<any> {
    const url = userId ? `${this.SUGGESTION_URL}/${id}?userId=${userId}` : `${this.SUGGESTION_URL}/${id}`;
    return this.http.get<any>(url);
  }

  moderateImage(imageUrl: string): Observable<string> {
    return this.http.post(`${this.SUGGESTION_URL}/moderate-image`, { imageUrl }, { responseType: 'text' });
  }

  checkDescription(text: string): Observable<{ status: string; badWords: string[] }> {
    return this.http.post<{ status: string; badWords: string[] }>(
      `${this.SUGGESTION_URL}/check-description`,
      { text }
    );
  }

  enhanceDescription(description: string): Observable<{ original: string; enhanced: string }> {
    return this.http.post<{ original: string; enhanced: string }>(
      `${this.BASE_URL}/enhance-description`,
      { description }
    );
  }

  // --- MAPS / GEOCODING ---
  private readonly MAPS_URL = `${environment.apiUrl}/maps`;

  geocodeAddress(address: string): Observable<{ display_name: string; lat: string; lon: string }[]> {
    return this.http.get<{ display_name: string; lat: string; lon: string }[]>(
      `${this.MAPS_URL}/geocode`,
      { params: { address } }
    );
  }

  reverseGeocode(lat: number, lon: number): Observable<{ display_name: string; lat: string; lon: string }> {
    return this.http.get<{ display_name: string; lat: string; lon: string }>(
      `${this.MAPS_URL}/reverse-geocode`,
      { params: { lat: lat.toString(), lon: lon.toString() } }
    );
  }

  // --- SELF-REGISTRATION (PUBLIC events) ---
  registerForEvent(eventId: number, userId: number): Observable<MyEventResponseDTO> {
    return this.http.post<MyEventResponseDTO>(`${this.BASE_URL}/${eventId}/register/${userId}`, {});
  }

  // --- ADMIN: BULK HOST INVITATIONS ---
  getAllUsers(): Observable<any[]> {
    return this.http.get<any[]>(`${environment.apiUrl}/users`);
  }

  bulkInviteHosts(eventId: number, invitations: { userId: number; description: string }[]): Observable<void> {
    const payload = { eventId, invitations };
    return this.http.post<void>(`${this.INVITATION_URL}/bulk-invite-hosts`, payload);
  }

  getShareLinks(eventId: number): Observable<any> {
    return this.http.get(`${this.BASE_URL}/${eventId}/share-links`);
  }
}
