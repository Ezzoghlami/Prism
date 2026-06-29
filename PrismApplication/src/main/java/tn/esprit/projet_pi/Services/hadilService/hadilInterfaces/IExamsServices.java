package tn.esprit.projet_pi.Services.hadilService.hadilInterfaces;
import tn.esprit.projet_pi.Entities.Learning.Course;
import tn.esprit.projet_pi.Entities.hadilEntity.Exams;
import tn.esprit.projet_pi.Entities.hadilEntity.Grade;
import tn.esprit.projet_pi.Entities.mohamedEntity.SchoolClass;

import tn.esprit.projet_pi.Entities.MaraneEntities.User;
import org.springframework.web.multipart.MultipartFile;
import java.util.List;
import java.util.Map;

public interface IExamsServices {
    // CRUD de base
    List<Exams> retriveAllExams();
    Exams addExam(Exams exam);
    Exams updateExam(Exams exam);
    Exams retriveExam(Long idExam);
    void deleteExam(Long idExam);

    // Fonctions métier
    Exams addExamToClass(Long teacherId, Long schoolClassId, Long courseId, Exams exam);
    List<Exams> getExamsByStudent(Long studentId);
    Grade addGradeToStudent(Long examId, Long studentId, Long teacherId, float score);
    List<SchoolClass> getClassesForTeacher(Long teacherId);
    Map<String, Object> getExamStats(Long examId);
    List<Exams> getExamsByTeacher(Long teacherId);
    List<Exams> getExamsByEstablishment(Long establishmentId);

    List<User> getStudentsByClass(Long classId);
    List<Course> getCoursesForTeacher(Long teacherId);
    List<Course> getCoursesForTeacherAndClass(Long teacherId, Long schoolClassId);

    // PDF Management
    String uploadPdf(Long examId, Long teacherId, MultipartFile file);
    byte[] getExamPdf(Long examId, Long studentId);
    void finishExam(Long idExam);
    void reopenExam(Long idExam);
    String uploadCorrection(Long examId, Long teacherId, org.springframework.web.multipart.MultipartFile file);
    byte[] getCorrectionPdf(Long examId, Long studentId);

    Map<String, Object> getExamStatus(Long idExam);
    Map<String, Object> getTeacherDashboard(Long teacherId);
    Map<String, Object> getTeacherDashboardByClass(Long teacherId, Long schoolClassId);
    Map<String, Object> getAdminDashboard(Long establishmentId);
    List<Exams> getExamsByTeacherAndClass(Long teacherId, Long schoolClassId);
    
    List<Grade> getGradesByTeacherClassAndCourse(Long teacherId, Long classId, Long courseId);
    List<Grade> getGradesByStudentAndCourse(Long studentId, Long courseId);
}