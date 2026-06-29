import { Component, OnInit } from '@angular/core';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';

@Component({
  selector: 'app-support-form',
  templateUrl: './support-form.component.html',
  styleUrls: ['./support-form.component.css']
})
export class SupportFormComponent implements OnInit {
  supportForm!: FormGroup;
  isSubmitting = false;
  showSuccess = false;
  pdfPreview: string | null = null;
  imagePreview: string | null = null;

  subjects = [
    'Technical Issue',
    'Academic Inquiry',
    'Financial Aid',
    'Internship Application',
    'Course Enrollment',
    'Other'
  ];

  constructor(private fb: FormBuilder) {}

  ngOnInit(): void {
    this.supportForm = this.fb.group({
      fullName: ['', [Validators.required, Validators.minLength(3)]],
      studentId: ['', [Validators.required, Validators.pattern(/^[A-Z]{2}\d{6}$/)]],
      email: ['', [Validators.required, Validators.email]],
      subject: ['', Validators.required],
      priority: ['medium', Validators.required],
      preferredDate: ['', Validators.required],
      message: ['', [Validators.required, Validators.minLength(10), Validators.maxLength(500)]],
      agreement: [false, Validators.requiredTrue]
    });
  }

  onFileChange(event: any, type: string): void {
    const file = event.target.files[0];
    if (!file) return;

    if (type === 'pdf') {
      if (file.type !== 'application/pdf') {
        alert('Please upload a PDF file.');
        return;
      }
      this.pdfPreview = file.name;
    } else if (type === 'image') {
      if (!file.type.startsWith('image/')) {
        alert('Please upload an image file.');
        return;
      }
      const reader = new FileReader();
      reader.onload = () => {
        this.imagePreview = reader.result as string;
      };
      reader.readAsDataURL(file);
    }
  }

  removeFile(type: string): void {
    if (type === 'pdf') this.pdfPreview = null;
    if (type === 'image') this.imagePreview = null;
  }

  onSubmit(): void {
    if (this.supportForm.valid) {
      this.isSubmitting = true;
      
      const formData = {
        ...this.supportForm.value,
        pdfAttached: !!this.pdfPreview,
        imageAttached: !!this.imagePreview
      };

      // Simulate API call
      setTimeout(() => {
        console.log('Form Submitted:', formData);
        this.isSubmitting = false;
        this.showSuccess = true;
        this.supportForm.reset({ priority: 'medium', agreement: false });
        this.pdfPreview = null;
        this.imagePreview = null;
        
        // Hide success message after 5 seconds
        setTimeout(() => this.showSuccess = false, 5000);
      }, 2000);
    } else {
      Object.keys(this.supportForm.controls).forEach(key => {
        const control = this.supportForm.get(key);
        control?.markAsTouched();
      });
    }
  }

  get f() { return this.supportForm.controls; }
}
