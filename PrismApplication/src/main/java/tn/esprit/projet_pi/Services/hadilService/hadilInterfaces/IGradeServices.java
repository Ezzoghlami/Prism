package tn.esprit.projet_pi.Services.hadilService.hadilInterfaces;
import tn.esprit.projet_pi.Entities.hadilEntity.Grade;
import java.util.List;
import java.util.Map;

public interface IGradeServices {
    List<Grade> retriveAllGrades();
    Grade addGrade(Grade grade);
    Grade updateGrade(Grade grade);
    Grade retriveGrade(Long idGrade);
    void deleteGrade(Long idGrade);

    // Business Logic
    Grade assignGrade(Long teacherId, Long examId, Long studentId, float score);
    List<Grade> getStudentGrades(Long studentId);
    List<Grade> getGradesByExam(Long examId);
    double calculateWeightedAverage(Long studentId);
    Map<String, Float> getGradeEvolution(Long studentId);
    String getStudentBadge(Long studentId);
    Map<String, Object> getStudentDashboard(Long studentId);
    List<Grade> getTeacherGradesByClass(Long teacherId, Long schoolClassId);
    String analyzeStudentPerformance(Long studentId);
    List<Map<String, Object>> getAtRiskStudents(Long schoolClassId);
}