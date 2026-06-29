import { Component, OnDestroy, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, Router, NavigationEnd, RouterLink } from '@angular/router';
import { filter, merge, Subscription } from 'rxjs';
import { RagChatComponent } from './rag-chat/rag-chat.component';
import { RagReportsComponent } from './rag-reports/rag-reports.component';
import { RagChatContext } from '../../../../services/rag.service';

@Component({
  selector: 'app-rag',
  standalone: true,
  imports: [CommonModule, RagChatComponent, RagReportsComponent, RouterLink],
  template: `
    <div class="rounded-3xl p-6 mb-6 relative overflow-hidden bg-gradient-to-br from-indigo-50/50 via-purple-50/50 to-pink-50/50 dark:from-slate-900 dark:via-indigo-950/30 dark:to-slate-900">
      <div class="absolute -top-32 -left-32 w-[600px] h-[600px] bg-blue-300/30 dark:bg-blue-600/20 rounded-full mix-blend-multiply dark:mix-blend-lighten filter blur-[100px] opacity-70 animate-blob"></div>
      <div class="absolute top-1/2 -right-32 w-[500px] h-[500px] bg-cyan-300/30 dark:bg-cyan-600/20 rounded-full mix-blend-multiply dark:mix-blend-lighten filter blur-[100px] opacity-70 animate-blob animation-delay-2000"></div>
      
      <div class="relative z-10 flex items-center gap-5">
        <a [routerLink]="backRoute" class="group relative inline-flex items-center justify-center px-6 py-2.5 text-sm font-bold text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-800 rounded-xl shadow-sm hover:shadow-md border border-slate-200 dark:border-slate-700 hover:-translate-y-0.5 transition-all flex-shrink-0">
          <svg class="w-4 h-4 mr-2" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
            <path stroke-linecap="round" stroke-linejoin="round" d="M10.5 19.5L3 12m0 0l7.5-7.5M3 12h18" />
          </svg>
          Back
        </a>
        <div>
          <h2 class="text-3xl font-extrabold tracking-tight text-transparent bg-clip-text bg-gradient-to-r from-blue-900 to-cyan-900 dark:from-blue-100 dark:to-cyan-200">AI Assistant</h2>
          <p class="text-sm font-bold text-slate-500 dark:text-slate-400 mt-1 uppercase tracking-widest">Get instant help with your studies</p>
        </div>
      </div>
    </div>

    <div class="rag-container">
      <div class="tabs">
        <button type="button" [class.active]="activeTab === 'chat'" (click)="activeTab = 'chat'">
          AI Chat
        </button>
        <button
          *ngIf="showReportsTab"
          type="button"
          [class.active]="activeTab === 'reports'"
          (click)="activeTab = 'reports'">
          Reports Dashboard
        </button>
      </div>

      <p *ngIf="!showReportsTab && chatContext.mode !== 'general'" class="context-hint text-muted small mb-2">
        Answers use your profile context (no need to enter IDs).
      </p>

      <div class="tab-content">
        <app-rag-chat *ngIf="activeTab === 'chat'" [chatContext]="chatContext"></app-rag-chat>
        <app-rag-reports
          *ngIf="showReportsTab && activeTab === 'reports'"
          [presetEstablishmentId]="reportsEstablishmentId">
        </app-rag-reports>
      </div>
    </div>
  `,
  styles: [`
    .rag-container { padding: 20px; }
    .tabs {
      display: flex;
      gap: 10px;
      margin-bottom: 20px;
      border-bottom: 2px solid #eee;
    }
    .tabs button {
      padding: 12px 24px;
      background: transparent;
      border: none;
      border-bottom: 3px solid transparent;
      cursor: pointer;
      font-size: 16px;
      color: #666;
      transition: all 0.3s;
    }
    .tabs button.active {
      color: #4a90d9;
      border-bottom-color: #4a90d9;
    }
    .tabs button:hover { color: #4a90d9; }
    .tab-content { min-height: 500px; }
  `]
})
export class RagComponent implements OnInit, OnDestroy {
  activeTab: 'chat' | 'reports' = 'chat';
  showReportsTab = false;
  reportsEstablishmentId?: number;
  chatContext: RagChatContext = { mode: 'general' };
  backRoute = '/student/establishment';

  private sub = new Subscription();

  constructor(
    private readonly route: ActivatedRoute,
    private readonly router: Router
  ) {}

  ngOnInit() {
    const navEnd = this.router.events.pipe(filter(e => e instanceof NavigationEnd));
    this.sub.add(merge(this.route.paramMap, this.route.queryParamMap, navEnd).subscribe(() => this.applyRouteContext()));
    this.applyRouteContext();
  }

  private applyRouteContext() {
    const hub = this.route.snapshot.data['ragEstablishmentHub'] === true;
    const idParam = this.route.snapshot.paramMap.get('id');

    if (hub && idParam) {
      const id = Number(idParam);
      if (!Number.isNaN(id)) {
        this.showReportsTab = true;
        this.reportsEstablishmentId = id;
        this.chatContext = { mode: 'establishment', establishmentId: id };
        this.backRoute = `/admin/establishments/${id}/dashboard`;
        return;
      }
    }

    this.showReportsTab = false;
    this.reportsEstablishmentId = undefined;

    const q = this.route.snapshot.queryParamMap;
    const sid = q.get('studentId');
    const tid = q.get('teacherId');
    const className = q.get('className') || undefined;

    if (sid != null && sid !== '') {
      const n = Number(sid);
      this.backRoute = '/student/establishment';
      this.chatContext = Number.isNaN(n)
        ? { mode: 'general' }
        : { mode: 'student', studentId: n, className };
      return;
    }
    if (tid != null && tid !== '') {
      const n = Number(tid);
      this.backRoute = '/prof/establishment';
      this.chatContext = Number.isNaN(n)
        ? { mode: 'general' }
        : { mode: 'teacher', teacherId: n };
      return;
    }

    this.chatContext = { mode: 'general' };
    this.backRoute = '/student/establishment';
  }

  ngOnDestroy() {
    this.sub.unsubscribe();
  }
}
