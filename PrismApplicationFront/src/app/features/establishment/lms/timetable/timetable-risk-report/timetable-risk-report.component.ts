import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { TimetableService, TimetableRiskReport, TimetableRisk } from '../../../../../services/timetable.service';
import { SchoolClassService, SchoolClass } from '../../../../../services/school-class.service';
import { RoomService, Room } from '../../../../../services/room.service';

@Component({
  selector: 'app-timetable-risk-report',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink],
  template: `
    <div class="min-h-full rounded-3xl p-6 relative overflow-hidden bg-gradient-to-br from-indigo-50/50 via-purple-50/50 to-pink-50/50 dark:from-slate-900 dark:via-indigo-950/30 dark:to-slate-900">
      
      <!-- Ambient Background Glows -->
      <div class="absolute -top-32 -left-32 w-[600px] h-[600px] bg-rose-300/30 dark:bg-rose-600/20 rounded-full mix-blend-multiply dark:mix-blend-lighten filter blur-[100px] opacity-70 animate-blob"></div>
      <div class="absolute top-1/2 -right-32 w-[500px] h-[500px] bg-amber-300/30 dark:bg-amber-600/20 rounded-full mix-blend-multiply dark:mix-blend-lighten filter blur-[100px] opacity-70 animate-blob animation-delay-2000"></div>
      <div class="absolute -bottom-32 left-1/2 w-[600px] h-[600px] bg-indigo-300/30 dark:bg-indigo-600/20 rounded-full mix-blend-multiply dark:mix-blend-lighten filter blur-[100px] opacity-70 animate-blob animation-delay-4000"></div>

      <div class="relative z-10 max-w-7xl mx-auto space-y-8">
        
        <!-- Header Section -->
        <div class="flex flex-col md:flex-row md:items-center justify-between gap-6 p-6 rounded-3xl bg-white/60 dark:bg-slate-800/60 backdrop-blur-xl border border-white/50 dark:border-slate-700/50 shadow-[0_8px_30px_rgb(0,0,0,0.04)] dark:shadow-[0_8px_30px_rgb(0,0,0,0.2)]">
          <div class="flex items-center gap-5">
            <div class="h-16 w-16 rounded-2xl bg-gradient-to-tr from-rose-500 to-amber-500 flex items-center justify-center text-white shadow-lg shadow-rose-500/30 -rotate-3">
              <span class="material-icons text-3xl rotate-3">health_and_safety</span>
            </div>
            <div>
              <h2 class="text-3xl font-extrabold tracking-tight text-transparent bg-clip-text bg-gradient-to-r from-rose-900 to-amber-900 dark:from-rose-100 dark:to-amber-200 font-outfit">
                Timetable Risk Analysis
              </h2>
              <p class="text-sm font-bold text-slate-500 dark:text-slate-400 mt-1 uppercase tracking-widest">
                SYSTEM HEALTH & ANOMALY DETECTION
              </p>
            </div>
          </div>
          <div class="flex flex-wrap gap-3">
            <a [routerLink]="['/admin', 'establishments', establishmentId, 'calendar']" 
               class="group relative inline-flex items-center justify-center px-6 py-2.5 text-sm font-bold text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-800 rounded-xl shadow-sm hover:shadow-md border border-slate-200 dark:border-slate-700 hover:-translate-y-0.5 transition-all outline-none focus:ring-2 focus:ring-offset-2 focus:ring-rose-500 overflow-hidden">
              <div class="absolute inset-0 bg-slate-50 dark:bg-slate-700 translate-y-full group-hover:translate-y-0 transition-transform duration-300 ease-out"></div>
              <svg class="w-4 h-4 mr-2 relative z-10" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
                <path stroke-linecap="round" stroke-linejoin="round" d="M10.5 19.5L3 12m0 0l7.5-7.5M3 12h18" />
              </svg>
              <span class="relative z-10">Return Home</span>
            </a>
          </div>
        </div>

        <!-- Controls -->
        <div class="rounded-3xl bg-white/60 dark:bg-slate-800/60 backdrop-blur-xl border border-white/50 dark:border-slate-700/50 shadow-sm p-6 relative z-20">
          <div class="flex flex-col md:flex-row gap-4 items-end">
            <div class="flex-1 max-w-sm">
              <label class="block text-xs font-black text-slate-500 dark:text-slate-400 uppercase tracking-widest mb-2">Target Analysis Week (Monday)</label>
              <div class="relative">
                <input type="date" class="w-full px-4 py-3 rounded-xl bg-white/80 dark:bg-slate-900/80 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white font-medium focus:ring-2 focus:ring-rose-500 focus:border-rose-500 transition-all shadow-inner" [(ngModel)]="weekStart">
              </div>
            </div>
            <button class="relative group inline-flex items-center justify-center px-8 py-3 text-sm font-bold text-white transition-all duration-300 hover:-translate-y-1 focus:outline-none disabled:opacity-50 disabled:cursor-not-allowed disabled:transform-none" (click)="loadReport()" [disabled]="loading || !weekStart">
              <div class="absolute inset-0 rounded-xl bg-gradient-to-r from-rose-500 to-amber-500 shadow-lg shadow-rose-500/30 transition-all duration-300 group-hover:shadow-rose-500/50 z-0"></div>
              <div class="absolute inset-0 rounded-xl bg-white/20 translate-y-full group-hover:translate-y-0 transition-transform duration-300 ease-out z-0"></div>
              <span class="relative z-10 flex items-center">
                <svg *ngIf="loading" class="animate-spin -ml-1 mr-2 h-4 w-4 text-white" fill="none" viewBox="0 0 24 24"><circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4"></circle><path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path></svg>
                <span class="material-icons text-xl mr-2" *ngIf="!loading">troubleshoot</span>
                {{ loading ? 'SCANNING...' : 'RUN DIAGNOSTICS' }}
              </span>
            </button>
          </div>
        </div>

        <div *ngIf="errorMsg" class="p-4 rounded-2xl bg-red-500/10 backdrop-blur-md text-red-700 flex items-center gap-3 border border-red-500/20">
          <span class="material-icons text-red-500">error</span>
          <span class="font-bold">{{ errorMsg }}</span>
        </div>

        <div *ngIf="report && report.totals" class="space-y-8 animate-in fade-in slide-in-from-bottom-8 duration-700">
          
          <!-- Summary Cards -->
          <div class="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div class="rounded-3xl bg-indigo-50/80 dark:bg-indigo-900/30 backdrop-blur-md border border-indigo-100 dark:border-indigo-800/50 p-6 flex items-center gap-6 shadow-sm hover:shadow-lg transition-all group">
              <div class="w-16 h-16 rounded-2xl bg-indigo-500 text-white flex items-center justify-center shadow-lg shadow-indigo-500/30 group-hover:scale-110 transition-transform">
                <span class="material-icons text-3xl">event_available</span>
              </div>
              <div>
                <div class="text-4xl font-black font-outfit text-indigo-900 dark:text-indigo-100">{{ report.totals.totalSlots }}</div>
                <div class="text-xs font-bold uppercase tracking-widest text-indigo-600 dark:text-indigo-400 mt-1">Total Slots</div>
              </div>
            </div>
            
            <div class="rounded-3xl bg-emerald-50/80 dark:bg-emerald-900/30 backdrop-blur-md border border-emerald-100 dark:border-emerald-800/50 p-6 flex items-center gap-6 shadow-sm hover:shadow-lg transition-all group">
              <div class="w-16 h-16 rounded-2xl bg-emerald-500 text-white flex items-center justify-center shadow-lg shadow-emerald-500/30 group-hover:scale-110 transition-transform">
                <span class="material-icons text-3xl">school</span>
              </div>
              <div>
                <div class="text-4xl font-black font-outfit text-emerald-900 dark:text-emerald-100">{{ report.totals.totalTeachers }}</div>
                <div class="text-xs font-bold uppercase tracking-widest text-emerald-600 dark:text-emerald-400 mt-1">Teachers Active</div>
              </div>
            </div>

            <div class="rounded-3xl bg-amber-50/80 dark:bg-amber-900/30 backdrop-blur-md border border-amber-100 dark:border-amber-800/50 p-6 flex items-center gap-6 shadow-sm hover:shadow-lg transition-all group">
              <div class="w-16 h-16 rounded-2xl bg-amber-500 text-white flex items-center justify-center shadow-lg shadow-amber-500/30 group-hover:scale-110 transition-transform">
                <span class="material-icons text-3xl">people</span>
              </div>
              <div>
                <div class="text-4xl font-black font-outfit text-amber-900 dark:text-amber-100">{{ report.totals.totalClasses }}</div>
                <div class="text-xs font-bold uppercase tracking-widest text-amber-600 dark:text-amber-400 mt-1">Classes Scheduled</div>
              </div>
            </div>
          </div>

          <!-- Risk Threat Levels -->
          <div class="grid grid-cols-1 md:grid-cols-3 gap-6" *ngIf="report.risks">
            <div class="rounded-[2rem] bg-gradient-to-br from-rose-500 to-red-600 text-white p-8 relative overflow-hidden shadow-lg shadow-rose-500/20 group hover:-translate-y-1 transition-all">
              <div class="absolute top-0 right-0 p-4 opacity-20 transform translate-x-4 -translate-y-4 group-hover:scale-110 transition-transform"><span class="material-icons text-[120px]">warning</span></div>
              <div class="relative z-10 flex flex-col items-start">
                <span class="text-[80px] leading-none font-black font-outfit">{{ getCountBySeverity('HIGH') }}</span>
                <span class="text-sm font-bold uppercase tracking-widest text-rose-100 mt-2">Critical Threats</span>
              </div>
            </div>
            
            <div class="rounded-[2rem] bg-gradient-to-br from-amber-400 to-orange-500 text-white p-8 relative overflow-hidden shadow-lg shadow-amber-500/20 group hover:-translate-y-1 transition-all">
              <div class="absolute top-0 right-0 p-4 opacity-20 transform translate-x-4 -translate-y-4 group-hover:scale-110 transition-transform"><span class="material-icons text-[120px]">error_outline</span></div>
              <div class="relative z-10 flex flex-col items-start">
                <span class="text-[80px] leading-none font-black font-outfit">{{ getCountBySeverity('MEDIUM') }}</span>
                <span class="text-sm font-bold uppercase tracking-widest text-amber-100 mt-2">Moderate Risks</span>
              </div>
            </div>

            <div class="rounded-[2rem] bg-gradient-to-br from-teal-400 to-emerald-500 text-white p-8 relative overflow-hidden shadow-lg shadow-emerald-500/20 group hover:-translate-y-1 transition-all">
              <div class="absolute top-0 right-0 p-4 opacity-20 transform translate-x-4 -translate-y-4 group-hover:scale-110 transition-transform"><span class="material-icons text-[120px]">info</span></div>
              <div class="relative z-10 flex flex-col items-start">
                <span class="text-[80px] leading-none font-black font-outfit">{{ getCountBySeverity('LOW') }}</span>
                <span class="text-sm font-bold uppercase tracking-widest text-emerald-100 mt-2">Minor Warnings</span>
              </div>
            </div>
          </div>

          <!-- Incidents Log -->
          <div class="rounded-3xl bg-white/60 dark:bg-slate-800/60 backdrop-blur-xl border border-white/50 dark:border-slate-700/50 shadow-[0_8px_30px_rgb(0,0,0,0.04)] dark:shadow-[0_8px_30px_rgb(0,0,0,0.2)] overflow-hidden">
            <div class="px-8 py-6 border-b border-white/40 dark:border-slate-700/40 bg-gradient-to-r from-white/40 to-transparent dark:from-slate-800/40 flex justify-between items-center">
              <h3 class="text-xl font-bold text-slate-900 dark:text-white font-outfit">Detailed Incident Log</h3>
              <div *ngIf="report.risks.length === 0" class="inline-flex items-center px-4 py-1.5 rounded-xl bg-emerald-500/10 text-emerald-600 font-bold text-sm tracking-wide border border-emerald-500/20">
                <span class="material-icons text-[18px] mr-2">verified</span> System Optimal
              </div>
            </div>
            
            <div class="p-8">
              <div *ngIf="report.risks.length === 0" class="text-center py-12 flex flex-col items-center">
                <div class="relative w-32 h-32 mb-6">
                  <div class="absolute inset-0 bg-emerald-400 rounded-full blur-2xl opacity-30 animate-pulse"></div>
                  <div class="relative w-full h-full bg-gradient-to-tr from-emerald-400 to-teal-500 rounded-full flex items-center justify-center text-white shadow-xl shadow-emerald-500/20 border-4 border-white dark:border-slate-800">
                    <span class="material-icons text-[64px]">shield</span>
                  </div>
                </div>
                <h4 class="text-2xl font-extrabold text-slate-900 dark:text-white font-outfit tracking-tight mb-2">No Vulnerabilities Detected</h4>
                <p class="text-slate-500 dark:text-slate-400 max-w-md mx-auto">The algorithm did not identify any scheduling conflicts, overloads, or fragmentation for this week.</p>
              </div>

              <div class="grid grid-cols-1 md:grid-cols-2 gap-6" *ngIf="report.risks.length > 0">
                <div *ngFor="let risk of report.risks" 
                     class="group p-6 rounded-[2rem] bg-white/80 dark:bg-slate-900/80 border shadow-sm hover:shadow-xl transition-all duration-300 relative overflow-hidden"
                     [ngClass]="{'border-rose-200 dark:border-rose-900/50 hover:border-rose-400': risk.severity === 'HIGH', 'border-amber-200 dark:border-amber-900/50 hover:border-amber-400': risk.severity === 'MEDIUM', 'border-emerald-200 dark:border-emerald-900/50 hover:border-emerald-400': risk.severity === 'LOW'}">
                  
                  <div class="absolute left-0 top-0 bottom-0 w-2 transition-transform duration-300 transform origin-left group-hover:scale-x-150"
                       [ngClass]="{'bg-gradient-to-b from-rose-400 to-rose-600': risk.severity === 'HIGH', 'bg-gradient-to-b from-amber-400 to-amber-600': risk.severity === 'MEDIUM', 'bg-gradient-to-b from-emerald-400 to-emerald-600': risk.severity === 'LOW'}"></div>

                  <div class="pl-4">
                    <div class="flex justify-between items-start mb-3">
                      <span class="inline-flex items-center px-2.5 py-1 rounded-lg text-[10px] font-black uppercase tracking-widest border"
                            [ngClass]="{'bg-rose-50 text-rose-700 border-rose-200': risk.severity === 'HIGH', 'bg-amber-50 text-amber-700 border-amber-200': risk.severity === 'MEDIUM', 'bg-emerald-50 text-emerald-700 border-emerald-200': risk.severity === 'LOW'}">
                         {{ risk.severity }}
                      </span>
                      <span class="text-[10px] font-bold text-slate-400 uppercase tracking-widest">{{ risk.category }}</span>
                    </div>
                    
                    <h6 class="text-lg font-bold text-slate-900 dark:text-white mb-2 leading-tight">{{ risk.title }}</h6>
                    <p class="text-sm font-medium text-slate-500 dark:text-slate-400 mb-6">{{ risk.detail }}</p>
                    
                    <div class="p-4 rounded-xl flex items-start gap-4"
                         [ngClass]="{'bg-rose-50/50 dark:bg-rose-900/10 text-rose-900 dark:text-rose-200': risk.severity === 'HIGH', 'bg-amber-50/50 dark:bg-amber-900/10 text-amber-900 dark:text-amber-200': risk.severity === 'MEDIUM', 'bg-emerald-50/50 dark:bg-emerald-900/10 text-emerald-900 dark:text-emerald-200': risk.severity === 'LOW'}">
                      <div class="w-8 h-8 rounded-full flex items-center justify-center shrink-0"
                           [ngClass]="{'bg-rose-200 text-rose-700': risk.severity === 'HIGH', 'bg-amber-200 text-amber-700': risk.severity === 'MEDIUM', 'bg-emerald-200 text-emerald-700': risk.severity === 'LOW'}">
                        <span class="material-icons text-[18px]">psychology</span>
                      </div>
                      <div class="flex-1">
                        <span class="block text-[10px] font-black uppercase tracking-widest opacity-60 mb-0.5">AI Suggestion</span>
                        <span class="text-xs font-bold">{{ risk.recommendation }}</span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        <!-- Empty State -->
        <div *ngIf="!report && !loading" class="flex flex-col justify-center items-center py-20 px-8 text-center bg-white/40 dark:bg-slate-900/40 backdrop-blur-xl border border-white/50 dark:border-slate-700/50 rounded-[3rem] shadow-sm">
           <div class="w-24 h-24 mb-6 rounded-[2rem] bg-gradient-to-br from-indigo-100 to-purple-100 dark:from-indigo-900/30 dark:to-purple-900/30 flex items-center justify-center text-indigo-400 border border-white dark:border-slate-800 shadow-inner rotate-12">
             <span class="material-icons text-[48px] -rotate-12">troubleshoot</span>
           </div>
           <h5 class="text-3xl font-black font-outfit text-slate-800 dark:text-white mb-4">Diagnostics Standby</h5>
           <p class="text-slate-500 font-medium max-w-lg leading-relaxed">
             Select a target week and initialize the scan to analyze your timetable for structural anomalies, 
             teacher overloads, class fragmentation, and spatial distribution inefficiencies.
           </p>
        </div>

      </div>
    </div>
  `
})
export class TimetableRiskReportComponent implements OnInit {
  establishmentId!: number;
  weekStart = '';
  loading = false;
  report: TimetableRiskReport | null = null;
  errorMsg = '';
  
  private classes: SchoolClass[] = [];
  private rooms: Room[] = [];
  private classMap: Map<number, string> = new Map();
  private roomMap: Map<number, string> = new Map();

  constructor(
    private service: TimetableService,
    private route: ActivatedRoute,
    private schoolClassService: SchoolClassService,
    private roomService: RoomService
  ) {}

  ngOnInit() {
    this.establishmentId = this.route.snapshot.params['id'];
    const today = new Date();
    const monday = new Date(today);
    monday.setDate(today.getDate() - today.getDay() + 1);
    this.weekStart = monday.toISOString().split('T')[0];
    
    // Load classes and rooms on init
    this.loadClasses();
    this.loadRooms();
  }

  private loadClasses() {
    this.schoolClassService.getActiveByEstablishment(this.establishmentId).subscribe({
      next: (classes) => {
        this.classes = classes;
        this.classMap.clear();
        classes.forEach(c => {
          if (c.id) this.classMap.set(c.id, c.name || `Class ${c.id}`);
        });
      }
    });
  }

  private loadRooms() {
    this.roomService.getByEstablishment(this.establishmentId).subscribe({
      next: (rooms) => {
        this.rooms = rooms;
        this.roomMap.clear();
        rooms.forEach(r => {
          if (r.id) this.roomMap.set(r.id, r.name || `Room ${r.id}`);
        });
      }
    });
  }

  private enrichRiskWithNames(risk: TimetableRisk): TimetableRisk {
    let enrichedTitle = risk.title;
    let enrichedDetail = risk.detail;
    
    // Replace class IDs with names
    this.classMap.forEach((name, id) => {
      const regex = new RegExp(`classe\\s*${id}\\b|class\\s*${id}\\b`, 'gi');
      enrichedTitle = enrichedTitle.replace(regex, name);
      enrichedDetail = enrichedDetail.replace(regex, name);
    });
    
    // Replace room IDs with names
    this.roomMap.forEach((name, id) => {
      const regex = new RegExp(`room\\s*${id}\\b`, 'gi');
      enrichedTitle = enrichedTitle.replace(regex, name);
      enrichedDetail = enrichedDetail.replace(regex, name);
    });
    
    return { ...risk, title: enrichedTitle, detail: enrichedDetail };
  }

  loadReport() {
    if (!this.weekStart) return;
    this.loading = true;
    this.errorMsg = '';
    this.report = null;

    this.service.getWeeklyRiskReport(this.establishmentId, this.weekStart).subscribe({
      next: (report) => {
        const normalized = this.normalizeReport(report);
        // Enrich risks with actual class and room names
        normalized.risks = normalized.risks.map(risk => this.enrichRiskWithNames(risk));
        this.report = normalized;
        this.loading = false;
      },
      error: (err) => {
        this.errorMsg = err.error?.message || 'Failed to load risk report';
        this.loading = false;
      }
    });
  }

  private normalizeReport(report: any): TimetableRiskReport {
    const risks: TimetableRisk[] = Array.isArray(report?.risks)
      ? report.risks
      : Array.isArray(report?.riskItems)
        ? report.riskItems
        : [];

    const totals = report?.totals ?? {
      totalSlots: Number(report?.totalSlots ?? 0),
      totalTeachers: Number(report?.totalTeachers ?? 0),
      totalClasses: Number(report?.totalClasses ?? 0)
    };

    return {
      weekStart: report?.weekStart ?? this.weekStart,
      weekEnd: report?.weekEnd ?? this.weekStart,
      totals,
      risks
    };
  }

  getCountBySeverity(severity: string): number {
    return this.report?.risks.filter(r => r.severity === severity).length || 0;
  }
}
