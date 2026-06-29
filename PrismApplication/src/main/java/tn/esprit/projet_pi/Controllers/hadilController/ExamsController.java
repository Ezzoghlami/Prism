package tn.esprit.projet_pi.Controllers.hadilController;

import lombok.AllArgsConstructor;
import org.springframework.web.bind.annotation.*;
import tn.esprit.projet_pi.Entities.Learning.Course;
import tn.esprit.projet_pi.Entities.hadilEntity.Exams;
import tn.esprit.projet_pi.Entities.hadilEntity.Grade;
import tn.esprit.projet_pi.Entities.mohamedEntity.SchoolClass;
import tn.esprit.projet_pi.Entities.MaraneEntities.User;
import tn.esprit.projet_pi.Services.hadilService.hadilInterfaces.IExamsServices;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/exam")
@AllArgsConstructor
public class ExamsController {

    private final IExamsServices examsServices;

    @PostMapping("/add")
    public Exams addExam(@RequestBody Exams exam) {
        return examsServices.addExam(exam);
    }

    @PutMapping("/update")
    public Exams updateExam(@RequestBody Exams exam) {
        return examsServices.updateExam(exam);
    }

    @GetMapping("/retrieve/{idExam}")
    public Exams retriveExam(@PathVariable Long idExam) {
        return examsServices.retriveExam(idExam);
    }

    @DeleteMapping("/remove/{idExam}")
    public void deleteExam(@PathVariable Long idExam) {
        examsServices.deleteExam(idExam);
    }

    @GetMapping("/retrieveall")
    public List<Exams> retriveAllExams() {
        return examsServices.retriveAllExams();
    }
    
    @GetMapping("/establishment/{establishmentId}")
    public List<Exams> getExamsByEstablishment(@PathVariable Long establishmentId) {
        return examsServices.getExamsByEstablishment(establishmentId);
    }

    @GetMapping("/admin/dashboard/{establishmentId}")
    public Map<String, Object> getAdminDashboard(@PathVariable Long establishmentId) {
        return examsServices.getAdminDashboard(establishmentId);
    }

    /** Prof crée un examen pour une classe (vérifie qu'il l'enseigne) */
    @PostMapping("/addToClass/{teacherId}/{schoolClassId}/{courseId}")
    public Exams addExamToClass(
            @PathVariable Long teacherId,
            @PathVariable Long schoolClassId,
            @PathVariable Long courseId,
            @RequestBody Exams exam) {
        return examsServices.addExamToClass(teacherId, schoolClassId, courseId, exam);
    }

    /** Étudiant récupère ses examens (via sa classe) */
    @GetMapping("/student/{studentId}")
    public List<Exams> getExamsByStudent(@PathVariable Long studentId) {
        return examsServices.getExamsByStudent(studentId);
    }

    /** Prof donne une note à un étudiant */
    @PostMapping("/grade/{examId}/{studentId}/{teacherId}")
    public Grade addGradeToStudent(
            @PathVariable Long examId,
            @PathVariable Long studentId,
            @PathVariable Long teacherId,
            @RequestParam float score) {
        return examsServices.addGradeToStudent(examId, studentId, teacherId, score);
    }

    /** Prof récupère ses classes via TimetableSlot → Timetable → SchoolClass */
    @GetMapping("/teacher-classes/{teacherId}")
    public List<SchoolClass> getClassesForTeacher(@PathVariable Long teacherId) {
        return examsServices.getClassesForTeacher(teacherId);
    }

    /** Statistiques d'un examen */
    @GetMapping("/stats/{examId}")
    public Map<String, Object> getExamStats(@PathVariable Long examId) {
        return examsServices.getExamStats(examId);
    }

    /** Étudiants d'une classe */
    @GetMapping("/class-students/{classId}")
    public List<User> getStudentsByClass(@PathVariable Long classId) {
        return examsServices.getStudentsByClass(classId);
    }

    /** Cours enseignés par un prof */
    @GetMapping("/teacher-courses/{teacherId}")
    public List<Course> getCoursesForTeacher(@PathVariable Long teacherId) {
        return examsServices.getCoursesForTeacher(teacherId);
    }

    @GetMapping("/teacher-courses/{teacherId}/class/{schoolClassId}")
    public List<Course> getCoursesForTeacherAndClass(
            @PathVariable Long teacherId,
            @PathVariable Long schoolClassId) {
        return examsServices.getCoursesForTeacherAndClass(teacherId, schoolClassId);
    }
    @GetMapping("/teacher/{teacherId}")
    public List<Exams> getExamsByTeacher(@PathVariable Long teacherId) {
        return examsServices.getExamsByTeacher(teacherId);
    }

    @PostMapping("/{examId}/upload-pdf/{teacherId}")
    public String uploadPdf(
            @PathVariable Long examId,
            @PathVariable Long teacherId,
            @RequestParam("file") org.springframework.web.multipart.MultipartFile file) {
        return examsServices.uploadPdf(examId, teacherId, file);
    }

    @PostMapping("/{examId}/upload-correction/{teacherId}")
    public String uploadCorrection(
            @PathVariable Long examId,
            @PathVariable Long teacherId,
            @RequestParam("file") org.springframework.web.multipart.MultipartFile file) {
        return examsServices.uploadCorrection(examId, teacherId, file);
    }

    @GetMapping("/{examId}/pdf/{studentId}")
    public org.springframework.http.ResponseEntity<byte[]> getExamPdf(
            @PathVariable Long examId,
            @PathVariable Long studentId) {
        byte[] pdfContent = examsServices.getExamPdf(examId, studentId);
        return org.springframework.http.ResponseEntity.ok()
                .contentType(org.springframework.http.MediaType.APPLICATION_PDF)
                .header(org.springframework.http.HttpHeaders.CONTENT_DISPOSITION, "inline; filename=\"exam_subject.pdf\"")
                .body(pdfContent);
    }

    @GetMapping("/{examId}/correction/{studentId}")
    public org.springframework.http.ResponseEntity<byte[]> getCorrectionPdf(
            @PathVariable Long examId,
            @PathVariable Long studentId) {
        byte[] pdfContent = examsServices.getCorrectionPdf(examId, studentId);
        return org.springframework.http.ResponseEntity.ok()
                .contentType(org.springframework.http.MediaType.APPLICATION_PDF)
                .header(org.springframework.http.HttpHeaders.CONTENT_DISPOSITION, "inline; filename=\"correction.pdf\"")
                .body(pdfContent);
    }

    @PutMapping("/{idExam}/finish")
    public void finishExam(@PathVariable Long idExam) {
        examsServices.finishExam(idExam);
    }

    @PutMapping("/{idExam}/reopen")
    public void reopenExam(@PathVariable Long idExam) {
        examsServices.reopenExam(idExam);
    }

    @GetMapping("/{examId}/status")
    public Map<String, Object> getExamStatus(@PathVariable Long examId) {
        return examsServices.getExamStatus(examId);
    }

    @GetMapping("/teacher/{teacherId}/dashboard")
    public Map<String, Object> getTeacherDashboard(@PathVariable Long teacherId) {
        return examsServices.getTeacherDashboard(teacherId);
    }

    @GetMapping("/teacher/{teacherId}/class/{schoolClassId}/dashboard")
    public Map<String, Object> getTeacherDashboardByClass(
            @PathVariable Long teacherId,
            @PathVariable Long schoolClassId) {
        return examsServices.getTeacherDashboardByClass(teacherId, schoolClassId);
    }

    @GetMapping("/teacher/{teacherId}/class/{schoolClassId}")
    public List<Exams> getExamsByTeacherAndClass(
            @PathVariable Long teacherId,
            @PathVariable Long schoolClassId) {
        return examsServices.getExamsByTeacherAndClass(teacherId, schoolClassId);
    }

    @GetMapping("/teacher/{teacherId}/class/{classId}/course/{courseId}/grades")
    public List<Grade> getGradesByTeacherClassAndCourse(
            @PathVariable Long teacherId,
            @PathVariable Long classId,
            @PathVariable Long courseId) {
        return examsServices.getGradesByTeacherClassAndCourse(teacherId, classId, courseId);
    }

    @GetMapping("/student/{studentId}/course/{courseId}/grades")
    public List<Grade> getGradesByStudentAndCourse(
            @PathVariable Long studentId,
            @PathVariable Long courseId) {
        return examsServices.getGradesByStudentAndCourse(studentId, courseId);
    }
}
