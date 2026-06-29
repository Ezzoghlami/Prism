import { Injectable } from '@angular/core';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import { CellHookData } from 'jspdf-autotable';

// ─── Prism Logo (base64 PNG) ────────────────────────────────────────────────
const PRISM_LOGO_BASE64 =
  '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';

// ─── Prism brand colours ─────────────────────────────────────────────────────
const PRISM_BLUE_DARK  = '#1e3a8a'; // navy
const PRISM_BLUE_MID   = '#2563eb'; // royal blue
const PRISM_BLUE_LIGHT = '#38bdf8'; // sky
const PRISM_ACCENT     = '#0ea5e9'; // accent cyan
const PRISM_GRAY       = '#64748b';
const PRISM_LIGHT      = '#f0f9ff';

// ─── Role badge colours (minimal palette) ───────────────────────────────────
const ROLE_COLORS: Record<string, [number, number, number]> = {
  ADMIN:      [51, 65, 85],   // slate-700
  ENSEIGNANT: [71, 85, 105],  // slate-600
  ETUDIANT:   [100, 116, 139] // slate-500
};

// ─── Status badge colours (minimal palette) ─────────────────────────────────
const STATUS_COLORS: Record<string, [number, number, number]> = {
  ACTIVE:    [51, 65, 85],
  PENDING:   [71, 85, 105],
  BLOCKED:   [100, 116, 139],
  SUSPENDED: [100, 116, 139],
  INACTIVE:  [100, 116, 139],
};
@Injectable({ providedIn: 'root' })
export class PrismExportService {

  // ══════════════════════════════════════════════════════════════════════════
  //  PUBLIC API
  // ══════════════════════════════════════════════════════════════════════════

  exportPDF(users: any[], activeFilter?: { term?: string; filter?: string }, establishmentName?: string, adminName?: string): void {
    if (!users.length) return;

    const doc     = new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4' });
    const W       = doc.internal.pageSize.getWidth();
    const H       = doc.internal.pageSize.getHeight();
    const now     = new Date();
    const dateStr = this.formatDate(now);
    const filterLabel = this.buildFilterLabel(activeFilter);

    // ── 1. Header background ────────────────────────────────────────────────
    this.drawHeaderBg(doc, W);

    // ── 2. Logo ─────────────────────────────────────────────────────────────
    doc.addImage(PRISM_LOGO_BASE64, 'JPEG', 10, 6, 16, 16);

    // ── 3. Brand name ────────────────────────────────────────────────────────
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(16);
    doc.setTextColor(30, 41, 59);
    doc.text('PRISM', 30, 14);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.setTextColor(100, 116, 139);
    doc.text('Platform Management System', 30, 19);

    // ── 4. Report title & Establishment ──────────────────────────────────────
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(12);
    doc.setTextColor(30, 41, 59);
    doc.text('User Management Report', W / 2, 11, { align: 'center' });
    
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.5);
    doc.setTextColor(71, 85, 105);
    doc.text(`Scope: ${establishmentName || 'Global Platform'}`, W / 2, 17, { align: 'center' });

    // ── 5. Meta row (right side) ─────────────────────────────────────────────
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.setTextColor(71, 85, 105);
    doc.text(`Exported: ${dateStr}`, W - 10, 10, { align: 'right' });
    doc.text(`Total users: ${users.length}`, W - 10, 16, { align: 'right' });
    doc.text(`Filter: ${filterLabel}`, W - 10, 22, { align: 'right' });

    // ── 6. Thin accent line ──────────────────────────────────────────────────
    doc.setDrawColor(203, 213, 225);
    doc.setLineWidth(0.4);
    doc.line(10, 27, W - 10, 27);

    // ── 7. Stat badges ───────────────────────────────────────────────────────
    const stats = this.computeStats(users);
    this.drawStatBadges(doc, stats, 30, W);

    // ── 8. Data table ────────────────────────────────────────────────────────
    const rows = users.map((u, i) => [
      i + 1,
      `${u.prenom ?? ''} ${u.nom ?? ''}`.trim(),
      u.email ?? '',
      // Translate Role to English
      u.role === 'ETUDIANT' ? 'Student' : u.role === 'ENSEIGNANT' ? 'Teacher' : u.role === 'ADMIN' ? 'Admin' : (u.role ?? 'N/A'),
      u.statut ?? '',
    ]);

    autoTable(doc, {
      head: [['#', 'Full Name', 'Email', 'Role', 'Status']],
      body: rows,
      startY: 46,
      margin: { left: 10, right: 10 },
      styles: {
        fontSize: 8.5,
        cellPadding: 3,
        lineColor: [226, 232, 240],
        lineWidth: 0.2,
        textColor: [30, 41, 59],
      },
      headStyles: {
        fillColor: [241, 245, 249],
        textColor: [30, 41, 59],
        fontStyle: 'bold',
        fontSize: 9,
        halign: 'left',
      },
      columnStyles: {
        0: { halign: 'center', cellWidth: 10, textColor: [100, 116, 139] },
        1: { fontStyle: 'bold', cellWidth: 55 },
        2: { cellWidth: 80, textColor: [71, 85, 105] },
        3: { cellWidth: 35 },
        4: { cellWidth: 35 },
      },

      alternateRowStyles: { fillColor: [248, 250, 252] },
      didDrawCell: () => {},

      didDrawPage: (data: any) => {
        // Only page numbers in footer
        doc.setFont('helvetica', 'normal');
        doc.setFontSize(7);
        doc.setTextColor(148, 163, 184);
        doc.text(`Page ${data.pageNumber} / ${(doc as any).internal.getNumberOfPages()}`, W - 10, H - 5, { align: 'right' });

      },
    });

    // ── 9. Final Signature under table ───────────────────────────────────────
    const finalY = (doc as any).lastAutoTable.finalY + 12;
    doc.setTextColor(0, 0, 128); // Navy Blue
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10);
    const adminLabel = adminName ? adminName : 'Administrator';
    const currentTimeStr = now.toLocaleString('en-US', { dateStyle: 'medium', timeStyle: 'short' });
    doc.text(`Generated by: ${adminLabel} - On: ${currentTimeStr}`, 10, finalY);

    doc.save(`prism-users-${this.fileDate(now)}.pdf`);
  }

  // ─────────────────────────────────────────────────────────────────────────

  exportCSV(users: any[], activeFilter?: { term?: string; filter?: string }): void {
    if (!users.length) return;

    const now    = new Date();
    const stats  = this.computeStats(users);
    const filter = this.buildFilterLabel(activeFilter);

    const lines: string[] = [
      // ── Meta block ────────────────────────────────────────────────────────
      '# ╔════════════════════════════════════════════════════════╗',
      '# ║              PRISM — User Management Export            ║',
      '# ╚════════════════════════════════════════════════════════╝',
      `# Platform,PRISM — Platform Management System`,
      `# Export Date,${this.formatDate(now)}`,
      `# Total Users,${users.length}`,
      `# Active,${stats.active}   Pending,${stats.pending}   Rejected,${stats.rejected}`,
      `# Filter Applied,${filter}`,
      `# Admins,${stats.admin}   Teachers,${stats.teachers}   Students,${stats.students}`,
      '#',
      // ── Column headers ────────────────────────────────────────────────────
      '"#","First Name","Last Name","Email","Role","Status"',
      // ── Data rows ─────────────────────────────────────────────────────────
      ...users.map((u, i) =>
        [
          i + 1,
          this.q(u.prenom),
          this.q(u.nom),
          this.q(u.email),
          this.q(u.role),
          this.q(u.statut),
        ].join(',')
      ),
      '',
      `# Generated by PRISM — ${this.formatDate(now)}`,
    ];

    const csv  = lines.join('\r\n');
    const blob = new Blob(['\uFEFF' + csv, { type: 'text/csv;charset=utf-8;' }] as any,
                          { type: 'text/csv;charset=utf-8;' });
    this.triggerDownload(URL.createObjectURL(blob), `prism-users-${this.fileDate(now)}.csv`);
  }

  exportJSON(users: any[], activeFilter?: { term?: string; filter?: string }): void {
    const now   = new Date();
    const stats = this.computeStats(users);
    const payload = {
      meta: {
        platform: 'PRISM — Platform Management System',
        exportedAt: now.toISOString(),
        totalUsers: users.length,
        filter: this.buildFilterLabel(activeFilter),
        stats,
      },
      users,
    };
    const json = JSON.stringify(payload, null, 2);
    const blob = new Blob([json], { type: 'application/json' });
    this.triggerDownload(URL.createObjectURL(blob), `prism-users-${this.fileDate(now)}.json`);
  }

  exportEntreprisesPDF(
    entreprises: any[],
    activeFilter?: { term?: string; filter?: string }
  ): void {
    if (!entreprises.length) return;

    const doc = new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4' });
    const W = doc.internal.pageSize.getWidth();
    const H = doc.internal.pageSize.getHeight();
    const now = new Date();

    this.drawHeaderBg(doc, W);
    doc.addImage(PRISM_LOGO_BASE64, 'JPEG', 10, 6, 16, 16);

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(18);
    doc.setTextColor(255, 255, 255);
    doc.text('PRISM', 30, 15);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.setTextColor(186, 230, 253);
    doc.text('Platform Management System', 30, 20);

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(12);
    doc.setTextColor(30, 41, 59);
    doc.text('Companies Management Report', W / 2, 11, { align: 'center' });

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.5);
    doc.setTextColor(71, 85, 105);
    doc.text(`Official Export of Companies List`, W / 2, 17, { align: 'center' });

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.setTextColor(71, 85, 105);
    doc.text(`Exported: ${this.formatDate(now)}`, W - 10, 10, { align: 'right' });
    doc.text(`Total companies: ${entreprises.length}`, W - 10, 16, { align: 'right' });
    doc.text(`Filter: ${this.buildEntreprisesFilterLabel(activeFilter)}`, W - 10, 22, { align: 'right' });

    doc.setDrawColor(203, 213, 225);
    doc.setLineWidth(0.4);
    doc.line(10, 27, W - 10, 27);

    const stats = this.computeEntrepriseStats(entreprises);
    this.drawEntrepriseStatBadges(doc, stats, 30, W);

    const rows = entreprises.map((e, i) => [
      i + 1,
      e.nomE ?? '',
      e.emailE ?? '',
      e.telephoneE ?? '',
      e.secteurActiviteE ?? '',
      e.statut ?? '',
      this.formatEntrepriseDate(e.dateInscription),
    ]);

    autoTable(doc, {
      head: [['#', 'Company', 'Email', 'Phone', 'Sector', 'Status', 'Registered']],
      body: rows,
      startY: 46,
      margin: { left: 10, right: 10 },
      styles: {
        fontSize: 8.2,
        cellPadding: 2.8,
        lineColor: [226, 232, 240],
        lineWidth: 0.2,
        textColor: [30, 41, 59],
      },
      headStyles: {
        fillColor: [241, 245, 249],
        textColor: [30, 41, 59],
        fontStyle: 'bold',
        fontSize: 9,
      },
      columnStyles: {
        0: { halign: 'center', cellWidth: 10, textColor: [100, 116, 139] },
        1: { cellWidth: 55, fontStyle: 'bold' },
        2: { cellWidth: 74 },
        3: { cellWidth: 30 },
        4: { cellWidth: 38 },
        5: { cellWidth: 25 },
        6: { cellWidth: 28, halign: 'center' },
      },
      alternateRowStyles: { fillColor: [248, 250, 252] },
      didDrawCell: () => {},
      didDrawPage: (data: any) => {
        doc.setFont('helvetica', 'normal');
        doc.setFontSize(7);
        doc.setTextColor(148, 163, 184);
        doc.text(`Page ${data.pageNumber} / ${(doc as any).internal.getNumberOfPages()}`, W - 10, H - 5, { align: 'right' });
      },
    });

    doc.save(`prism-companies-${this.fileDate(now)}.pdf`);
  }

  exportEntreprisesCSV(
    entreprises: any[],
    activeFilter?: { term?: string; filter?: string }
  ): void {
    if (!entreprises.length) return;

    const now = new Date();
    const stats = this.computeEntrepriseStats(entreprises);
    const filter = this.buildEntreprisesFilterLabel(activeFilter);

    const lines: string[] = [
      '# PRISM — Companies Management Export',
      `# Export Date,${this.formatDate(now)}`,
      `# Total Companies,${entreprises.length}`,
      `# Active,${stats.active}   Pending,${stats.pending}   Blocked,${stats.blocked}   Suspended,${stats.suspended}`,
      `# Filter Applied,${filter}`,
      '#',
      '"#","ID","Company","Email","Phone","Sector","Address","Status","Registered"',
      ...entreprises.map((e, i) =>
        [
          i + 1,
          this.q(e.idEntreprise),
          this.q(e.nomE),
          this.q(e.emailE),
          this.q(e.telephoneE),
          this.q(e.secteurActiviteE),
          this.q(e.adresseE),
          this.q(e.statut),
          this.q(this.formatEntrepriseDate(e.dateInscription)),
        ].join(',')
      ),
    ];

    const csv = lines.join('\r\n');
    const blob = new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8;' });
    this.triggerDownload(URL.createObjectURL(blob), `prism-companies-${this.fileDate(now)}.csv`);
  }

  exportEntreprisesJSON(
    entreprises: any[],
    activeFilter?: { term?: string; filter?: string }
  ): void {
    const now = new Date();
    const payload = {
      meta: {
        platform: 'PRISM — Platform Management System',
        exportedAt: now.toISOString(),
        totalCompanies: entreprises.length,
        filter: this.buildEntreprisesFilterLabel(activeFilter),
        stats: this.computeEntrepriseStats(entreprises),
      },
      companies: entreprises,
    };

    const json = JSON.stringify(payload, null, 2);
    const blob = new Blob([json], { type: 'application/json' });
    this.triggerDownload(URL.createObjectURL(blob), `prism-companies-${this.fileDate(now)}.json`);
  }

  // ══════════════════════════════════════════════════════════════════════════
  //  PRIVATE HELPERS — PDF
  // ══════════════════════════════════════════════════════════════════════════

  private drawHeaderBg(doc: jsPDF, W: number): void {
    // Minimal light header
    doc.setFillColor(248, 250, 252);
    doc.rect(0, 0, W, 28, 'F');
    doc.setFillColor(226, 232, 240);
    doc.rect(0, 27, W, 1, 'F');
  }

  private drawStatBadges(doc: jsPDF, stats: any, y: number, W: number): void {
   const badges = [
  { label: 'Active',   value: stats.active,   color: [51, 65, 85]   as [number,number,number] },
  { label: 'Pending',  value: stats.pending,  color: [71, 85, 105]  as [number,number,number] },
  { label: 'Blocked',  value: stats.blocked,  color: [100, 116, 139] as [number,number,number] },
  { label: 'Admins',   value: stats.admin,    color: [51, 65, 85]   as [number,number,number] },
  { label: 'Teachers', value: stats.teachers, color: [71, 85, 105]  as [number,number,number] },
  { label: 'Students', value: stats.students, color: [100, 116, 139] as [number,number,number] },
];

    const bw = (W - 20) / badges.length;

    badges.forEach((b, i) => {
      const x = 10 + i * bw;

      // badge pill background
      const [r, g, bl] = b.color;
      doc.setFillColor(r, g, bl);
      doc.roundedRect(x, y, bw - 3, 10, 2, 2, 'F');

      // value
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(11);
      doc.setTextColor(255, 255, 255);
      doc.text(String(b.value), x + (bw - 3) / 2, y + 5.5, { align: 'center' });

      // label under
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(6.5);
      doc.setTextColor(71, 85, 105);
      doc.text(b.label, x + (bw - 3) / 2, y + 13, { align: 'center' });
    });
  }

  private drawBadge(
    doc: jsPDF, text: string,
    x: number, y: number, h: number,
    palette: Record<string, [number, number, number]>,
    customKey?: string
  ): void {
    const key   = (customKey || text).toUpperCase();
    const color = palette[key] ?? [100, 116, 139];
    const [r, g, b] = color;

    // soft tinted background
    doc.setFillColor(r, g, b);
    doc.setGState(doc.GState({ opacity: 0.12 }));
    doc.roundedRect(x, y, 28, h, 1.5, 1.5, 'F');
    doc.setGState(doc.GState({ opacity: 1 }));

    // text
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7.5);
    doc.setTextColor(r, g, b);
    doc.text(text, x + 14, y + h / 2 + 0.5, { align: 'center', baseline: 'middle' });
  }

  private drawFooter(doc: jsPDF, W: number, H: number,
                     date: Date, page: number, total: number): void {
    doc.setDrawColor(226, 232, 240);
    doc.setLineWidth(0.3);
    doc.line(10, H - 10, W - 10, H - 10);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7);
    doc.setTextColor(148, 163, 184);

    doc.text('© PRISM — Platform Management System', 10, H - 5);
    doc.text(`Generated on ${this.formatDate(date)}`, W / 2, H - 5, { align: 'center' });
    doc.text(`Page ${page} / ${total}`, W - 10, H - 5, { align: 'right' });
  }

  // ══════════════════════════════════════════════════════════════════════════
  //  PRIVATE HELPERS — General
  // ══════════════════════════════════════════════════════════════════════════

  private computeStats(users: any[]) {
    return {
      active:   users.filter(u => u.statut?.toUpperCase() === 'ACTIVE').length,
      pending:  users.filter(u => u.statut?.toUpperCase() === 'PENDING').length,
      rejected: users.filter(u => u.statut?.toUpperCase() === 'REJECTED').length,
      admin:    users.filter(u => u.role?.toUpperCase()   === 'ADMIN').length,
      teachers: users.filter(u => u.role?.toUpperCase()   === 'ENSEIGNANT').length,
      students: users.filter(u => u.role?.toUpperCase()   === 'ETUDIANT').length,
    };
  }

  private computeEntrepriseStats(entreprises: any[]) {
    const count = (status: string) =>
      entreprises.filter(e => String(e?.statut ?? '').toUpperCase() === status).length;

    return {
      active: count('ACTIVE'),
      pending: count('PENDING'),
      blocked: count('BLOCKED'),
      suspended: count('SUSPENDED'),
    };
  }

  private buildFilterLabel(f?: { term?: string; filter?: string }): string {
    if (!f?.term) return 'None (all users)';
    return `${f.filter ?? 'name'} = "${f.term}"`;
  }

  private buildEntreprisesFilterLabel(f?: { term?: string; filter?: string }): string {
    if (!f?.term) return 'None (all companies)';
    return `${f.filter ?? 'name'} = "${f.term}"`;
  }

  private drawEntrepriseStatBadges(doc: jsPDF, stats: any, y: number, W: number): void {
    const badges = [
      { label: 'Active', value: stats.active, color: [51, 65, 85] as [number, number, number] },
      { label: 'Pending', value: stats.pending, color: [71, 85, 105] as [number, number, number] },
      { label: 'Blocked', value: stats.blocked, color: [100, 116, 139] as [number, number, number] },
      { label: 'Suspended', value: stats.suspended, color: [100, 116, 139] as [number, number, number] },
    ];

    const bw = (W - 20) / badges.length;
    badges.forEach((b, i) => {
      const x = 10 + i * bw;
      const [r, g, bl] = b.color;
      doc.setFillColor(r, g, bl);
      doc.roundedRect(x, y, bw - 3, 10, 2, 2, 'F');
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(11);
      doc.setTextColor(255, 255, 255);
      doc.text(String(b.value), x + (bw - 3) / 2, y + 5.5, { align: 'center' });
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(6.5);
      doc.setTextColor(100, 116, 139);
      doc.text(b.label, x + (bw - 3) / 2, y + 13, { align: 'center' });
    });
  }

  private formatEntrepriseDate(input: any): string {
    if (!input) return '';
    if (Array.isArray(input)) {
      const [year, month, day, hour = 0, minute = 0] = input;
      return this.formatDate(new Date(year, month - 1, day, hour, minute));
    }
    const d = new Date(input);
    return Number.isNaN(d.getTime()) ? String(input) : this.formatDate(d);
  }

  private formatDate(d: Date): string {
    return d.toLocaleString('en-GB', {
      day: '2-digit', month: 'short', year: 'numeric',
      hour: '2-digit', minute: '2-digit',
    });
  }

  private fileDate(d: Date): string {
    return d.toISOString().slice(0, 10);
  }

  private q(v: any): string {
    return `"${String(v ?? '').replace(/"/g, '""')}"`;
  }

  private triggerDownload(url: string, filename: string): void {
    const a = document.createElement('a');
    a.href = url; a.download = filename; a.click();
    URL.revokeObjectURL(url);
  }
}