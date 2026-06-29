import { Component, OnInit, OnDestroy, AfterViewInit, ViewChild, ElementRef, NgZone } from '@angular/core';
import { AbstractControl, FormBuilder, FormGroup, ValidationErrors, Validators } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { Subscription, fromEvent, EMPTY } from 'rxjs';
import { debounceTime, distinctUntilChanged, map, switchMap } from 'rxjs/operators';
import { EventService, Establishment } from '../../../../services/event.service';
import { AuthService } from '../../../../services/auth.service';
import {
  EVENT_PROPOSER_EMAIL_VALIDATORS,
  normalizeEmailProposer
} from '../../validators/event-proposer-email.validators';

@Component({
  selector: 'app-student-suggestion-edit',
  templateUrl: './student-suggestion-edit.component.html',
  standalone: false,
  styles: []
})
export class StudentSuggestionEditComponent implements OnInit, OnDestroy {
  private _descriptionRef!: ElementRef<HTMLTextAreaElement>;
  @ViewChild('descriptionRef') set descriptionRef(content: ElementRef<HTMLTextAreaElement>) {
    if (content) {
      this._descriptionRef = content;
      this.setupTextModeration(content);
    }
  }

  suggestionForm: FormGroup;
  establishments: Establishment[] = [];
  isLoading = false;
  isSaving = false;
  errorMessage: string | null = null;
  suggestionId: number | null = null;
  userId: number | null = null;

  // ── Image moderation state ───────────────────────────────────────────────
  imageSafetyStatus: 'UNCHECKED' | 'CHECKING' | 'SAFE' | 'BLOCKED' | 'ERROR' = 'UNCHECKED';
  localImagePreview: string | ArrayBuffer | null = null;

  // ── Text moderation state ────────────────────────────────────────────────
  descriptionSafetyStatus: 'UNCHECKED' | 'CHECKING' | 'SAFE' | 'CONTAINS_BAD_WORDS' = 'UNCHECKED';
  badWords: string[] = [];

  private inputSub!: Subscription;

  constructor(
    private fb: FormBuilder,
    private eventService: EventService,
    private router: Router,
    private route: ActivatedRoute,
    private ngZone: NgZone,
    private authService: AuthService
  ) {
    this.suggestionForm = this.fb.group({
      title: ['', [Validators.required, Validators.minLength(5)]],
      description: ['', [Validators.required, Validators.minLength(20)]],
      type: ['ONSITE', Validators.required],
      establishmentId: [null, Validators.required],
      eventDate: ['', [Validators.required, StudentSuggestionEditComponent.futureDateValidator]],
      isPaid: [false],
      pricePerTicket: [{ value: 0, disabled: true }],
      maxTickets: [{ value: 0, disabled: true }],
      emailProposer: ['', EVENT_PROPOSER_EMAIL_VALIDATORS],
      imageUrl: [''],
      proposerComment: ['']
    });
  }

  ngOnInit(): void {
    const id = this.route.snapshot.paramMap.get('id');
    if (id) {
      this.suggestionId = Number(id);
      this.authService.currentUser$.subscribe((user: any) => {
        if (user && user.id) {
          this.userId = user.id;
          this.loadData();
        }
      });
    }
    this.setupListeners();
  }

  ngOnDestroy(): void {
    this.inputSub?.unsubscribe();
  }

  private setupTextModeration(ref: ElementRef<HTMLTextAreaElement>): void {
    if (this.inputSub) {
      this.inputSub.unsubscribe();
    }

    // Run outside Angular zone for performance, then re-enter for state updates
    this.ngZone.runOutsideAngular(() => {
      this.inputSub = fromEvent<InputEvent>(ref.nativeElement, 'input').pipe(
        map(e => (e.target as HTMLTextAreaElement).value ?? ''),
        debounceTime(700),
        distinctUntilChanged(),
        switchMap(text => {
          if (text.length < 20) {
            this.ngZone.run(() => {
              this.descriptionSafetyStatus = 'UNCHECKED';
              this.badWords = [];
            });
            return EMPTY;
          }
          this.ngZone.run(() => {
            this.descriptionSafetyStatus = 'CHECKING';
          });
          return this.eventService.checkDescription(text);
        })
      ).subscribe({
        next: (result) => {
          this.ngZone.run(() => {
            if (result.status === 'CONTAINS_BAD_WORDS') {
              this.descriptionSafetyStatus = 'CONTAINS_BAD_WORDS';
              this.badWords = result.badWords ?? [];
            } else {
              this.descriptionSafetyStatus = 'SAFE';
              this.badWords = [];
            }
          });
        },
        error: (err) => {
          console.error('Description moderation error:', err);
          this.ngZone.run(() => {
            this.descriptionSafetyStatus = 'SAFE';
            this.badWords = [];
          });
        }
      });
    });
  }

  loadData(): void {
    this.isLoading = true;
    
    // Fetch establishments first to ensure the dropdown is populated before patching
    this.eventService.getAllEstablishments().subscribe({
      next: (data) => {
        this.establishments = data;
        
        if (this.suggestionId && this.userId) {
          this.eventService.getSuggestionById(this.suggestionId, this.userId).subscribe({
            next: (sug) => {
              if (sug.status !== 'PENDING') {
                this.router.navigate(['../../my'], { relativeTo: this.route });
                return;
              }
              
              // 1. Try to find ID from multiple possible field names
              let eid = sug.idEstablishment || sug.establishmentId || sug.idEst;
              
              // 2. If no ID field found, lookup ID by name in the loaded list
              if (!eid && sug.establishmentName) {
                const found = this.establishments.find(e => 
                  e.name.toLowerCase() === sug.establishmentName.toLowerCase()
                );
                if (found) eid = found.id;
              }

              let parsedDate = '';
              if (sug.eventDate) {
                if (Array.isArray(sug.eventDate)) {
                  const arr: any[] = sug.eventDate;
                  const y = arr[0], m = arr[1] || 1, d = arr[2] || 1, h = arr[3] || 0, min = arr[4] || 0;
                  parsedDate = `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}T${String(h).padStart(2, '0')}:${String(min).padStart(2, '0')}`;
                } else if (typeof sug.eventDate === 'string') {
                  parsedDate = sug.eventDate.substring(0, 16);
                }
              }

              if (eid) {
                this.suggestionForm.patchValue({
                  ...sug,
                  establishmentId: eid,
                  eventDate: parsedDate
                });
              } else {
                this.suggestionForm.patchValue({
                  ...sug,
                  eventDate: parsedDate
                });
              }

              // Initialize moderation state from loaded data
              if (sug.imageUrl) {
                this.localImagePreview = sug.imageUrl;
                this.imageSafetyStatus = 'SAFE'; // Assume safe if already existing, but we could re-check
              }
              if (sug.description && sug.description.length >= 20) {
                this.descriptionSafetyStatus = 'SAFE'; // Assume safe if already existing
              }
              
              // If the loaded date is in the past, mark touched immediately so the error is visible
              if (parsedDate) {
                const loadedDate = new Date(parsedDate);
                if (loadedDate <= new Date()) {
                  this.suggestionForm.get('eventDate')?.markAsTouched();
                }
              }
              this.isLoading = false;
            },
            error: (err) => {
              if (err.status === 403) {
                this.errorMessage = 'You do not have permission to edit this suggestion.';
              } else {
                this.errorMessage = 'Failed to load dynamic contribution data.';
              }
              this.isLoading = false;
            }
          });
        }
      },
      error: (err) => {
        this.errorMessage = 'Failed to load registry dependencies.';
        this.isLoading = false;
      }
    });
  }

  setupListeners(): void {
    this.suggestionForm.get('isPaid')?.valueChanges.subscribe(isPaid => {
      const price = this.suggestionForm.get('pricePerTicket');
      const tickets = this.suggestionForm.get('maxTickets');
      if (isPaid) {
        price?.enable();
        tickets?.enable();
      } else {
        price?.disable();
        tickets?.disable();
        price?.setValue(0);
        tickets?.setValue(0);
      }
    });
  }

  /** Returns the current local datetime string YYYY-MM-DDTHH:MM for use as [min]. */
  get minDatetime(): string {
    const now = new Date();
    const pad = (n: number) => String(n).padStart(2, '0');
    return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}T${pad(now.getHours())}:${pad(now.getMinutes())}`;
  }

  /** Validator: rejects dates that are not strictly in the future. */
  static futureDateValidator(control: AbstractControl): ValidationErrors | null {
    if (!control.value) return null;
    const selected = new Date(control.value);
    const now = new Date();
    return selected > now ? null : { pastDate: true };
  }

  get isSubmitBlocked(): boolean {
    const imageBlocked = this.imageSafetyStatus === 'CHECKING' || this.imageSafetyStatus === 'BLOCKED';
    const textBlocked  = this.descriptionSafetyStatus === 'CHECKING' || this.descriptionSafetyStatus === 'CONTAINS_BAD_WORDS';
    return this.isSaving || this.suggestionForm.invalid || imageBlocked || textBlocked;
  }

  trimEmailProposerOnBlur(): void {
    const c = this.suggestionForm.get('emailProposer');
    if (!c || typeof c.value !== 'string') {
      return;
    }
    c.setValue(c.value.trim(), { emitEvent: true });
  }

  onSubmit(): void {
    if (this.isSubmitBlocked || !this.suggestionId) {
      this.suggestionForm.markAllAsTouched();
      return;
    }

    this.isSaving = true;
    const formValue = this.suggestionForm.getRawValue();
    const payload = {
      ...formValue,
      establishmentId: Number(formValue.establishmentId),
      emailProposer: normalizeEmailProposer(formValue.emailProposer),
      proposedById: this.userId
    };

    this.eventService.updateSuggestion(this.suggestionId, payload, this.userId!).subscribe({
      next: () => {
         this.router.navigate(['../../my'], { relativeTo: this.route });
      },
      error: (err) => {
        this.isSaving = false;
        if (err.status === 403) {
          this.errorMessage = 'Unauthorized: You cannot modify this suggestion.';
        } else if (err.status === 400 && err.error?.errors) {
          const serverErrors: Record<string, string> = err.error.errors;
          Object.entries(serverErrors).forEach(([field, message]) => {
            const ctrl = this.suggestionForm.get(field);
            if (ctrl) {
              ctrl.setErrors({ serverError: message });
              ctrl.markAsTouched();
            }
          });
          this.errorMessage = 'Please fix the highlighted fields and try again.';
        } else {
          this.errorMessage = 'Failed to save changes. Please try again.';
        }
      }
    });
  }

  onCancel(): void {
     this.router.navigate(['../../my'], { relativeTo: this.route });
  }

  onFileSelected(event: any): void {
    const file = event.target.files[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (e: any) => {
        const base64Str = e.target.result;
        
        // Compress large images in the browser
        this.compressImage(base64Str, (compressedBase64) => {
          this.localImagePreview = compressedBase64;
          this.suggestionForm.patchValue({ imageUrl: compressedBase64 });
          this.checkImageSafety(compressedBase64);
        });
      };
      reader.readAsDataURL(file);
    }
  }

  compressImage(base64Str: string, callback: (result: string) => void): void {
    const img = new Image();
    img.src = base64Str;
    img.onload = () => {
      const maxDimension = 1200; // max width/height
      let width = img.width;
      let height = img.height;

      if (width > maxDimension || height > maxDimension) {
        if (width > height) {
          height = Math.round((height * maxDimension) / width);
          width = maxDimension;
        } else {
          width = Math.round((width * maxDimension) / height);
          height = maxDimension;
        }
      }

      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.drawImage(img, 0, 0, width, height);
        // Reduce quality to 70% to ensure the base64 payload is small enough for MySQL and APIs
        callback(canvas.toDataURL('image/jpeg', 0.7));
      } else {
        callback(base64Str);
      }
    };
    img.onerror = () => callback(base64Str);
  }

  checkImageSafety(base64Str: string): void {
    this.imageSafetyStatus = 'CHECKING';
    this.eventService.moderateImage(base64Str).subscribe({
      next: (status: string) => {
        const s = status.replace(/["\\n]/g, '').trim();
        if (s === 'SAFE') {
          this.imageSafetyStatus = 'SAFE';
        } else if (s === 'BLOCKED') {
          this.imageSafetyStatus = 'BLOCKED';
          this.errorMessage = 'The selected image was flagged as inappropriate. Please upload a safe image.';
        } else {
          this.imageSafetyStatus = 'ERROR';
          this.errorMessage = `Image moderation is currently unavailable or failed (Status: ${s}). Please try again.`;
        }
      },
      error: (err) => {
        this.imageSafetyStatus = 'ERROR';
        console.error('Image Check Error:', err);
        const statusCode = err.status || 'Unknown';
        this.errorMessage = `Image moderation failed. Backend returned HTTP ${statusCode}. Did you restart the server?`;
      }
    });
  }

  adjustValue(field: string, delta: number): void {
    const ctrl = this.suggestionForm.get(field);
    if (ctrl && !ctrl.disabled) {
      let val = Number(ctrl.value || 0) + delta;
      if (val < 0) val = 0;
      ctrl.setValue(val);
    }
  }
}
