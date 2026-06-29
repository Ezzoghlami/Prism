import { AbstractControl, ValidationErrors, ValidatorFn, Validators } from '@angular/forms';

/** Practical format for institutional addresses (local@domain.tld). */
const EVENT_PROPOSER_EMAIL_REGEX =
  /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?(?:\.[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?)+$/;

export function trimmedEmailRequiredValidator(): ValidatorFn {
  return (control: AbstractControl): ValidationErrors | null => {
    const v = control.value;
    if (v == null || String(v).trim() === '') {
      return { required: true };
    }
    return null;
  };
}

export function eventProposerEmailFormatValidator(): ValidatorFn {
  return (control: AbstractControl): ValidationErrors | null => {
    const v = control.value;
    if (v == null || String(v).trim() === '') {
      return null;
    }
    const trimmed = String(v).trim();
    return EVENT_PROPOSER_EMAIL_REGEX.test(trimmed) ? null : { email: true };
  };
}

/** Validators for contact email on event suggestions (student + prof). */
export const EVENT_PROPOSER_EMAIL_VALIDATORS: ValidatorFn[] = [
  trimmedEmailRequiredValidator(),
  Validators.maxLength(254),
  eventProposerEmailFormatValidator()
];

export function normalizeEmailProposer(value: unknown): string {
  if (value == null) {
    return '';
  }
  return String(value).trim();
}
