import { Component, OnInit } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { DomSanitizer, SafeResourceUrl } from '@angular/platform-browser';
import { UserService, User } from '../../../../services/user.service';

@Component({
  selector: 'app-user-detail',
  templateUrl: './user-detail.component.html',
  styleUrls: ['./user-detail.component.css']
})
export class UserDetailComponent implements OnInit {

  user: User | null = null;
  loading = true;
  errorMsg = '';

  readonly uploadsBaseUrl = 'https://tableful-musky-severity.ngrok-free.dev/uploads/';

  previewUrl: SafeResourceUrl | string | null = null;
  previewType: 'pdf' | 'image' | null = null;
  showPreviewModal = false;
avatarUrl: any;
form: any;

  constructor(
    private route: ActivatedRoute,
    private router: Router,
    private userService: UserService,
    private sanitizer: DomSanitizer
  ) {}

  ngOnInit(): void {
    const id = Number(this.route.snapshot.paramMap.get('id'));

    if (!id || isNaN(id)) {
      this.errorMsg = 'Invalid ID';
      this.loading = false;
      return;
    }

    this.userService.getById(id).subscribe({
      next: (data) => {
        // If cv/diploma show as null, look for the real field names here
        console.log('USER API RESPONSE:', JSON.stringify(data, null, 2));

        if (!data) {
          this.errorMsg = 'User not found';
          this.user = null;
        } else {
          this.user = data;
        }

        this.loading = false;
      },
      error: (err) => {
        console.error(err);
        this.errorMsg = 'Server error or user not found';
        this.loading = false;
      }
    });
  }
getFileUrl(filename: string | undefined): string | null {
  if (!filename) return null;
  // Si c'est déjà une data URL ou URL complète, retourner tel quel
  if (filename.startsWith('data:') || filename.startsWith('http')) return filename;
  return `${this.uploadsBaseUrl}${filename}`;
}
  isPdf(filename: string | undefined): boolean {
    return !!filename && filename.toLowerCase().endsWith('.pdf');
  }

  isImage(filename: string | undefined): boolean {
    if (!filename) return false;
    const lower = filename.toLowerCase();
    return lower.endsWith('.jpg') || lower.endsWith('.jpeg') ||
           lower.endsWith('.png') || lower.endsWith('.webp');
  }

  openPreview(filename: string | undefined) {
  if (!filename) return;

  // Image ou PDF base64
  if (filename.startsWith('data:image')) {
    this.previewUrl = this.sanitizer.bypassSecurityTrustUrl(filename);
    this.previewType = 'image';
    this.showPreviewModal = true;
    return;
  }

  if (filename.startsWith('data:application/pdf')) {
    this.previewUrl = this.sanitizer.bypassSecurityTrustResourceUrl(filename);
    this.previewType = 'pdf';
    this.showPreviewModal = true;
    return;
  }

  // Fichier serveur → fetch en blob pour éviter le blocage iframe
  const url = this.getFileUrl(filename)!;

  fetch(url)
    .then(res => res.blob())
    .then(blob => {
      const blobUrl = URL.createObjectURL(blob);
      if (this.isPdf(filename)) {
        this.previewUrl = this.sanitizer.bypassSecurityTrustResourceUrl(blobUrl);
        this.previewType = 'pdf';
      } else {
        this.previewUrl = this.sanitizer.bypassSecurityTrustUrl(blobUrl);
        this.previewType = 'image';
      }
      this.showPreviewModal = true;
    })
    .catch(err => {
      console.error('Preview error:', err);
    });
}
  
closePreview() {
  // Libère la mémoire du blob URL
  if (this.previewUrl) {
    const url = (this.previewUrl as any)?.changingThisBreaksApplicationSecurity;
    if (url?.startsWith('blob:')) URL.revokeObjectURL(url);
  }
  this.showPreviewModal = false;
  this.previewUrl = null;
  this.previewType = null;
}

get establishmentName(): string {
  if (!this.user) return '---';
  const u = this.user as any;
  return u.establishmentName || u.establishment?.nom || u.establishment?.name || '---';
}

get departmentName(): string {
  if (!this.user) return '---';
  const u = this.user as any;
  return u.departmentName || u.department?.name || u.department?.nom || '---';
}

get gradeName(): string {
  if (!this.user) return '---';
  const u = this.user as any;
  return u.gradeName || u.grade?.name || '---';
}

get serviceName(): string {
  if (!this.user) return '---';
  const u = this.user as any;
  return u.service || '---';
}

get startDate(): string {
  if (!this.user) return '---';
  const u = this.user as any;
  return u.datePrisePoste || '---';
}

  downloadFile(filename: string | undefined) {
    const url = this.getFileUrl(filename);
    if (!url) return;

    const a = document.createElement('a');
    a.href = url as string;
    a.download = filename ?? 'file';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  }

  goBack() {
    this.router.navigate(['/admin/users']);
  }

  onEdit() {
    if (this.user?.id) {
      this.router.navigate(['/admin/users', this.user.id, 'edit']);
    }
  }
}