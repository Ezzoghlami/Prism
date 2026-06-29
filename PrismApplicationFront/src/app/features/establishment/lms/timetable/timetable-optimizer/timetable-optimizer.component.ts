import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { 
  TimetableService, 
  OptimizationRequest, 
  OptimizationResult,
  ClassInfo,
  OptimizationMode
} from '../../../../../services/timetable.service';

@Component({
  selector: 'app-timetable-optimizer',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink],
  template: `
    <div class="page-header d-flex align-items-center justify-content-between mb-4">
      <div>
        <h2 class="page-title mb-1">AI Timetable Optimizer</h2>
        <p class="page-subtitle">Optimize your timetable automatically</p>
      </div>
      <a [routerLink]="['/admin', 'establishments', establishmentId, 'calendar']" 
         class="btn btn-outline-secondary btn-sm">
        <svg width="16" height="16" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
          <path stroke-linecap="round" stroke-linejoin="round" d="M10.5 19.5L3 12m0 0l7.5-7.5M3 12h18" />
        </svg>
        Back
      </a>
    </div>

    <div class="row g-4">
      <!-- Configuration Panel -->
      <div class="col-lg-5">
        <div class="card">
          <div class="card-header">
            <h5 class="card-title">Optimization Settings</h5>
          </div>
          <div class="card-body">
            <!-- Mode Selection -->
            <div class="mb-4">
              <label class="form-label fw-medium">Optimization Scope</label>
              <div class="mode-selector">
                <div class="mode-option" [class.active]="mode === 'CLASS'" (click)="setMode('CLASS')">
                  <span class="material-icons">class</span>
                  <span>Class</span>
                </div>
                <div class="mode-option" [class.active]="mode === 'LEVEL'" (click)="setMode('LEVEL')">
                  <span class="material-icons">layers</span>
                  <span>Level</span>
                </div>
                <div class="mode-option" [class.active]="mode === 'ESTABLISHMENT'" (click)="setMode('ESTABLISHMENT')">
                  <span class="material-icons">apartment</span>
                  <span>All</span>
                </div>
              </div>
              <div class="form-text">{{ modeDescription }}</div>
            </div>

            <!-- Academic Info -->
            <div class="row g-3 mb-4">
              <div class="col-6">
                <label class="form-label fw-medium">Academic Year <span class="text-danger">*</span></label>
                <input type="text" class="form-control" [(ngModel)]="academicYear" 
                       placeholder="2025-2026"
                       [class.is-invalid]="validationErrors.academicYear">
                <div *ngIf="validationErrors.academicYear" class="invalid-feedback">
                  Academic year is required
                </div>
              </div>
              <div class="col-6">
                <label class="form-label fw-medium">Semester</label>
                <select class="form-select" [(ngModel)]="semester">
                  <option value="SEMESTER_1">Semester 1</option>
                  <option value="SEMESTER_2">Semester 2</option>
                </select>
              </div>
            </div>

            <!-- Week Start Date -->
            <div class="mb-4">
              <label class="form-label fw-medium">Week Start (Monday) <span class="text-danger">*</span></label>
              <input type="date" class="form-control" [(ngModel)]="weekStart"
                     [class.is-invalid]="validationErrors.weekStart">
              <div *ngIf="validationErrors.weekStart" class="invalid-feedback">
                Week start date is required
              </div>
            </div>

            <!-- Level Selection (for LEVEL mode) -->
            <div class="mb-4" *ngIf="mode === 'LEVEL'">
              <label class="form-label fw-medium">Level <span class="text-danger">*</span></label>
              <select class="form-select" [(ngModel)]="selectedLevel"
                      [class.is-invalid]="validationErrors.level">
                <option value="">-- Select Level --</option>
                <option *ngFor="let level of levels" [value]="level">{{ level }}</option>
              </select>
              <div *ngIf="validationErrors.level" class="invalid-feedback">
                Level is required for LEVEL mode
              </div>
            </div>

            <!-- Class Selection (for CLASS mode) -->
            <div class="mb-4" *ngIf="mode === 'CLASS'">
              <label class="form-label fw-medium">Class <span class="text-danger">*</span></label>
              <select class="form-select" [(ngModel)]="selectedClassName"
                      [class.is-invalid]="validationErrors.className">
                <option value="">-- Select Class --</option>
                <option *ngFor="let cls of classes" [value]="cls.name">{{ cls.name }} ({{ cls.level }})</option>
              </select>
              <div *ngIf="validationErrors.className" class="invalid-feedback">
                Class is required for CLASS mode
              </div>
            </div>

            <!-- Optimization Goals -->
            <div class="mb-4">
              <label class="form-label fw-medium">Optimization Goals</label>
              
              <div class="goal-card" [class.active]="gapWeight > 0" (click)="toggleWeight('gap')">
                <div class="goal-header">
                  <div class="goal-icon" style="background: #eef2ff; color: #4f46e5;">
                    <span class="material-icons">schedule</span>
                  </div>
                  <div class="goal-info">
                    <div class="goal-title">Gap Reduction</div>
                    <div class="goal-desc">Minimize empty hours between classes</div>
                  </div>
                  <div class="goal-toggle">
                    <div class="toggle-switch" [class.on]="gapWeight > 0"></div>
                  </div>
                </div>
                <input *ngIf="gapWeight > 0" type="range" class="form-range mt-2" 
                       [(ngModel)]="gapWeight" min="0" max="2" step="0.1">
              </div>

              <div class="goal-card" [class.active]="teacherLoadWeight > 0" (click)="toggleWeight('teacher')">
                <div class="goal-header">
                  <div class="goal-icon" style="background: #ecfdf5; color: #10b981;">
                    <span class="material-icons">person</span>
                  </div>
                  <div class="goal-info">
                    <div class="goal-title">Teacher Load Balance</div>
                    <div class="goal-desc">Spread sessions evenly across the week</div>
                  </div>
                  <div class="goal-toggle">
                    <div class="toggle-switch" [class.on]="teacherLoadWeight > 0"></div>
                  </div>
                </div>
                <input *ngIf="teacherLoadWeight > 0" type="range" class="form-range mt-2" 
                       [(ngModel)]="teacherLoadWeight" min="0" max="2" step="0.1">
              </div>

              <div class="goal-card" [class.active]="levelGroupingWeight > 0" (click)="toggleWeight('level')">
                <div class="goal-header">
                  <div class="goal-icon" style="background: #fffbeb; color: #f59e0b;">
                    <span class="material-icons">group</span>
                  </div>
                  <div class="goal-info">
                    <div class="goal-title">Level Grouping</div>
                    <div class="goal-desc">Align free days for same-level classes</div>
                  </div>
                  <div class="goal-toggle">
                    <div class="toggle-switch" [class.on]="levelGroupingWeight > 0"></div>
                  </div>
                </div>
                <input *ngIf="levelGroupingWeight > 0" type="range" class="form-range mt-2" 
                       [(ngModel)]="levelGroupingWeight" min="0" max="2" step="0.1">
              </div>
            </div>

            <!-- Strict Constraints -->
            <div class="mb-4">
              <div class="form-check">
                <input class="form-check-input" type="checkbox" [(ngModel)]="strictConstraints" id="strictConstraints">
                <label class="form-check-label" for="strictConstraints">
                  Strict constraints
                </label>
              </div>
              <div class="form-text">When enabled, only allow swaps that don't create conflicts</div>
            </div>

            <!-- Max Iterations -->
            <div class="mb-4">
              <label class="form-label fw-medium">
                Intensity: {{ maxIterations }} iterations
              </label>
              <input type="range" class="form-range" 
                     [(ngModel)]="maxIterations" 
                     min="50" max="1000" step="50">
            </div>

            <!-- Validation Errors -->
            <div class="alert alert-danger mb-4" *ngIf="validationError">
              <strong>Validation Error:</strong> {{ validationError }}
            </div>

            <!-- Action Buttons -->
            <div class="d-flex gap-2">
              <button class="btn btn-outline-secondary flex-grow-1" 
                      (click)="previewScore()" 
                      [disabled]="!canOptimize || loading">
                <span *ngIf="previewing" class="spinner-border spinner-border-sm me-2"></span>
                {{ previewing ? 'Loading...' : 'Preview Score' }}
              </button>
              <button class="btn btn-primary flex-grow-1" 
                      (click)="optimize()" 
                      [disabled]="!canOptimize || loading">
                <span *ngIf="optimizing" class="spinner-border spinner-border-sm me-2"></span>
                <span *ngIf="!optimizing" class="material-icons me-1" style="font-size: 18px;">auto_fix_high</span>
                {{ optimizing ? 'Optimizing...' : 'Optimize Now' }}
              </button>
            </div>
          </div>
        </div>
      </div>

      <!-- Results Panel -->
      <div class="col-lg-7">
        <!-- Loading -->
        <div class="card" *ngIf="loading">
          <div class="card-body text-center py-5">
            <div class="spinner-border text-primary mb-3"></div>
            <p class="text-muted">Loading...</p>
          </div>
        </div>

        <!-- Empty State -->
        <div class="card" *ngIf="!loading && !result">
          <div class="card-body text-center py-5">
            <div class="empty-icon">
              <span class="material-icons">auto_fix_high</span>
            </div>
            <h5 class="mt-3">AI Timetable Optimizer</h5>
            <p class="text-muted" style="max-width: 360px; margin: 12px auto;">
              Select an optimization scope, fill in the required fields, then click Preview or Optimize.
            </p>
            <div class="what-it-does mt-4">
              <h6 style="font-size: 13px; color: var(--text-secondary);">What it does:</h6>
              <ul style="font-size: 12px; text-align: left; max-width: 280px; margin: 12px auto;" class="text-muted">
                <li>Reduces empty gaps in class schedules</li>
                <li>Balances teacher workload across days</li>
                <li>Groups same-level classes together</li>
              </ul>
            </div>
          </div>
        </div>

        <!-- Results -->
        <div class="card" *ngIf="!loading && result">
          <div class="card-header">
            <h5 class="card-title">Optimization Results</h5>
            <span class="badge" 
                  [class.badge-soft-success]="result.improvementPercent > 0"
                  [class.badge-soft-secondary]="result.improvementPercent === 0">
              {{ result.improvementPercent > 0 ? 'Improved!' : 'No Changes Needed' }}
            </span>
          </div>
          <div class="card-body">
            <!-- Scope Info -->
            <div class="scope-info mb-3">
              <span class="badge bg-light text-dark me-2">
                <span class="material-icons" style="font-size: 12px;">{{ modeIcon }}</span>
                {{ modeLabel }}
              </span>
              <span class="text-muted" style="font-size: 12px;">
                Week: {{ result.weekResolved }} | Level: {{ result.levelOptimized }}
              </span>
            </div>

            <!-- Improvement Banner -->
            <div *ngIf="result.improvementPercent > 0" class="improvement-banner">
              <div class="improvement-icon">
                <span class="material-icons">trending_up</span>
              </div>
              <div class="improvement-text">
                <div class="improvement-value">{{ result.improvementPercent | number:'1.1-1' }}%</div>
                <div class="improvement-label">Quality Improvement</div>
              </div>
            </div>

            <!-- Score Comparison -->
            <div class="score-comparison">
              <div class="score-box">
                <div class="score-label">Before</div>
                <div class="score-value text-danger">{{ result.scoreBefore | number:'1.2-2' }}</div>
              </div>
              <div class="score-arrow">
                <span class="material-icons">arrow_forward</span>
              </div>
              <div class="score-box">
                <div class="score-label">After</div>
                <div class="score-value" 
                     [class.text-success]="result.improvementPercent > 0"
                     [class.text-muted]="result.improvementPercent === 0">
                  {{ result.scoreAfter | number:'1.2-2' }}
                </div>
              </div>
            </div>

            <!-- Stats -->
            <div class="row g-3">
              <div class="col-3">
                <div class="stat-box">
                  <div class="stat-value">{{ result.totalSlotsAnalyzed }}</div>
                  <div class="stat-label">Slots</div>
                </div>
              </div>
              <div class="col-3">
                <div class="stat-box">
                  <div class="stat-value">{{ result.classesInvolved }}</div>
                  <div class="stat-label">Classes</div>
                </div>
              </div>
              <div class="col-3">
                <div class="stat-box">
                  <div class="stat-value">{{ result.teachersInvolved }}</div>
                  <div class="stat-label">Teachers</div>
                </div>
              </div>
              <div class="col-3">
                <div class="stat-box">
                  <div class="stat-value">{{ result.swapsApplied }}</div>
                  <div class="stat-label">Swaps</div>
                </div>
              </div>
            </div>

            <!-- Score Breakdown -->
            <div class="score-breakdown mt-4">
              <h6 class="mb-3">Score Breakdown</h6>
              <div class="breakdown-item">
                <span class="breakdown-label">Gap Penalty</span>
                <div class="breakdown-bar">
                  <div class="bar-fill before" [style.width.%]="getBarWidth(result.gapPenaltyBefore, result.scoreBefore)" style="background: #ef4444;"></div>
                  <div class="bar-fill after" [style.width.%]="getBarWidth(result.gapPenaltyAfter, result.scoreBefore)" style="background: #4f46e5;"></div>
                </div>
                <span class="breakdown-value">{{ result.gapPenaltyAfter | number:'1.2-2' }}</span>
              </div>
              <div class="breakdown-item">
                <span class="breakdown-label">Load Variance</span>
                <div class="breakdown-bar">
                  <div class="bar-fill before" [style.width.%]="getBarWidth(result.teacherLoadVarianceBefore, result.scoreBefore)" style="background: #f59e0b;"></div>
                  <div class="bar-fill after" [style.width.%]="getBarWidth(result.teacherLoadVarianceAfter, result.scoreBefore)" style="background: #10b981;"></div>
                </div>
                <span class="breakdown-value">{{ result.teacherLoadVarianceAfter | number:'1.2-2' }}</span>
              </div>
              <div class="breakdown-item">
                <span class="breakdown-label">Level Mismatch</span>
                <div class="breakdown-bar">
                  <div class="bar-fill before" [style.width.%]="getBarWidth(result.levelGroupingPenaltyBefore, result.scoreBefore)" style="background: #8b5cf6;"></div>
                  <div class="bar-fill after" [style.width.%]="getBarWidth(result.levelGroupingPenaltyAfter, result.scoreBefore)" style="background: #06b6d4;"></div>
                </div>
                <span class="breakdown-value">{{ result.levelGroupingPenaltyAfter | number:'1.2-2' }}</span>
              </div>
            </div>

            <!-- Swaps Log -->
            <div *ngIf="result.swaps.length > 0" class="swaps-section mt-4">
              <h6 class="mb-3">Changes Made ({{ result.swaps.length }})</h6>
              <div class="swaps-list">
                <div class="swap-row" *ngFor="let swap of result.swaps | slice:0:10">
                  <div class="swap-icon">
                    <span class="material-icons" style="font-size: 16px;">swap_horiz</span>
                  </div>
                  <div class="swap-info">
                    <div class="swap-text">{{ swap.classA }} ↔ {{ swap.classB }}</div>
                    <div class="swap-meta">
                      <span class="text-muted" style="font-size: 11px;">{{ swap.fromDay }} → {{ swap.toDay }}</span>
                      <span class="badge badge-soft-primary" style="font-size: 10px;">{{ swap.reason }}</span>
                      <span class="text-success" style="font-size: 11px;">-{{ swap.scoreDelta | number:'1.3-3' }}</span>
                    </div>
                  </div>
                </div>
                <div *ngIf="result.swaps.length > 10" class="text-center text-muted" style="font-size: 12px; padding: 8px;">
                  + {{ result.swaps.length - 10 }} more changes
                </div>
              </div>
            </div>

            <!-- Actions -->
            <div class="d-flex gap-2 mt-4">
              <button class="btn btn-outline-secondary" (click)="reset()">
                Reset
              </button>
              <button class="btn btn-primary flex-grow-1" (click)="optimize()" [disabled]="optimizing">
                <span *ngIf="optimizing" class="spinner-border spinner-border-sm me-2"></span>
                Optimize Again
              </button>
              <a [routerLink]="['/admin', 'establishments', establishmentId, 'calendar']" 
                 class="btn btn-success">
                View Timetable
              </a>
            </div>
          </div>
        </div>

        <!-- Error -->
        <div class="alert alert-danger" *ngIf="errorMsg">
          <strong>Error:</strong> {{ errorMsg }}
          <button type="button" class="btn-close position-absolute" style="right: 12px;" (click)="errorMsg = ''"></button>
        </div>
      </div>
    </div>
  `,
  styles: [`
    .mode-selector {
      display: flex;
      gap: 8px;
      margin-bottom: 8px;
    }
    .mode-option {
      flex: 1;
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 4px;
      padding: 12px 8px;
      background: #f8fafc;
      border: 2px solid transparent;
      border-radius: 10px;
      cursor: pointer;
      transition: all 0.2s;
    }
    .mode-option:hover { background: #f1f5f9; }
    .mode-option.active {
      background: white;
      border-color: var(--primary);
      box-shadow: 0 0 0 3px rgba(79, 70, 229, 0.1);
    }
    .mode-option .material-icons { font-size: 24px; color: var(--text-secondary); }
    .mode-option.active .material-icons { color: var(--primary); }
    .mode-option span:last-child { font-size: 12px; font-weight: 500; }

    .scope-info {
      display: flex;
      align-items: center;
      flex-wrap: wrap;
      gap: 8px;
    }
    .scope-info .badge {
      display: flex;
      align-items: center;
      gap: 4px;
    }

    .goal-card {
      background: #f8fafc;
      border: 2px solid transparent;
      border-radius: 12px;
      padding: 14px;
      margin-bottom: 10px;
      cursor: pointer;
      transition: all 0.2s;
    }
    .goal-card:hover { background: #f1f5f9; }
    .goal-card.active {
      background: white;
      border-color: var(--primary);
      box-shadow: 0 0 0 3px rgba(79, 70, 229, 0.1);
    }
    .goal-header { display: flex; align-items: center; gap: 12px; }
    .goal-icon {
      width: 36px; height: 36px;
      border-radius: 8px;
      display: flex; align-items: center; justify-content: center;
      flex-shrink: 0;
    }
    .goal-icon .material-icons { font-size: 18px; }
    .goal-info { flex: 1; }
    .goal-title { font-size: 13px; font-weight: 600; color: var(--text-primary); }
    .goal-desc { font-size: 11px; color: var(--text-muted); }
    .goal-toggle { flex-shrink: 0; }
    .toggle-switch {
      width: 40px; height: 22px;
      background: #e2e8f0;
      border-radius: 11px;
      position: relative;
      transition: background 0.2s;
    }
    .toggle-switch::after {
      content: '';
      position: absolute;
      width: 18px; height: 18px;
      background: white;
      border-radius: 50%;
      top: 2px; left: 2px;
      transition: transform 0.2s;
      box-shadow: 0 1px 3px rgba(0,0,0,0.2);
    }
    .toggle-switch.on { background: var(--primary); }
    .toggle-switch.on::after { transform: translateX(18px); }

    .empty-icon {
      width: 80px; height: 80px;
      margin: 0 auto;
      background: #f1f5f9;
      border-radius: 50%;
      display: flex; align-items: center; justify-content: center;
    }
    .empty-icon .material-icons { font-size: 40px; color: #94a3b8; }

    .improvement-banner {
      display: flex;
      align-items: center;
      gap: 16px;
      background: linear-gradient(135deg, #ecfdf5, #d1fae5);
      border-radius: 12px;
      padding: 16px 20px;
      margin-bottom: 20px;
    }
    .improvement-icon {
      width: 48px; height: 48px;
      background: #10b981;
      border-radius: 50%;
      display: flex; align-items: center; justify-content: center;
      color: white;
    }
    .improvement-icon .material-icons { font-size: 24px; }
    .improvement-text { flex: 1; }
    .improvement-value { font-size: 28px; font-weight: 800; color: #059669; line-height: 1; }
    .improvement-label { font-size: 13px; color: #065f46; }

    .score-comparison {
      display: flex;
      align-items: center;
      justify-content: center;
      gap: 24px;
      padding: 16px;
      background: #f8fafc;
      border-radius: 12px;
      margin-bottom: 16px;
    }
    .score-box { text-align: center; }
    .score-box .score-label { font-size: 11px; text-transform: uppercase; color: var(--text-muted); }
    .score-box .score-value { font-size: 32px; font-weight: 800; }
    .score-arrow { color: var(--text-muted); }
    .score-arrow .material-icons { font-size: 24px; }

    .stat-box {
      background: white;
      border: 1px solid var(--border);
      border-radius: 10px;
      padding: 12px;
      text-align: center;
    }
    .stat-box .stat-value { font-size: 20px; font-weight: 700; color: var(--text-primary); }
    .stat-box .stat-label { font-size: 10px; color: var(--text-muted); text-transform: uppercase; margin-top: 2px; }

    .score-breakdown h6 { font-size: 13px; color: var(--text-secondary); }
    .breakdown-item { display: flex; align-items: center; gap: 12px; margin-bottom: 10px; }
    .breakdown-label { width: 100px; font-size: 12px; color: var(--text-secondary); }
    .breakdown-bar {
      flex: 1;
      height: 10px;
      background: #e2e8f0;
      border-radius: 5px;
      overflow: hidden;
      display: flex;
    }
    .bar-fill { height: 100%; transition: width 0.5s; }
    .bar-fill.before { opacity: 0.5; }
    .bar-fill.after { opacity: 1; }
    .breakdown-value { width: 50px; text-align: right; font-size: 12px; font-weight: 600; }

    .swaps-section h6 { font-size: 13px; color: var(--text-secondary); }
    .swaps-list { max-height: 250px; overflow-y: auto; }
    .swap-row {
      display: flex;
      gap: 10px;
      padding: 10px;
      background: #f8fafc;
      border-radius: 8px;
      margin-bottom: 6px;
    }
    .swap-icon {
      width: 28px; height: 28px;
      background: #eef2ff;
      border-radius: 6px;
      display: flex; align-items: center; justify-content: center;
      color: var(--primary);
      flex-shrink: 0;
    }
    .swap-info { flex: 1; }
    .swap-text { font-size: 12px; font-weight: 600; color: var(--text-primary); }
    .swap-meta { display: flex; gap: 8px; margin-top: 4px; flex-wrap: wrap; }
  `]
})
export class TimetableOptimizerComponent implements OnInit {
  establishmentId!: number;
  levels: string[] = [];
  classes: ClassInfo[] = [];
  
  mode: OptimizationMode = 'LEVEL';
  selectedLevel = '';
  selectedClassName = '';
  academicYear = '2025-2026';
  semester: 'SEMESTER_1' | 'SEMESTER_2' = 'SEMESTER_1';
  weekStart = '';

  gapWeight = 1.0;
  teacherLoadWeight = 1.0;
  levelGroupingWeight = 0.5;
  maxIterations = 500;
  strictConstraints = true;

  loading = false;
  optimizing = false;
  previewing = false;
  result: OptimizationResult | null = null;
  errorMsg = '';
  validationError = '';
  validationErrors: any = {};

  constructor(
    private service: TimetableService,
    private route: ActivatedRoute
  ) {}

  ngOnInit() {
    this.establishmentId = this.route.snapshot.params['id'];
    this.loadData();
  }

  get modeDescription(): string {
    switch(this.mode) {
      case 'CLASS': return 'Optimize a single class\'s schedule';
      case 'LEVEL': return 'Optimize all classes at the same level';
      case 'ESTABLISHMENT': return 'Optimize all timetables in the establishment';
      default: return '';
    }
  }

  get modeLabel(): string {
    switch(this.mode) {
      case 'CLASS': return `Class: ${this.selectedClassName || 'Not selected'}`;
      case 'LEVEL': return `Level: ${this.selectedLevel || 'Not selected'}`;
      case 'ESTABLISHMENT': return 'All Classes';
      default: return '';
    }
  }

  get modeIcon(): string {
    switch(this.mode) {
      case 'CLASS': return 'class';
      case 'LEVEL': return 'layers';
      case 'ESTABLISHMENT': return 'apartment';
      default: return 'schedule';
    }
  }

  setMode(newMode: OptimizationMode) {
    this.mode = newMode;
    this.selectedLevel = '';
    this.selectedClassName = '';
    this.validationErrors = {};
    this.validationError = '';
  }

  loadData() {
    this.loading = true;
    this.service.getClassesByEstablishment(this.establishmentId).subscribe({
      next: (classes) => {
        this.classes = classes;
        const uniqueLevels = [...new Set(classes.map(c => c.level))];
        this.levels = uniqueLevels.filter(l => l);
        this.loading = false;
      },
      error: (err) => {
        console.error('Failed to load data', err);
        this.classes = [];
        this.levels = [];
        this.loading = false;
      }
    });
  }

  get canOptimize(): boolean {
    if (!this.academicYear) return false;
    if (!this.weekStart) return false;
    if (this.mode === 'CLASS' && !this.selectedClassName) return false;
    if (this.mode === 'LEVEL' && !this.selectedLevel) return false;
    return true;
  }

  validate(): boolean {
    this.validationErrors = {};
    this.validationError = '';

    if (!this.academicYear) {
      this.validationErrors.academicYear = true;
      this.validationError = 'Academic year is required';
      return false;
    }

    if (!this.weekStart) {
      this.validationErrors.weekStart = true;
      this.validationError = 'Week start date is required';
      return false;
    }

    if (this.mode === 'CLASS' && !this.selectedClassName) {
      this.validationErrors.className = true;
      this.validationError = 'Class is required when optimizing by CLASS mode';
      return false;
    }

    if (this.mode === 'LEVEL' && !this.selectedLevel) {
      this.validationErrors.level = true;
      this.validationError = 'Level is required when optimizing by LEVEL mode';
      return false;
    }

    return true;
  }

  toggleWeight(type: string) {
    switch(type) {
      case 'gap':
        this.gapWeight = this.gapWeight > 0 ? 0 : 1.0;
        break;
      case 'teacher':
        this.teacherLoadWeight = this.teacherLoadWeight > 0 ? 0 : 1.0;
        break;
      case 'level':
        this.levelGroupingWeight = this.levelGroupingWeight > 0 ? 0 : 0.5;
        break;
    }
  }

  previewScore() {
    if (!this.validate()) return;

    this.previewing = true;
    this.errorMsg = '';

    const request = this.buildRequest(0);
    this.service.optimize(request).subscribe({
      next: (result) => {
        this.result = result;
        this.previewing = false;
      },
      error: (err) => {
        this.errorMsg = err.error?.message || 'Failed to preview score';
        this.previewing = false;
      }
    });
  }

  optimize() {
    if (!this.validate()) return;

    this.optimizing = true;
    this.errorMsg = '';

    const request = this.buildRequest(this.maxIterations);
    this.service.optimize(request).subscribe({
      next: (result) => {
        this.result = result;
        this.optimizing = false;
      },
      error: (err) => {
        this.errorMsg = err.error?.message || 'Optimization failed';
        this.optimizing = false;
      }
    });
  }

  private buildRequest(iterations: number): OptimizationRequest {
    const request: OptimizationRequest = {
      establishmentId: this.establishmentId,
      academicYear: this.academicYear,
      semester: this.semester,
      weekStart: this.weekStart,
      mode: this.mode,
      gapWeight: this.gapWeight,
      teacherLoadWeight: this.teacherLoadWeight,
      levelGroupingWeight: this.levelGroupingWeight,
      maxIterations: iterations,
      strictConstraints: this.strictConstraints
    };

    if (this.mode === 'LEVEL' && this.selectedLevel) {
      request.level = this.selectedLevel;
    }

    if (this.mode === 'CLASS' && this.selectedClassName) {
      request.className = this.selectedClassName;
    }

    return request;
  }

  getBarWidth(value: number, total: number): number {
    if (total === 0) return 0;
    return Math.min(100, (value / total) * 100);
  }

  reset() {
    this.result = null;
    this.mode = 'LEVEL';
    this.selectedLevel = '';
    this.selectedClassName = '';
    this.academicYear = '2025-2026';
    this.semester = 'SEMESTER_1';
    this.weekStart = '';
    this.gapWeight = 1.0;
    this.teacherLoadWeight = 1.0;
    this.levelGroupingWeight = 0.5;
    this.maxIterations = 500;
    this.strictConstraints = true;
    this.validationErrors = {};
    this.validationError = '';
  }
}
