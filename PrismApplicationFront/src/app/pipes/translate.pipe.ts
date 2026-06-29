import { Pipe, PipeTransform, OnDestroy, ChangeDetectorRef } from '@angular/core';
import { TranslationService } from '../services/translation.service';
import { Subscription } from 'rxjs';

@Pipe({
  name: 'translate',
  pure: false
})
export class TranslatePipe implements PipeTransform, OnDestroy {
  private value: string = '';
  private lastKey: string = '';
  private sub: Subscription;

  constructor(private translationService: TranslationService, private cd: ChangeDetectorRef) {
    this.sub = this.translationService.currentLang$.subscribe(() => {
      if (this.lastKey) {
        this.value = this.translationService.translate(this.lastKey);
        this.cd.markForCheck();
      }
    });
  }

  transform(key: string): string {
    if (!key) return '';
    if (key !== this.lastKey) {
      this.lastKey = key;
      this.value = this.translationService.translate(key);
    }
    return this.value;
  }

  ngOnDestroy() {
    if (this.sub) this.sub.unsubscribe();
  }
}
