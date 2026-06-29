import { Component, OnInit, OnDestroy, AfterViewInit, ViewChild, ElementRef, NgZone } from '@angular/core';
import { FormBuilder, FormGroup, Validators, AbstractControl, ValidationErrors, ValidatorFn } from '@angular/forms';
import { Router } from '@angular/router';
import { Subscription, fromEvent, EMPTY } from 'rxjs';
import { debounceTime, distinctUntilChanged, map, switchMap } from 'rxjs/operators';
import { EventService, Establishment } from '../../../../services/event.service';
import { AuthService } from '../../../../services/auth.service';
import {
  EVENT_PROPOSER_EMAIL_VALIDATORS,
  normalizeEmailProposer
} from '../../validators/event-proposer-email.validators';

@Component({
  selector: 'app-prof-suggestion-create',
  templateUrl: './prof-suggestion-create.component.html',
  standalone: false,
  styles: []
})
export class ProfSuggestionCreateComponent implements OnInit, AfterViewInit, OnDestroy {

  @ViewChild('descriptionRef') descriptionRef!: ElementRef<HTMLTextAreaElement>;

  suggestionForm: FormGroup;
  establishments: Establishment[] = [];
  isLoading = false;
  isSaving = false;
  errorMessage: string | null = null;
  successMessage: string | null = null;
  userId = 0;

  imageSafetyStatus: 'UNCHECKED' | 'CHECKING' | 'SAFE' | 'BLOCKED' | 'ERROR' = 'UNCHECKED';
  localImagePreview: string | ArrayBuffer | null = null;
  descriptionSafetyStatus: 'UNCHECKED' | 'CHECKING' | 'SAFE' | 'CONTAINS_BAD_WORDS' = 'UNCHECKED';
  badWords: string[] = [];

  private inputSub!: Subscription;

  constructor(
    private fb: FormBuilder,
    private eventService: EventService,
    private router: Router,
    private ngZone: NgZone,
    private authService: AuthService
  ) {
    this.suggestionForm = this.fb.group({
      title: ['', [Validators.required, Validators.minLength(5)]],
      description: ['', [Validators.required, Validators.minLength(20)]],
      type: ['ONSITE', Validators.required],
      establishmentId: [null, Validators.required],
      eventDate: ['', [Validators.required, futureDateValidator()]],
      isPaid: [false],
      pricePerTicket: [{ value: 0, disabled: true }],
      maxTickets: [{ value: 0, disabled: true }],
      emailProposer: ['', EVENT_PROPOSER_EMAIL_VALIDATORS],
      imageUrl: [''],
      proposerComment: ['']
    });
  }

  ngOnInit(): void {
    this.authService.currentUser$.subscribe((user: any) => {
      if (user?.id) {
        this.userId = user.id;
        this.suggestionForm.patchValue({ emailProposer: user.email });
      }
    });
    this.loadEstablishments();
    this.setupPaidListener();
  }

  ngAfterViewInit(): void {
    this.ngZone.runOutsideAngular(() => {
      this.inputSub = fromEvent<InputEvent>(this.descriptionRef.nativeElement, 'input').pipe(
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

  ngOnDestroy(): void {
    this.inputSub?.unsubscribe();
  }

  loadEstablishments(): void {
    this.isLoading = true;
    this.eventService.getAllEstablishments().subscribe({
      next: (data) => {
        this.establishments = data;
        this.isLoading = false;
      },
      error: (err) => {
        console.error(err);
        this.isLoading = false;
      }
    });
  }

  setupPaidListener(): void {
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

  get isSubmitBlocked(): boolean {
    const imageBlocked = this.imageSafetyStatus === 'CHECKING' || this.imageSafetyStatus === 'BLOCKED';
    const textBlocked  = this.descriptionSafetyStatus === 'CHECKING' || this.descriptionSafetyStatus === 'CONTAINS_BAD_WORDS';
    const noUser       = !this.userId || this.userId === 0;
    return this.isSaving || this.suggestionForm.invalid || imageBlocked || textBlocked || noUser;
  }

  trimEmailProposerOnBlur(): void {
    const c = this.suggestionForm.get('emailProposer');
    if (!c || typeof c.value !== 'string') {
      return;
    }
    c.setValue(c.value.trim(), { emitEvent: true });
  }

  onSubmit(): void {
    if (this.isSubmitBlocked) {
      this.suggestionForm.markAllAsTouched();
      return;
    }
    this.isSaving = true;
    this.errorMessage = null;
    const formValue = this.suggestionForm.getRawValue();
    const payload = {
      ...formValue,
      establishmentId: formValue.establishmentId ? Number(formValue.establishmentId) : null,
      emailProposer: normalizeEmailProposer(formValue.emailProposer),
      proposedById: this.userId
    };
    this.eventService.submitSuggestion(payload).subscribe({
      next: () => {
        this.isSaving = false;
        this.successMessage = 'Suggestion submitted successfully! Admin will review it soon.';
        setTimeout(() => this.router.navigate(['/prof/events/suggestions/my']), 2000);
      },
      error: (err) => {
        this.isSaving = false;
        console.error('Submission error:', err);
        const serverMsg = err.error?.message || err.message || 'Unknown error';
        this.errorMessage = `Failed to submit suggestion: ${serverMsg}`;
      }
    });
  }

  onFileSelected(event: any): void {
    const file = event.target.files[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (e: any) => {
        const base64Str = e.target.result;
        
        // Compress image before saving
        this.compressImage(base64Str, 800, 800).then(compressedBase64 => {
          this.localImagePreview = compressedBase64;
          this.suggestionForm.patchValue({ imageUrl: compressedBase64 });
          this.checkImageSafety(compressedBase64);
        });
      };
      reader.readAsDataURL(file);
    }
  }

  private compressImage(base64Str: string, maxWidth: number, maxHeight: number): Promise<string> {
    return new Promise((resolve) => {
      const img = new Image();
      img.src = base64Str;
      img.onload = () => {
        const canvas = document.createElement('canvas');
        let width = img.width;
        let height = img.height;

        if (width > height) {
          if (width > maxWidth) {
            height *= maxWidth / width;
            width = maxWidth;
          }
        } else {
          if (height > maxHeight) {
            width *= maxHeight / height;
            height = maxHeight;
          }
        }

        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        ctx?.drawImage(img, 0, 0, width, height);
        
        // Quality 0.7 for good balance between size and quality
        resolve(canvas.toDataURL('image/jpeg', 0.7));
      };
    });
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

export function futureDateValidator(): ValidatorFn {
  return (control: AbstractControl): ValidationErrors | null => {
    if (!control.value) return null;
    const selectedDate = new Date(control.value);
    const now = new Date();
    return selectedDate > now ? null : { pastDate: true };
  };
}
