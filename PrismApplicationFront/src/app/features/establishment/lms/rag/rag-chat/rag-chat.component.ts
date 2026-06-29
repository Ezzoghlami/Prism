import { Component, Input, OnChanges, OnInit, SimpleChanges } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RagChatContext, RagService } from '../../../../../services/rag.service';

interface ChatMessage {
  role: 'user' | 'assistant';
  content: string;
  timestamp: Date;
}

@Component({
  selector: 'app-rag-chat',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div class="chat-container">
      <div class="chat-header">
        <h3>AI Assistant</h3>
        <span class="status" [class.online]="isOnline">{{ isOnline ? 'Connected' : 'Offline' }}</span>
      </div>

      <div *ngIf="contextBanner" class="context-banner">{{ contextBanner }}</div>

      <div class="chat-messages">
        <div *ngFor="let msg of messages" class="message" [class.user]="msg.role === 'user'" [class.assistant]="msg.role === 'assistant'">
          <div class="message-content">{{ msg.content }}</div>
          <div class="message-time">{{ msg.timestamp | date:'shortTime' }}</div>
        </div>
        <div *ngIf="isLoading" class="message assistant">
          <div class="message-content loading">
            <span class="dot"></span><span class="dot"></span><span class="dot"></span>
          </div>
        </div>
      </div>

      <div class="chat-filters" *ngIf="chatContext.mode === 'general'">
        <select [(ngModel)]="filterType" class="filter-select">
          <option value="">General</option>
          <option value="establishmentId">Establishment</option>
          <option value="teacherId">Teacher</option>
          <option value="studentId">Student</option>
          <option value="className">Class</option>
        </select>
        <input *ngIf="filterType === 'establishmentId'" type="number" [(ngModel)]="filterId" placeholder="Establishment ID" class="filter-input">
        <input *ngIf="filterType === 'teacherId'" type="number" [(ngModel)]="filterId" placeholder="Teacher ID" class="filter-input">
        <input *ngIf="filterType === 'studentId'" type="number" [(ngModel)]="filterId" placeholder="Student ID" class="filter-input">
        <input *ngIf="filterType === 'className'" type="text" [(ngModel)]="filterValue" placeholder="Class Name" class="filter-input">
      </div>

      <div class="chat-input-container">
        <input type="text" [(ngModel)]="newMessage" (keyup.enter)="sendMessage()" placeholder="Ask a question..." class="chat-input">
        <button type="button" (click)="sendMessage()" [disabled]="!newMessage.trim() || isLoading">Send</button>
      </div>
    </div>
  `,
  styles: [`
    .chat-container { display: flex; flex-direction: column; height: 500px; max-width: 640px; margin: 0 auto; border: 1px solid #ddd; border-radius: 8px; background: #fff; }
    .chat-header { display: flex; justify-content: space-between; align-items: center; padding: 15px; background: #4a90d9; color: white; border-radius: 8px 8px 0 0; }
    .chat-header h3 { margin: 0; font-size: 1.1rem; }
    .status { font-size: 12px; padding: 4px 8px; border-radius: 12px; background: #e74c3c; }
    .status.online { background: #27ae60; }
    .context-banner { font-size: 12px; padding: 10px 14px; background: #eef6ff; color: #1e3a5f; border-bottom: 1px solid #dbeafe; }
    .chat-messages { flex: 1; overflow-y: auto; padding: 15px; display: flex; flex-direction: column; gap: 10px; }
    .message { max-width: 80%; padding: 10px 15px; border-radius: 12px; word-wrap: break-word; }
    .message.user { align-self: flex-end; background: #4a90d9; color: white; }
    .message.assistant { align-self: flex-start; background: #f1f1f1; color: #333; }
    .message-content { white-space: pre-wrap; }
    .message-time { font-size: 10px; margin-top: 5px; opacity: 0.7; }
    .loading { display: flex; gap: 4px; }
    .dot { width: 8px; height: 8px; background: #999; border-radius: 50%; animation: bounce 1.4s infinite ease-in-out; }
    .dot:nth-child(1) { animation-delay: 0s; }
    .dot:nth-child(2) { animation-delay: 0.2s; }
    .dot:nth-child(3) { animation-delay: 0.4s; }
    @keyframes bounce { 0%, 80%, 100% { transform: translateY(0); } 40% { transform: translateY(-6px); } }
    .chat-filters { display: flex; gap: 10px; padding: 10px 15px; border-top: 1px solid #eee; background: #f9f9f9; flex-wrap: wrap; }
    .filter-select, .filter-input { padding: 8px; border: 1px solid #ddd; border-radius: 4px; font-size: 14px; }
    .filter-select { flex: 1; min-width: 120px; }
    .filter-input { width: 120px; }
    .chat-input-container { display: flex; gap: 10px; padding: 15px; border-top: 1px solid #ddd; }
    .chat-input { flex: 1; padding: 12px; border: 1px solid #ddd; border-radius: 24px; outline: none; }
    .chat-input:focus { border-color: #4a90d9; }
    button { padding: 10px 20px; background: #4a90d9; color: white; border: none; border-radius: 24px; cursor: pointer; }
    button:disabled { background: #ccc; cursor: not-allowed; }
    button:hover:not(:disabled) { background: #357abd; }
  `]
})
export class RagChatComponent implements OnInit, OnChanges {
  @Input() chatContext: RagChatContext = { mode: 'general' };

  private lastContextKey = '';
  messages: ChatMessage[] = [];
  newMessage = '';
  isLoading = false;
  isOnline = false;
  contextBanner = '';
  filterType = '';
  filterId?: number;
  filterValue = '';

  constructor(private ragService: RagService) {}

  ngOnInit() {
    this.lastContextKey = this.contextKey();
    this.checkHealth();
    this.syncBannerAndWelcome();
  }

  ngOnChanges(changes: SimpleChanges) {
    if (changes['chatContext']) {
      const key = this.contextKey();
      if (key !== this.lastContextKey) {
        this.lastContextKey = key;
        this.messages = [];
      }
      this.syncBannerAndWelcome();
    }
  }

  private contextKey(): string {
    const c = this.chatContext;
    return `${c.mode}-${c.studentId ?? ''}-${c.teacherId ?? ''}-${c.establishmentId ?? ''}-${c.className ?? ''}`;
  }

  private syncBannerAndWelcome() {
    const c = this.chatContext;
    switch (c.mode) {
      case 'student':
        this.contextBanner =
          'Student mode: the assistant uses your student record, class, timetable and absences.';
        break;
      case 'teacher':
        this.contextBanner =
          'Teacher mode: the assistant uses your teaching assignments and schedule context.';
        break;
      case 'establishment':
        this.contextBanner =
          'Establishment mode: the assistant focuses on this school\'s data (departments, classes, rooms, timetables).';
        break;
      default:
        this.contextBanner = '';
    }

    if (c.mode !== 'general' && this.messages.length === 0) {
      this.messages.push({
        role: 'assistant',
        content:
          c.mode === 'student'
            ? 'Hi! Ask anything about your courses, timetable, teachers, or absences — answers are scoped to you.'
            : c.mode === 'teacher'
              ? 'Hi! Ask about your sessions, classes you teach, or workload — answers are scoped to your teacher profile.'
              : 'Hi! Ask about this establishment (enrolment, rooms, timetables, departments).',
        timestamp: new Date()
      });
    }
  }

  checkHealth() {
    this.ragService.getHealth().subscribe({
      next: (h: any) => {
        this.isOnline = !!(h && !h.error);
      },
      error: () => {
        this.isOnline = false;
      }
    });
  }

  sendMessage() {
    if (!this.newMessage.trim() || this.isLoading) return;

    const question = this.newMessage;
    this.messages.push({ role: 'user', content: question, timestamp: new Date() });
    this.newMessage = '';
    this.isLoading = true;

    const request: Record<string, unknown> = { question };
    const c = this.chatContext;

    if (c.mode === 'student' && c.studentId != null) {
      request['studentId'] = c.studentId;
      if (c.className) {
        request['className'] = c.className;
      }
    } else if (c.mode === 'teacher' && c.teacherId != null) {
      request['teacherId'] = c.teacherId;
    } else if (c.mode === 'establishment' && c.establishmentId != null) {
      request['establishmentId'] = c.establishmentId;
    } else {
      if (this.filterType && this.filterId) {
        request[this.filterType] = this.filterId;
      } else if (this.filterType === 'className' && this.filterValue) {
        request['className'] = this.filterValue;
      }
    }

    this.ragService.ask(request as any).subscribe({
      next: (response: any) => {
        const text =
          response?.error === true
            ? String(response?.message || JSON.stringify(response))
            : response.answer || response.response || JSON.stringify(response);
        this.messages.push({
          role: 'assistant',
          content: text,
          timestamp: new Date()
        });
        this.isLoading = false;
        if (response?.error === true) {
          this.isOnline = false;
        }
      },
      error: (err: any) => {
        this.messages.push({
          role: 'assistant',
          content: 'Error: Unable to get response. ' + (err.error?.message || err.message),
          timestamp: new Date()
        });
        this.isLoading = false;
      }
    });
  }
}
