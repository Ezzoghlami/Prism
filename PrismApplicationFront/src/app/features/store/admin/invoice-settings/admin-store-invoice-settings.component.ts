import { AfterViewChecked, Component, ElementRef, Inject, OnInit, PLATFORM_ID, ViewChild } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { AdminStoreApiService } from '../admin-store-api.service';
import {
  InvoiceCountryVatRule,
  InvoicePaymentVatRule,
  InvoicePdfSettings,
  PaymentMethod,
} from '../../../../services/prism-api.service';
import { resolveStoreImageUrl } from '../../../store/store-image.util';

type InvoiceMode = 'AUTOMATIC' | 'MANUAL';

@Component({
  selector: 'app-admin-store-invoice-settings',
  templateUrl: './admin-store-invoice-settings.component.html',
  styleUrls: ['./admin-store-invoice-settings.component.css'],
})
export class AdminStoreInvoiceSettingsComponent implements OnInit, AfterViewChecked {
  @ViewChild('signatureCanvas') signatureCanvas?: ElementRef<HTMLCanvasElement>;

  readonly paymentMethods: PaymentMethod[] = ['CASH', 'STRIPE', 'PAYPAL', 'BANK_TRANSFER', 'OFFLINE'];

  loading = true;
  saving = false;
  previewing = false;
  logoUploading = false;
  logoRemoving = false;
  message = '';
  error = '';
  activeTab: InvoiceMode = 'AUTOMATIC';
  settings: InvoicePdfSettings = this.defaultSettings();

  logoPreviewUrl: string | null = null;
  signaturePreviewUrl: string | null = null;
  showCountryRules = false;

  private isDrawing = false;
  private hasInk = false;
  private canvasReady = false;

  constructor(
    private adminApi: AdminStoreApiService,
    @Inject(PLATFORM_ID) private platformId: object
  ) {}

  ngOnInit(): void {
    if (!isPlatformBrowser(this.platformId)) {
      return;
    }
    this.load();
  }

  ngAfterViewChecked(): void {
    if (this.activeTab === 'MANUAL') {
      this.ensureCanvasReady();
    }
  }

  load(): void {
    this.loading = true;
    this.error = '';
    this.adminApi.getInvoiceSettings().subscribe({
      next: (res) => {
        this.settings = this.normalizeSettings(res);
        this.activeTab = this.settings.mode;
        this.logoPreviewUrl = resolveStoreImageUrl(this.settings.logoClasspath) ?? null;
        this.signaturePreviewUrl = this.settings.signatureDataUrl || null;
        this.showCountryRules = this.settings.countryVatRules.length > 0;
        this.loading = false;
      },
      error: () => {
        this.error = 'Unable to load invoice settings.';
        this.loading = false;
      },
    });
  }

  selectTab(tab: InvoiceMode): void {
    this.activeTab = tab;
    this.settings.mode = tab;
    if (tab === 'MANUAL') {
      this.canvasReady = false;
      setTimeout(() => this.ensureCanvasReady());
    }
  }

  save(): void {
    if (!this.settings.companyName.trim()) {
      this.error = 'Company name is required.';
      return;
    }
    if (!this.settings.currencyLabel.trim()) {
      this.error = 'Currency label is required.';
      return;
    }
    this.saving = true;
    this.error = '';
    this.message = '';
    const payload: InvoicePdfSettings = {
      ...this.settings,
      paymentMethodVatRulesJson: JSON.stringify(this.settings.paymentVatRules),
      countryVatRulesJson: JSON.stringify(this.settings.countryVatRules),
    };
    this.adminApi.updateInvoiceSettings(payload).subscribe({
      next: (res) => {
        this.saving = false;
        this.settings = this.normalizeSettings(res);
        this.logoPreviewUrl = resolveStoreImageUrl(this.settings.logoClasspath) ?? null;
        this.signaturePreviewUrl = this.settings.signatureDataUrl || null;
        this.canvasReady = false;
        this.message = 'Invoice settings saved successfully.';
      },
      error: () => {
        this.saving = false;
        this.error = 'Failed to save invoice settings.';
      },
    });
  }

  preview(): void {
    this.previewing = true;
    this.error = '';
    this.adminApi.previewInvoiceSettings(this.settings).subscribe({
      next: (blob) => {
        this.previewing = false;
        const url = URL.createObjectURL(blob);
        window.open(url, '_blank');
      },
      error: () => {
        this.previewing = false;
        this.error = 'Invoice preview failed.';
      },
    });
  }

  addPaymentRule(): void {
    this.settings.paymentVatRules = [
      ...this.settings.paymentVatRules,
      { paymentMethod: 'OFFLINE', vatRatePercent: this.settings.vatRatePercent, label: 'Offline', active: true },
    ];
  }

  removePaymentRule(idx: number): void {
    this.settings.paymentVatRules = this.settings.paymentVatRules.filter((_, i) => i !== idx);
  }

  addCountryRule(): void {
    this.settings.countryVatRules = [
      ...this.settings.countryVatRules,
      { countryCode: 'TN', vatRatePercent: this.settings.vatRatePercent, label: 'Country', active: true },
    ];
    this.showCountryRules = true;
  }

  removeCountryRule(idx: number): void {
    this.settings.countryVatRules = this.settings.countryVatRules.filter((_, i) => i !== idx);
  }

  onLogoFileSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    if (!file) {
      return;
    }
    this.logoUploading = true;
    this.error = '';
    this.adminApi.uploadInvoiceLogo(file).subscribe({
      next: (res) => {
        this.logoUploading = false;
        this.settings = this.normalizeSettings(res);
        this.logoPreviewUrl = resolveStoreImageUrl(this.settings.logoClasspath) ?? null;
        this.message = 'Logo uploaded successfully.';
        input.value = '';
      },
      error: () => {
        this.logoUploading = false;
        this.error = 'Failed to upload logo.';
      },
    });
  }

  removeLogo(): void {
    this.logoRemoving = true;
    this.error = '';
    this.adminApi.removeInvoiceLogo().subscribe({
      next: (res) => {
        this.logoRemoving = false;
        this.settings = this.normalizeSettings(res);
        this.logoPreviewUrl = null;
        this.message = 'Logo removed.';
      },
      error: () => {
        this.logoRemoving = false;
        this.error = 'Failed to remove logo.';
      },
    });
  }

  onPointerDown(event: PointerEvent): void {
    const canvas = this.signatureCanvas?.nativeElement;
    if (!canvas) return;
    canvas.setPointerCapture(event.pointerId);
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const point = this.pointerToCanvas(event, canvas);
    ctx.beginPath();
    ctx.moveTo(point.x, point.y);
    this.isDrawing = true;
  }

  onPointerMove(event: PointerEvent): void {
    if (!this.isDrawing) return;
    const canvas = this.signatureCanvas?.nativeElement;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const point = this.pointerToCanvas(event, canvas);
    ctx.lineTo(point.x, point.y);
    ctx.stroke();
    this.hasInk = true;
  }

  onPointerUp(event: PointerEvent): void {
    const canvas = this.signatureCanvas?.nativeElement;
    if (canvas) {
      canvas.releasePointerCapture(event.pointerId);
    }
    this.isDrawing = false;
    this.captureSignatureDataUrl();
  }

  clearSignature(): void {
    const canvas = this.signatureCanvas?.nativeElement;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    this.hasInk = false;
    this.settings.signatureDataUrl = '';
    this.signaturePreviewUrl = null;
  }

  reSign(): void {
    this.clearSignature();
    this.message = 'Signature pad cleared. You can sign again.';
  }

  private captureSignatureDataUrl(): void {
    const canvas = this.signatureCanvas?.nativeElement;
    if (!canvas || !this.hasInk) {
      return;
    }
    const dataUrl = canvas.toDataURL('image/png');
    this.settings.signatureDataUrl = dataUrl;
    this.signaturePreviewUrl = dataUrl;
    this.settings.showSignature = true;
  }

  private ensureCanvasReady(): void {
    if (this.canvasReady) return;
    const canvas = this.signatureCanvas?.nativeElement;
    if (!canvas) return;
    const ratio = window.devicePixelRatio || 1;
    const width = Math.max(canvas.clientWidth || 560, 560);
    const height = Math.max(canvas.clientHeight || 160, 160);
    canvas.width = Math.floor(width * ratio);
    canvas.height = Math.floor(height * ratio);
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.scale(ratio, ratio);
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.lineWidth = 2.2;
    ctx.strokeStyle = '#0f172a';
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, width, height);
    if (this.settings.signatureDataUrl) {
      const img = new Image();
      img.onload = () => {
        ctx.clearRect(0, 0, width, height);
        ctx.drawImage(img, 0, 0, width, height);
        this.hasInk = true;
      };
      img.src = this.settings.signatureDataUrl;
    }
    this.canvasReady = true;
  }

  private pointerToCanvas(event: PointerEvent, canvas: HTMLCanvasElement): { x: number; y: number } {
    const rect = canvas.getBoundingClientRect();
    return { x: event.clientX - rect.left, y: event.clientY - rect.top };
  }

  private normalizeSettings(res?: Partial<InvoicePdfSettings>): InvoicePdfSettings {
    const base = this.defaultSettings();
    const merged = {
      ...base,
      ...(res ?? {}),
      mode: (res?.mode ?? base.mode) === 'MANUAL' ? 'MANUAL' : 'AUTOMATIC',
    } as InvoicePdfSettings;

    merged.paymentVatRules = this.normalizePaymentRules(res, merged);
    merged.countryVatRules = this.normalizeCountryRules(res, merged);
    merged.signatureDataUrl = merged.signatureDataUrl ?? '';
    merged.logoClasspath = merged.logoClasspath ?? '';
    return merged;
  }

  private normalizePaymentRules(
    res: Partial<InvoicePdfSettings> | undefined,
    merged: InvoicePdfSettings
  ): InvoicePaymentVatRule[] {
    if (Array.isArray(res?.paymentVatRules) && res?.paymentVatRules.length) {
      return res.paymentVatRules.map((r) => ({
        paymentMethod: r.paymentMethod,
        vatRatePercent: Number(r.vatRatePercent ?? merged.vatRatePercent),
        label: r.label ?? r.paymentMethod,
        active: r.active !== false,
      }));
    }
    return this.defaultPaymentRules(merged.vatRatePercent);
  }

  private normalizeCountryRules(
    res: Partial<InvoicePdfSettings> | undefined,
    merged: InvoicePdfSettings
  ): InvoiceCountryVatRule[] {
    if (Array.isArray(res?.countryVatRules)) {
      return res.countryVatRules.map((r) => ({
        countryCode: (r.countryCode ?? 'TN').toUpperCase(),
        vatRatePercent: Number(r.vatRatePercent ?? merged.vatRatePercent),
        label: r.label ?? r.countryCode ?? 'Country',
        active: r.active !== false,
      }));
    }
    return [
      { countryCode: 'TN', vatRatePercent: merged.vatRatePercent, label: 'Tunisia', active: true },
      { countryCode: 'FR', vatRatePercent: 20, label: 'France', active: true },
    ];
  }

  private defaultSettings(): InvoicePdfSettings {
    return {
      vatRatePercent: 19,
      mode: 'AUTOMATIC',
      companyName: '',
      companyLine1: '',
      companyLine2: '',
      companyWebsite: '',
      matriculeFiscal: '',
      companyEmail: '',
      companyPhone: '',
      logoClasspath: '',
      signatureImageClasspath: '',
      stampImageClasspath: '',
      invoicePrefix: 'INV',
      signatureText: 'Store Administration',
      signatureDataUrl: '',
      signatureSignedBy: '',
      signatureSignedAt: '',
      defaultPaymentLabel: 'Card / Stripe',
      showVatBreakdown: true,
      showCompanyLogo: true,
      showSignature: true,
      showLegalNote: true,
      showPaymentDetails: true,
      footerNotes: '',
      customLegalText: '',
      paymentVatRules: this.defaultPaymentRules(19),
      countryVatRules: [
        { countryCode: 'TN', vatRatePercent: 19, label: 'Tunisia', active: true },
        { countryCode: 'FR', vatRatePercent: 20, label: 'France', active: true },
      ],
      paymentMethodVatRulesJson: '',
      countryVatRulesJson: '',
      currencyLabel: 'TND',
      thankYouMessage: 'Merci pour votre confiance.',
    };
  }

  private defaultPaymentRules(defaultVat: number): InvoicePaymentVatRule[] {
    return this.paymentMethods.map((method) => ({
      paymentMethod: method,
      vatRatePercent: defaultVat,
      label: method.replace('_', ' '),
      active: true,
    }));
  }
}
