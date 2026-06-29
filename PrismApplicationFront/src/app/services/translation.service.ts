import { Injectable } from '@angular/core';
import { BehaviorSubject } from 'rxjs';

@Injectable({
  providedIn: 'root'
})
export class TranslationService {
  private currentLang = new BehaviorSubject<string>('EN');
  currentLang$ = this.currentLang.asObservable();

  private translations: { [lang: string]: { [key: string]: string } } = {
    'EN': {
      'Home': 'Home',
      'User Management': 'User Management',
      'Manage Users': 'Manage Users',
      'Roles & Permissions': 'Roles & Permissions',
      'Courses': 'Courses',
      'View Courses': 'View Courses',
      'My Curriculum': 'My Curriculum',
      'Exams': 'Exams',
      'Schedule': 'Schedule',
      'Results': 'Results',
      'Academic Store': 'Academic Store',
      'Marketplace': 'Marketplace',
      'My Purchases': 'My Purchases',
      'Internships': 'Internships',
      'Opportunities': 'Opportunities',
      'Applications': 'Applications',
      'Events': 'Events',
      'Calendar': 'Calendar',
      'Registrations': 'Registrations',
      'Establishment': 'Establishment',
      'Overview': 'Overview',
      'Logout': 'Logout',
      'SearchUsersPlaceholder': 'Search users by name, email...',
      'User': 'User',
      'Name': 'Name',
      'Email': 'Email',
      'Role': 'Role',
      'Status': 'Status',
      'ID': 'ID',
      'Actions': 'Actions',
      'Proposer Name': 'Proposer Name',
      'ItemsPerPage': 'Items per page:',
      'ACTIVE': 'ACTIVE',
      'TEACHER': 'TEACHER',
      'ADMIN': 'ADMIN'
    },
    'FR': {
      'Home': 'Accueil',
      'User Management': 'Gestion Utilisateurs',
      'Manage Users': 'Gérer Utils.',
      'Roles & Permissions': 'Rôles & Perms.',
      'Courses': 'Cours',
      'View Courses': 'Voir Cours',
      'My Curriculum': 'Mon Cursus',
      'Exams': 'Examens',
      'Schedule': 'Emploi du temps',
      'Results': 'Résultats',
      'Academic Store': 'Boutique',
      'Marketplace': 'Marché',
      'My Purchases': 'Mes Achats',
      'Internships': 'Stages',
      'Opportunities': 'Opportunités',
      'Applications': 'Candidatures',
      'Events': 'Événements',
      'Calendar': 'Calendrier',
      'Registrations': 'Inscriptions',
      'Establishment': 'Établissement',
      'Overview': 'Aperçu',
      'Logout': 'Déconnexion',
      'SearchUsersPlaceholder': 'Rechercher des utilisateurs par nom, email...',
      'User': 'Utilisateur',
      'Name': 'Nom',
      'Email': 'Email',
      'Role': 'Rôle',
      'Status': 'Statut',
      'ID': 'ID',
      'Actions': 'Actions',
      'Proposer Name': 'Nom du proposeur',
      'ItemsPerPage': 'Éléments par page:',
      'ACTIVE': 'ACTIF',
      'TEACHER': 'ENSEIGNANT',
      'ADMIN': 'ADMIN'
    },
    'AR': {
      'Home': 'الرئيسية',
      'User Management': 'إدارة المستخدمين',
      'Manage Users': 'إدارة المستخدمين',
      'Roles & Permissions': 'الأدوار والصلاحيات',
      'Courses': 'الدورات',
      'View Courses': 'عرض الدورات',
      'My Curriculum': 'منهجي الدراسية',
      'Exams': 'الامتحانات',
      'Schedule': 'الجدول الزمني',
      'Results': 'النتائج',
      'Academic Store': 'المتجر الأكاديمي',
      'Marketplace': 'السوق',
      'My Purchases': 'مشترياتي',
      'Internships': 'التدريب',
      'Opportunities': 'الفرص',
      'Applications': 'الطلبات',
      'Events': 'الفعاليات',
      'Calendar': 'التقويم',
      'Registrations': 'التسجيلات',
      'Establishment': 'المؤسسة',
      'Overview': 'نظرة عامة',
      'Logout': 'تسجيل خروج',
      'SearchUsersPlaceholder': 'ابحث عن المستخدمين بالاسم، البريد الإلكتروني...',
      'User': 'المستخدم',
      'Name': 'الاسم',
      'Email': 'البريد',
      'Role': 'الدور',
      'Status': 'الحالة',
      'ID': 'المعرف',
      'Actions': 'الإجراءات',
      'Proposer Name': 'اسم المقترح',
      'ItemsPerPage': 'عناصر لكل صفحة:',
      'ACTIVE': 'نشط',
      'TEACHER': 'معلم',
      'ADMIN': 'مسؤول'
    }
  };

  setLanguage(lang: string) {
    this.currentLang.next(lang);
  }

  getLanguage() {
    return this.currentLang.value;
  }

  translate(key: string): string {
    const lang = this.currentLang.value;
    return this.translations[lang]?.[key] || key;
  }
}
