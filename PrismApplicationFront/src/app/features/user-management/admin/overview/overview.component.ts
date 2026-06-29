import { Component, OnInit, AfterViewInit, ViewChild, ElementRef, Inject, PLATFORM_ID } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import Chart from 'chart.js/auto';
import { UserService, User } from '../../../../services/user.service';
import { AuthService } from '../../../../services/auth.service';
import { ReferenceDataService } from '../../../../services/reference-data.service';
import { forkJoin } from 'rxjs';
import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import { Router } from '@angular/router';

@Component({
  selector: 'app-user-management-overview',
  templateUrl: './overview.component.html',
  styleUrl: './overview.component.css'
})
export class UserManagementOverviewComponent implements OnInit, AfterViewInit {
  @ViewChild('roleChart') roleChartCanvas!: ElementRef;
  @ViewChild('growthChart') growthChartCanvas!: ElementRef;

  users: User[] = [];
  filteredUsers: User[] = [];
  establishments: any[] = [];
  loading = true;
  adminEstablishment: any = null;
  currentTime = new Date();

  filters = { role: '', dateRange: 'all' };

  stats = { total: 0, active: 0, blocked: 0, pending: 0, students: 0, teachers: 0, admins: 0 };

  private charts: { [key: string]: Chart } = {};

  constructor(
    @Inject(PLATFORM_ID) private platformId: Object,
    private userService: UserService,
    private authService: AuthService,
    private refService: ReferenceDataService,
    public router: Router
  ) {}

  ngOnInit(): void {
    setInterval(() => this.currentTime = new Date(), 1000);
    this.loadData();
  }

  ngAfterViewInit(): void {}

  loadData() {
    this.loading = true;
    forkJoin({
      users: this.userService.getAll(0),
      estab: this.refService.getEstablishments()
    }).subscribe({
      next: (res) => {
        const session = this.authService.getUserSession();
        const adminId = (session as any)?.id;
        const adminUser = res.users.find((u: any) => u.id === adminId);
        const estId = (adminUser as any)?.establishment?.id ?? null;
        this.adminEstablishment = (adminUser as any)?.establishment ?? null;

        // Filter by admin's establishment
        this.users = estId
          ? res.users.filter((u: any) =>
              u.establishment?.id === estId ||
              u.department?.establishment?.id === estId
            )
          : res.users;

        this.establishments = res.estab;
        this.applyFilters();
        this.loading = false;

        setTimeout(() => {
          if (isPlatformBrowser(this.platformId)) this.initCharts();
        }, 100);
      },
      error: () => { this.loading = false; }
    });
  }

  applyFilters() {
    this.filteredUsers = this.users.filter(user => {
      const matchRole = !this.filters.role || user.role === this.filters.role;
      let matchDate = true;
      if (this.filters.dateRange !== 'all' && user.dateCreation) {
        const diff = Math.floor((Date.now() - new Date(user.dateCreation).getTime()) / 86400000);
        if (this.filters.dateRange === '7d') matchDate = diff <= 7;
        else if (this.filters.dateRange === '30d') matchDate = diff <= 30;
        else if (this.filters.dateRange === '90d') matchDate = diff <= 90;
      }
      return matchRole && matchDate;
    });
    this.calculateStats();
    if (this.charts['role']) this.updateCharts();
  }

  calculateStats() {
    const u = this.filteredUsers;
    this.stats = {
      total:    u.length,
      active:   u.filter(x => x.statut === 'ACTIVE').length,
      blocked:  u.filter(x => x.statut === 'BLOCKED').length,
      pending:  u.filter(x => x.statut === 'PENDING').length,
      students: u.filter(x => x.role === 'ETUDIANT').length,
      teachers: u.filter(x => x.role === 'ENSEIGNANT').length,
      admins:   u.filter(x => x.role === 'ADMIN').length,
    };
  }

  getRecentUsers() {
    return [...this.filteredUsers]
      .sort((a, b) => new Date(b.dateCreation || 0).getTime() - new Date(a.dateCreation || 0).getTime())
      .slice(0, 6);
  }

  getInitials(user: User): string {
    return ((user.prenom?.[0] || '') + (user.nom?.[0] || '')).toUpperCase();
  }

  getRoleBadgeClass(role: string | undefined): string {
    switch (role) {
      case 'ADMIN': return 'role-admin';
      case 'ENSEIGNANT': return 'role-teacher';
      case 'ETUDIANT': return 'role-student';
      default: return 'role-default';
    }
  }

  getStatusClass(statut: string | undefined): string {
    switch (statut) {
      case 'ACTIVE': return 'status-active';
      case 'PENDING': return 'status-pending';
      case 'BLOCKED': return 'status-blocked';
      default: return 'status-default';
    }
  }

  initCharts() {
    Object.values(this.charts).forEach(c => c.destroy());
    this.charts = {};

    // Role doughnut
    if (this.roleChartCanvas?.nativeElement) {
      this.charts['role'] = new Chart(this.roleChartCanvas.nativeElement, {
        type: 'doughnut',
        data: {
          labels: ['Students', 'Teachers', 'Admins'],
          datasets: [{
            data: [this.stats.students, this.stats.teachers, this.stats.admins],
            backgroundColor: ['#6366f1', '#f59e0b', '#10b981'],
            borderWidth: 0,
            hoverOffset: 8
          }]
        },
        options: {
          cutout: '72%',
          plugins: {
            legend: {
              position: 'bottom',
              labels: { padding: 20, font: { size: 12, weight: 'bold' }, color: '#64748b' }
            }
          },
          animation: { animateScale: true }
        }
      });
    }

    // Growth line
    if (this.growthChartCanvas?.nativeElement) {
      const timeData = this.getTimeSeriesData();
      this.charts['growth'] = new Chart(this.growthChartCanvas.nativeElement, {
        type: 'bar',
        data: {
          labels: timeData.labels,
          datasets: [{
            label: 'Registrations',
            data: timeData.values,
            backgroundColor: (ctx) => {
              const g = ctx.chart.ctx.createLinearGradient(0, 0, 0, 300);
              g.addColorStop(0, 'rgba(99,102,241,0.9)');
              g.addColorStop(1, 'rgba(99,102,241,0.1)');
              return g;
            },
            borderRadius: 8,
            borderSkipped: false,
          }]
        },
        options: {
          plugins: { legend: { display: false } },
          scales: {
            y: { beginAtZero: true, grid: { color: '#f1f5f9' }, ticks: { color: '#94a3b8' } },
            x: { grid: { display: false }, ticks: { color: '#94a3b8', maxRotation: 45 } }
          }
        }
      });
    }
  }

  updateCharts() { this.initCharts(); }

  private getTimeSeriesData() {
    const counts: { [key: string]: number } = {};
    for (let i = 13; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      counts[d.toLocaleDateString('fr-FR', { day: '2-digit', month: 'short' })] = 0;
    }
    this.filteredUsers.forEach(u => {
      if (u.dateCreation) {
        const key = new Date(u.dateCreation).toLocaleDateString('fr-FR', { day: '2-digit', month: 'short' });
        if (counts[key] !== undefined) counts[key]++;
      }
    });
    return { labels: Object.keys(counts), values: Object.values(counts) };
  }

  async generateReport() {
    if (!isPlatformBrowser(this.platformId)) return;
    this.loading = true;
    
    try {
      const pdf = new jsPDF('l', 'mm', 'a4');
      const w = pdf.internal.pageSize.getWidth();
      
      // Modern Header Design (English)
      const navyBlue = [15, 23, 42]; // Slate 900 / Navy feel
      pdf.setFillColor(15, 23, 42); 
      pdf.rect(0, 0, w, 30, 'F');
      
      pdf.setTextColor(255, 255, 255);
      pdf.setFont('helvetica', 'bold');
      pdf.setFontSize(24);
      pdf.text('PRISM - User Management Report', 15, 15);
      
      pdf.setFontSize(10);
      pdf.setFont('helvetica', 'normal');
      const establishmentName = this.adminEstablishment?.name || this.adminEstablishment?.nom || 'Global Platform';
      pdf.text(`Official Analytics for: ${establishmentName}`, 15, 22);
      
      // Filter & Summary Section
      pdf.setTextColor(30, 41, 59); 
      pdf.setFont('helvetica', 'bold');
      pdf.setFontSize(14);
      const roleFilter = this.filters.role || 'All Roles';
      const roleDisplay = roleFilter === 'ENSEIGNANT' ? 'Teachers' : roleFilter === 'ETUDIANT' ? 'Students' : roleFilter === 'ADMIN' ? 'Administrators' : 'General';
      
      pdf.text(`Summary: ${roleDisplay} Overview`, 15, 45);
      
      // Modern KPI Boxes (Textual)
      pdf.setFontSize(10);
      pdf.setFont('helvetica', 'bold');
      pdf.text(`Total: ${this.stats.total}`, 15, 52);
      pdf.setTextColor(16, 185, 129); // Emerald 500
      pdf.text(`Active: ${this.stats.active}`, 40, 52);
      pdf.setTextColor(245, 158, 11); // Amber 500
      pdf.text(`Pending: ${this.stats.pending}`, 70, 52);
      pdf.setTextColor(244, 63, 94);  // Rose 500
      pdf.text(`Blocked: ${this.stats.blocked}`, 105, 52);

      // Data Table with Colored Statuses
      const tableData = this.filteredUsers.map(user => [
        `${user.prenom || ''} ${user.nom || ''}`,
        user.email || 'N/A',
        user.role === 'ETUDIANT' ? 'Student' : user.role === 'ENSEIGNANT' ? 'Teacher' : user.role === 'ADMIN' ? 'Admin' : (user.role || 'N/A'),
        user.statut || 'N/A',
        user.dateCreation ? new Date(user.dateCreation).toLocaleDateString('en-US') : 'N/A'
      ]);

      autoTable(pdf, {
        startY: 60,
        head: [['Full Name', 'Email Address', 'Role', 'Status', 'Registration Date']],
        body: tableData,
        theme: 'striped',
        headStyles: { fillColor: [15, 23, 42], textColor: 255, fontStyle: 'bold' },
        alternateRowStyles: { fillColor: [248, 250, 252] },
        styles: { fontSize: 9, cellPadding: 4 },
        margin: { left: 15, right: 15 },
        didDrawCell: (data: any) => {
          if (data.section === 'body' && data.column.index === 3) {
            const status = String(data.cell.raw || '');
            if (status === 'ACTIVE') pdf.setTextColor(16, 185, 129);
            else if (status === 'PENDING') pdf.setTextColor(245, 158, 11);
            else if (status === 'BLOCKED') pdf.setTextColor(244, 63, 94);
          }
        }
      });

      // Footer safely placed under the table or at the bottom if table fails
      const finalY = (pdf as any).lastAutoTable?.finalY || 180;
      const session = this.authService.getUserSession();
      const adminName = session ? `${session.prenom || ''} ${session.nom || ''}`.trim() : 'Administrator';
      const currentTimeStr = new Date().toLocaleString('en-US', { dateStyle: 'medium', timeStyle: 'short' });
      
      pdf.setTextColor(0, 0, 128); // Navy Blue
      pdf.setFont('helvetica', 'bold');
      pdf.setFontSize(10);
      pdf.text(`Generated by: ${adminName} - On: ${currentTimeStr}`, 15, finalY + 10);
      
      pdf.save(`PRISM_User_Report_${new Date().toISOString().slice(0,10)}.pdf`);
      alert('Success: Your analytical report has been generated.');
      
    } catch (error) {
      console.error('Error generating PDF:', error);
      alert('An error occurred while creating the report.');
    } finally {
      this.loading = false;
    }
  }
}