package tn.esprit.projet_pi.Controllers.hadilController;

import lombok.AllArgsConstructor;
import org.springframework.web.bind.annotation.*;
import tn.esprit.projet_pi.Entities.hadilEntity.*;
import tn.esprit.projet_pi.Services.hadilService.hadilInterfaces.IGradeServices;

import java.util.List;
import java.util.Map;

@RestController("note")
@RequestMapping("/grade")
@AllArgsConstructor
public class NoteController {
    private final IGradeServices gradeServices;

    @PostMapping("/add")
    public Grade addGrade(@RequestBody Grade grade) {
        return gradeServices.addGrade(grade);
    }

    @PutMapping("/update")
    public Grade updateGrade(@RequestBody Grade grade) {
        return gradeServices.updateGrade(grade);
    }

    @GetMapping("/retrieve/{idGrade}")
    public Grade retriveGrade(@PathVariable("idGrade") Long idGrade) {
        return gradeServices.retriveGrade(idGrade);
    }

    @DeleteMapping("/remove/{idGrade}")
    public void deleteGrade(@PathVariable("idGrade") Long idGrade) {
        gradeServices.deleteGrade(idGrade);
    }

    @GetMapping("/retrieveall")
    public List<Grade> retriveAllGrades() {
        return gradeServices.retriveAllGrades();
    }

    @GetMapping("/exam/{examId}")
    public List<Grade> getGradesByExam(@PathVariable Long examId) {
        return gradeServices.getGradesByExam(examId);
    }

    /** Prof donne une note (avec vérification pivot) */
    @PostMapping("/assign/{teacherId}/{examId}/{studentId}")
    public Grade assignGrade(
            @PathVariable Long teacherId,
            @PathVariable Long examId,
            @PathVariable Long studentId,
            @RequestParam float score) {
        return gradeServices.assignGrade(teacherId, examId, studentId, score);
    }

    /** Étudiant récupère toutes ses notes */
    @GetMapping("/student/{studentId}")
    public List<Grade> getStudentGrades(@PathVariable Long studentId) {
        return gradeServices.getStudentGrades(studentId);
    }

    /** Moyenne pondérée de l'étudiant */
    @GetMapping("/average/{studentId}")
    public double calculateWeightedAverage(@PathVariable Long studentId) {
        return gradeServices.calculateWeightedAverage(studentId);
    }

    @GetMapping("/badge/{studentId}")
    public String getStudentBadge(@PathVariable Long studentId) {
        return gradeServices.getStudentBadge(studentId);
    }

    /** Évolution des notes de l'étudiant (pour graphique) */
    @GetMapping("/evolution/{studentId}")
    public Map<String, Float> getGradeEvolution(@PathVariable Long studentId) {
        return gradeServices.getGradeEvolution(studentId);
    }

    @GetMapping("/student/{studentId}/dashboard")
    public Map<String, Object> getStudentDashboard(@PathVariable Long studentId) {
        return gradeServices.getStudentDashboard(studentId);
    }
    @GetMapping("/teacher/{teacherId}/class/{schoolClassId}")
    public List<Grade> getTeacherGradesByClass(
            @PathVariable Long teacherId,
            @PathVariable Long schoolClassId) {
        return gradeServices.getTeacherGradesByClass(teacherId, schoolClassId);
    }

    @GetMapping("/analyze/{studentId}")
    public Map<String, String> analyzePerformance(@PathVariable Long studentId) {
        String analysis = gradeServices.analyzeStudentPerformance(studentId);
        return Map.of("analysis", analysis);
    }

    @GetMapping("/risk/{classId}")
    public List<Map<String, Object>> getAtRiskStudents(@PathVariable Long classId) {
        return gradeServices.getAtRiskStudents(classId);
    }
}