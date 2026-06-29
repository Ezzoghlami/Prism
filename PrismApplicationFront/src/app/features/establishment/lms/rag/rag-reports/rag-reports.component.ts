import { Component, Input, OnChanges, OnInit, SimpleChanges } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RagService } from '../../../../../services/rag.service';

@Component({
  selector: 'app-rag-reports',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div class="min-h-full rounded-3xl p-6 relative overflow-hidden bg-gradient-to-br from-indigo-50/50 via-purple-50/50 to-pink-50/50 dark:from-slate-900 dark:via-indigo-950/30 dark:to-slate-900">
      
      <!-- Ambient Background Glows -->
      <div class="absolute -top-32 -left-32 w-[600px] h-[600px] bg-fuchsia-300/30 dark:bg-fuchsia-600/20 rounded-full mix-blend-multiply dark:mix-blend-lighten filter blur-[100px] opacity-70 animate-blob"></div>
      <div class="absolute top-1/2 -right-32 w-[500px] h-[500px] bg-purple-300/30 dark:bg-purple-600/20 rounded-full mix-blend-multiply dark:mix-blend-lighten filter blur-[100px] opacity-70 animate-blob animation-delay-2000"></div>

      <div class="relative z-10 max-w-7xl mx-auto space-y-8">
        
        <!-- Header Section -->
        <div class="flex flex-col md:flex-row md:items-center justify-between gap-6 p-6 rounded-3xl bg-white/60 dark:bg-slate-800/60 backdrop-blur-xl border border-white/50 dark:border-slate-700/50 shadow-[0_8px_30px_rgb(0,0,0,0.04)] dark:shadow-[0_8px_30px_rgb(0,0,0,0.2)]">
          <div class="flex items-center gap-5">
            <div class="h-16 w-16 rounded-2xl bg-gradient-to-tr from-fuchsia-500 to-purple-500 flex items-center justify-center text-white shadow-lg shadow-fuchsia-500/30 -rotate-3">
              <span class="material-icons text-3xl rotate-3">auto_awesome</span>
            </div>
            <div>
              <h2 class="text-3xl font-extrabold tracking-tight text-transparent bg-clip-text bg-gradient-to-r from-fuchsia-900 to-purple-900 dark:from-fuchsia-100 dark:to-purple-200 font-outfit">
                AI Intelligence & Genesis
              </h2>
              <p class="text-sm font-bold text-slate-500 dark:text-slate-400 mt-1 uppercase tracking-widest">
                RETRIEVAL-AUGMENTED REPORTING ENGINE
              </p>
            </div>
          </div>
          
          <div class="flex flex-wrap gap-4 items-center">
             
             <div class="flex flex-col items-end">
               <span class="text-[10px] font-black uppercase tracking-widest text-slate-400 mb-1">Engine Status</span>
               <div class="flex items-center gap-2 px-3 py-1.5 rounded-xl border border-white dark:border-slate-700 shadow-inner"
                    [ngClass]="health?.status === 'ok' ? 'bg-emerald-50 dark:bg-emerald-900/20 text-emerald-600 dark:text-emerald-400' : 'bg-rose-50 dark:bg-rose-900/20 text-rose-600 dark:text-rose-400'">
                 <span class="relative flex h-2 w-2">
                   <span class="animate-ping absolute inline-flex h-full w-full rounded-full opacity-75" [ngClass]="health?.status === 'ok' ? 'bg-emerald-400' : 'bg-rose-400'"></span>
                   <span class="relative inline-flex rounded-full h-2 w-2" [ngClass]="health?.status === 'ok' ? 'bg-emerald-500' : 'bg-rose-500'"></span>
                 </span>
                 <span class="text-xs font-black">{{ health?.status === 'ok' ? 'ACTIVE' : 'OFFLINE' }}</span>
               </div>
             </div>

             <div class="flex flex-col items-end border-l border-slate-200 dark:border-slate-700 pl-4">
               <span class="text-[10px] font-black uppercase tracking-widest text-slate-400 mb-1">Vector DB Nodes</span>
               <div class="text-lg font-black font-mono text-slate-800 dark:text-white leading-none">
                 {{ stats?.indexed_documents || 0 }}
               </div>
             </div>
             
             <div class="flex gap-2 border-l border-slate-200 dark:border-slate-700 pl-4">
               <button class="w-10 h-10 rounded-xl bg-slate-100 dark:bg-slate-700/50 text-slate-500 hover:text-fuchsia-600 dark:hover:text-fuchsia-400 transition-colors flex items-center justify-center focus:outline-none" (click)="refresh()" [disabled]="loading" title="Refresh Engine Stats">
                 <span class="material-icons text-[18px]" [class.animate-spin]="loading">sync</span>
               </button>
               <button class="px-4 py-2 rounded-xl bg-gradient-to-r from-fuchsia-500 to-purple-500 text-white text-xs font-bold shadow-lg shadow-fuchsia-500/30 hover:shadow-fuchsia-500/50 transition-all hover:-translate-y-0.5 focus:outline-none disabled:opacity-50 disabled:transform-none" (click)="reindex()" [disabled]="reindexing">
                 <span class="flex items-center gap-1.5"><span class="material-icons text-[16px]">change_circle</span> {{ reindexing ? 'INDEXING...' : 'REBUILD DB' }}</span>
               </button>
             </div>
          </div>
        </div>

        <div *ngIf="error" class="p-4 rounded-2xl bg-rose-500/10 backdrop-blur-md border border-rose-500/20 shadow-lg shadow-rose-500/5 text-rose-700 dark:text-rose-400 flex items-center justify-between animate-in fade-in slide-in-from-top-5">
           <div class="flex items-center gap-3">
            <div class="p-2 bg-rose-500/20 rounded-xl"><span class="material-icons text-xl">error_outline</span></div>
            <span class="font-bold text-sm tracking-wide">{{ error }}</span>
          </div>
          <button (click)="error=''" class="text-rose-500 hover:text-rose-800 p-2"><span class="material-icons text-lg">close</span></button>
        </div>

        <div class="grid grid-cols-1 lg:grid-cols-12 gap-8">
          
          <!-- Control Panel (Left) -->
          <div class="lg:col-span-4 space-y-6">
            
            <div class="rounded-3xl bg-white/60 dark:bg-slate-800/60 backdrop-blur-xl border border-white/50 dark:border-slate-700/50 shadow-sm overflow-hidden">
               <div class="px-6 py-5 border-b border-fuchsia-100/50 dark:border-slate-700/40 bg-gradient-to-r from-fuchsia-50/50 to-transparent dark:from-fuchsia-900/10">
                 <h3 class="text-lg font-bold text-slate-800 dark:text-white font-outfit flex items-center gap-2">
                   <span class="material-icons text-fuchsia-500 text-[20px]">tune</span> Core Parameters
                 </h3>
               </div>
               
               <div class="p-6 space-y-5">
                 <div class="group">
                   <label class="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2 flex items-center gap-1"><span class="material-icons text-[14px]">corporate_fare</span> Organization ID</label>
                   <div *ngIf="establishmentIdLocked" class="w-full px-4 py-3 bg-slate-100 dark:bg-slate-900/50 border border-slate-200 dark:border-slate-700 rounded-xl font-mono font-bold text-slate-500 dark:text-slate-400 flex items-center justify-between cursor-not-allowed">
                     {{ establishmentId }}
                     <span class="material-icons text-[16px]">lock</span>
                   </div>
                   <input *ngIf="!establishmentIdLocked" type="number" class="w-full px-4 py-3 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl focus:border-fuchsia-500 focus:ring-2 focus:ring-fuchsia-500 transition-all font-mono font-bold text-slate-900 dark:text-white" [(ngModel)]="establishmentId" placeholder="Inject ID">
                 </div>

                 <div class="group">
                   <label class="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2 flex items-center gap-1"><span class="material-icons text-[14px]">language</span> Output Language</label>
                   <select class="w-full px-4 py-3 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl focus:border-fuchsia-500 focus:ring-2 focus:ring-fuchsia-500 transition-all font-bold text-slate-900 dark:text-white appearance-none" [(ngModel)]="language">
                     <option value="English">English</option>
                     <option value="French">French</option>
                   </select>
                 </div>
               </div>
            </div>

            <!-- Target Fields (Conditional) -->
            <div class="rounded-3xl bg-fuchsia-50 dark:bg-fuchsia-900/20 border border-fuchsia-200 dark:border-fuchsia-800 p-6 animate-in slide-in-from-top-4 duration-300" *ngIf="showTeacherReport">
               <h4 class="text-sm font-black text-fuchsia-900 dark:text-fuchsia-100 uppercase tracking-widest flex items-center justify-between mb-4">
                 <span>Instructor Deep-Scan</span>
                 <span class="material-icons text-[18px]">person</span>
               </h4>
               <input type="number" class="w-full px-4 py-3 bg-white dark:bg-slate-900 border border-fuchsia-200 dark:border-fuchsia-700 rounded-xl focus:border-fuchsia-500 focus:ring-2 focus:ring-fuchsia-500 transition-all font-mono font-bold text-slate-900 dark:text-white mb-3" [(ngModel)]="teacherId" placeholder="Instructor UID">
               <button class="w-full relative group inline-flex items-center justify-center py-3 px-6 text-sm font-black text-white transition-all duration-300 hover:-translate-y-0.5 focus:outline-none disabled:opacity-50 border border-fuchsia-500 bg-fuchsia-600 rounded-xl hover:shadow-lg hover:shadow-fuchsia-500/30" (click)="generateTeacherReport()" [disabled]="!teacherId || loading">
                 EXECUTE QUERY
               </button>
            </div>

            <div class="rounded-3xl bg-purple-50 dark:bg-purple-900/20 border border-purple-200 dark:border-purple-800 p-6 animate-in slide-in-from-top-4 duration-300" *ngIf="showDepartmentReport">
               <h4 class="text-sm font-black text-purple-900 dark:text-purple-100 uppercase tracking-widest flex items-center justify-between mb-4">
                 <span>Department Analysis</span>
                 <span class="material-icons text-[18px]">corporate_fare</span>
               </h4>
               <input type="text" class="w-full px-4 py-3 bg-white dark:bg-slate-900 border border-purple-200 dark:border-purple-700 rounded-xl focus:border-purple-500 focus:ring-2 focus:ring-purple-500 transition-all font-bold text-slate-900 dark:text-white mb-3" [(ngModel)]="departmentName" placeholder="Department Schema Name">
               <button class="w-full relative group inline-flex items-center justify-center py-3 px-6 text-sm font-black text-white transition-all duration-300 hover:-translate-y-0.5 focus:outline-none disabled:opacity-50 border border-purple-500 bg-purple-600 rounded-xl hover:shadow-lg hover:shadow-purple-500/30" (click)="generateDepartmentReport()" [disabled]="!departmentName || loading">
                 EXECUTE QUERY
               </button>
            </div>

          </div>

          <!-- Execution Platform (Middle/Right) -->
          <div class="lg:col-span-8 space-y-6">
             
             <!-- Macro Generation Matrix -->
             <div class="rounded-3xl bg-white/60 dark:bg-slate-800/60 backdrop-blur-xl border border-white/50 dark:border-slate-700/50 shadow-sm p-6 relative overflow-hidden">
                <div class="absolute -right-10 -bottom-10 opacity-5 pointer-events-none">
                  <span class="material-icons text-[200px]">hub</span>
                </div>
                
                <h3 class="text-sm font-black text-slate-800 dark:text-white uppercase tracking-widest mb-6 border-b border-white/40 dark:border-slate-700/40 pb-4 relative z-10">
                  Global Intelligence Matrices
                </h3>

                <div class="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4 relative z-10">
                   <button *ngFor="let report of reports" class="group flex flex-col items-start p-5 bg-gradient-to-br from-white to-slate-50 dark:from-slate-800 dark:to-slate-900 border border-slate-200 dark:border-slate-700 rounded-2xl transition-all duration-300 hover:border-fuchsia-400 dark:hover:border-fuchsia-600 hover:shadow-xl hover:shadow-fuchsia-500/10 hover:-translate-y-1 focus:outline-none disabled:opacity-50 text-left" (click)="generateReport(report.type)" [disabled]="!establishmentId || loading">
                     
                     <div class="w-10 h-10 rounded-xl bg-slate-100 dark:bg-slate-800 flex items-center justify-center mb-4 group-hover:bg-fuchsia-500 group-hover:text-white transition-colors text-slate-500 dark:text-slate-400">
                       <span class="material-icons text-[20px]" *ngIf="report.type === 'full'">assignment</span>
                       <span class="material-icons text-[20px]" *ngIf="report.type === 'weekly'">date_range</span>
                       <span class="material-icons text-[20px]" *ngIf="report.type === 'monthly'">calendar_month</span>
                       <span class="material-icons text-[20px]" *ngIf="report.type === 'timetable'">event_note</span>
                       <span class="material-icons text-[20px]" *ngIf="report.type === 'students'">groups</span>
                       <span class="material-icons text-[20px]" *ngIf="report.type === 'rooms'">meeting_room</span>
                     </div>
                     
                     <span class="text-sm font-black font-outfit text-slate-900 dark:text-white leading-tight mb-1">{{ report.label }}</span>
                     <span class="text-[10px] font-bold uppercase tracking-widest text-slate-400 group-hover:text-fuchsia-500 dark:group-hover:text-fuchsia-400 transition-colors">Generate Payload</span>
                   </button>
                </div>
             </div>

             <!-- Result Output Terminal -->
             <div class="rounded-3xl bg-slate-900 dark:bg-black border border-slate-800 shadow-2xl overflow-hidden relative transition-all duration-500 border-t-4 border-t-fuchsia-500" *ngIf="reportResult || loading">
                
                <div class="px-6 py-4 border-b border-slate-800 flex justify-between items-center bg-slate-950">
                  <div class="flex items-center gap-3">
                    <div class="flex gap-1.5">
                      <div class="w-3 h-3 rounded-full bg-rose-500 cursor-pointer" (click)="reportResult = null"></div>
                      <div class="w-3 h-3 rounded-full bg-amber-500"></div>
                      <div class="w-3 h-3 rounded-full bg-emerald-500"></div>
                    </div>
                    <span class="text-xs font-mono font-bold text-slate-400 ml-2">ai_terminal_std_out ~</span>
                  </div>
                  <div class="text-[10px] font-black uppercase tracking-widest text-fuchsia-500 flex items-center gap-2" *ngIf="loading">
                    <span class="relative flex h-2 w-2">
                       <span class="animate-ping absolute inline-flex h-full w-full rounded-full bg-fuchsia-400 opacity-75"></span>
                       <span class="relative inline-flex rounded-full h-2 w-2 bg-fuchsia-500"></span>
                    </span>
                    PROCESSING STREAM
                  </div>
                </div>

                <div class="p-6 h-[500px] overflow-y-auto custom-scrollbar relative">
                  
                  <div *ngIf="loading" class="flex flex-col items-center justify-center h-full opacity-50">
                    <div class="spinner border-4 border-slate-800 border-t-fuchsia-500 rounded-full w-12 h-12 animate-spin mb-6"></div>
                    <p class="text-xs font-mono font-bold text-fuchsia-500 uppercase tracking-widest typing-animation">Generating intelligence tensor...</p>
                  </div>

                  <div *ngIf="reportResult && !loading" class="animate-in fade-in slide-in-from-bottom-4">
                     
                     <div *ngIf="isJson(reportResult)" class="space-y-3 font-mono text-sm">
                        <div *ngFor="let item of toArray(reportResult)" class="flex flex-col sm:flex-row sm:items-start gap-2 bg-slate-800/50 p-4 rounded-xl border border-slate-800">
                           <div class="font-bold text-fuchsia-400 min-w-[200px] shrink-0">"{{ item.key }}":</div>
                           
                           <div class="flex-1 break-words">
                             <span *ngIf="isString(item.value)" class="text-emerald-400">"{{ item.value }}"</span>
                             <span *ngIf="isNumber(item.value)" class="text-amber-400">{{ item.value }}</span>
                             <span *ngIf="isBoolean(item.value)" class="text-purple-400">{{ item.value }}</span>
                             
                             <div *ngIf="isObject(item.value)" class="bg-slate-900 rounded-lg p-3 border border-slate-800 mt-2 space-y-2">
                               <div *ngFor="let sub of toArray(item.value)" class="grid grid-cols-1 sm:grid-cols-[150px_1fr] gap-2 border-b border-slate-800/50 pb-2 last:border-0 last:pb-0">
                                 <span class="text-sky-400 font-bold">"{{ sub.key }}":</span>
                                 <span class="text-slate-300 break-words">{{ sub.value }}</span>
                               </div>
                             </div>
                           </div>
                        </div>
                     </div>

                     <pre *ngIf="!isJson(reportResult)" class="font-mono text-emerald-400 text-sm whitespace-pre-wrap leading-relaxed">{{ formatReport(reportResult) }}</pre>

                  </div>
                </div>

             </div>

          </div>
        </div>

      </div>
    </div>
  `
})
export class RagReportsComponent implements OnInit, OnChanges {
  /** When set (establishment AI hub route), reports use this establishment and the ID field is read-only. */
  @Input() presetEstablishmentId?: number;

  health: any;
  stats: any;
  loading = false;
  reindexing = false;
  reportResult: any = null;
  error = '';
  establishmentId?: number;
  establishmentIdLocked = false;
  teacherId?: number;
  departmentName = '';
  language = 'English';
  showTeacherReport = false;
  showDepartmentReport = false;

  reports = [
    { type: 'full', label: 'Full Diagnostic' },
    { type: 'weekly', label: 'Weekly Summary' },
    { type: 'monthly', label: 'Monthly Summary' },
    { type: 'timetable', label: 'Matrix Conflict Audit' },
    { type: 'students', label: 'User Node Overview' },
    { type: 'rooms', label: 'Spatial Utilization' }
  ];

  constructor(private ragService: RagService) {}

  ngOnInit() {
    this.applyPreset();
    this.refresh();
  }

  ngOnChanges(changes: SimpleChanges) {
    if (changes['presetEstablishmentId']) {
      this.applyPreset();
    }
  }

  private applyPreset() {
    if (this.presetEstablishmentId != null && !Number.isNaN(Number(this.presetEstablishmentId))) {
      this.establishmentId = Number(this.presetEstablishmentId);
      this.establishmentIdLocked = true;
    } else {
      this.establishmentIdLocked = false;
    }
  }

  refresh() {
    this.ragService.getHealth().subscribe((h: any) => { this.health = h; });
    this.ragService.getStats().subscribe((s: any) => { this.stats = s; });
  }

  reindex() {
    this.reindexing = true;
    this.ragService.reindex().subscribe({
      next: () => {
        this.reindexing = false;
        alert('Re-indexing initiated. Check status in a moment.');
      },
      error: () => {
        this.reindexing = false;
        this.error = 'Failed to trigger reindex.';
      }
    });
  }

  generateReport(type: string) {
    if (!this.establishmentId) return;
    this.loading = true;
    this.error = '';
    this.reportResult = null;
    this.ragService.generateReport(type, this.establishmentId, this.language).subscribe({
      next: (result: any) => { this.reportResult = result; this.loading = false; },
      error: (err: any) => { this.error = 'Failed to generate report: ' + (err.message || 'Unknown error'); this.loading = false; }
    });
  }

  generateTeacherReport() {
    if (!this.teacherId) return;
    this.loading = true;
    this.error = '';
    this.reportResult = null;
    this.ragService.generateReport('teacher', this.teacherId, this.language).subscribe({
      next: (result: any) => { this.reportResult = result; this.loading = false; },
      error: (err: any) => { this.error = 'Failed to generate report: ' + (err.message || 'Unknown error'); this.loading = false; }
    });
  }

  generateDepartmentReport() {
    if (!this.establishmentId || !this.departmentName) return;
    this.loading = true;
    this.error = '';
    this.reportResult = null;
    this.ragService.generateReport('department', this.establishmentId, this.language, { department_name: this.departmentName }).subscribe({
      next: (result: any) => { this.reportResult = result; this.loading = false; },
      error: (err: any) => { this.error = 'Failed to generate report: ' + (err.message || 'Unknown error'); this.loading = false; }
    });
  }

  formatReport(result: any): string {
    if (typeof result === 'string') return result;
    return JSON.stringify(result, null, 2);
  }

  isJson(result: any): boolean {
    return typeof result === 'object' && result !== null && !Array.isArray(result);
  }

  toArray(obj: any): { key: string; value: any }[] {
    if (!obj || typeof obj !== 'object') return [];
    return Object.keys(obj).map(key => ({ key, value: obj[key] }));
  }

  isString(value: any): boolean {
    return typeof value === 'string';
  }

  isNumber(value: any): boolean {
    return typeof value === 'number';
  }

  isBoolean(value: any): boolean {
    return typeof value === 'boolean';
  }

  isObject(value: any): boolean {
    return typeof value === 'object' && value !== null && !Array.isArray(value);
  }
}
