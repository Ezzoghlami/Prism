package tn.esprit.projet_pi.Services.hadilService.hadilimplementations;

import lombok.AllArgsConstructor;
import org.springframework.stereotype.Service;
import tn.esprit.projet_pi.Enums.hadilEnums.ExamStatus;
import tn.esprit.projet_pi.Enums.hadilEnums.GradeStatus;
import tn.esprit.projet_pi.Enums.MaraneEnums.Role;
import tn.esprit.projet_pi.Entities.hadilEntity.Exams;
import tn.esprit.projet_pi.Entities.hadilEntity.Grade;
import tn.esprit.projet_pi.Entities.MaraneEntities.User;
import tn.esprit.projet_pi.Repositories.hadilRepository.ExamsRepository;
import tn.esprit.projet_pi.Repositories.hadilRepository.GradeRepository;
import tn.esprit.projet_pi.Repositories.mohamedRepository.TimetableSlotRepository;
import tn.esprit.projet_pi.Repositories.MaraneRepositories.UserRepository;

import tn.esprit.projet_pi.Entities.mohamedEntity.TimetableSlot;
import tn.esprit.projet_pi.Services.hadilService.hadilInterfaces.IGradeServices;

import java.time.LocalDateTime;
import java.util.HashMap;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

@AllArgsConstructor
@Service
public class GradeServicesImpl implements IGradeServices {

    GradeRepository gradeRepository;
    ExamsRepository examsRepository;
    UserRepository userRepository;
    TimetableSlotRepository timetableSlotRepository;

    @Override
    public List<Grade> retriveAllGrades() {
        return gradeRepository.findAll();
    }

    @Override
    public Grade addGrade(Grade grade) {
        return gradeRepository.save(grade);
    }

    @Override
    public Grade updateGrade(Grade grade) {
        return gradeRepository.save(grade);
    }

    @Override
    public Grade retriveGrade(Long idGrade) {
        return gradeRepository.findById(idGrade).orElse(null);
    }

    @Override
    public void deleteGrade(Long idGrade) {
        gradeRepository.deleteById(idGrade);
    }

    @Override
    public Grade assignGrade(Long teacherId, Long examId, Long studentId, float score) {
        Exams exam = examsRepository.findById(examId)
                .orElseThrow(() -> new RuntimeException("Exam not found with id: " + examId));
        // Removed restriction: allow grading even if exam not explicitly marked as FINISHED

        User student = userRepository.findById(studentId)
                .orElseThrow(() -> new RuntimeException("Student not found with id: " + studentId));
        if (student.getRole() != Role.ETUDIANT) {
            throw new RuntimeException("L'utilisateur n'est pas un étudiant");
        }
        User teacher = userRepository.findById(teacherId)
                .orElseThrow(() -> new RuntimeException("Teacher not found with id: " + teacherId));
        if (teacher.getRole() != Role.ENSEIGNANT) {
            throw new RuntimeException("L'utilisateur n'est pas un enseignant");
        }

        checkTeacherAssignment(teacherId, exam.getSchoolClassId());

        if (student.getClassId() == null || !student.getClassId().equals(exam.getSchoolClassId())) {
            throw new RuntimeException("L'étudiant n'appartient pas à la classe assignée à cet examen");
        }

        Grade grade;
        List<Grade> existing = gradeRepository.findByExamIdExamAndStudentId(examId, studentId);
        if (!existing.isEmpty()) {
            grade = existing.get(0);
        } else {
            grade = new Grade();
            grade.setExam(exam);
            grade.setStudent(student);
        }
        
        grade.setTeacher(teacher);
        grade.setScore(score);
        grade.setGradedAt(LocalDateTime.now());
        grade.setStatus(score >= 10 ? GradeStatus.PASSED : GradeStatus.FAILED);

        return gradeRepository.save(grade);
    }

    @Override
    public List<Grade> getStudentGrades(Long studentId) {
        return gradeRepository.findByStudentId(studentId);
    }

    @Override
    public double calculateWeightedAverage(Long studentId) {
        List<Grade> grades = gradeRepository.findByStudentId(studentId);
        if (grades.isEmpty()) return 0;

        double weightedSum = 0;
        double coeffSum = 0;

        for (Grade g : grades) {
            float coeff = g.getExam().getCoefficient();
            weightedSum += (g.getScore() * coeff);
            coeffSum += coeff;
        }

        return coeffSum == 0 ? 0 : weightedSum / coeffSum;
    }

    @Override
    public String getStudentBadge(Long studentId) {
        double average = calculateWeightedAverage(studentId);

        if (average >= 16) return "GOLD";
        if (average >= 14) return "SILVER";
        if (average >= 10) return "BRONZE";
        return "KEEP_GROWING";
    }

    @Override
    public Map<String, Float> getGradeEvolution(Long studentId) {
        List<Grade> grades = gradeRepository.findByStudentId(studentId);
        Map<String, Float> evolution = new LinkedHashMap<>();

        // Order by date if possible (assuming naturally ordered or sorted here)
        grades.stream()
                .sorted((g1, g2) -> g1.getGradedAt().compareTo(g2.getGradedAt()))
                .forEach(g -> {
                    String label = g.getGradedAt().getMonthValue() + "/" + g.getGradedAt().getDayOfMonth() + " - " + g.getExam().getTitle();
                    evolution.put(label, g.getScore());
                });

        return evolution;
    }

    @Override
    public List<Grade> getGradesByExam(Long examId) {
        return gradeRepository.findByExamIdExam(examId);
    }

    private void checkTeacherAssignment(Long teacherId, Long schoolClassId) {
        List<TimetableSlot> slots = timetableSlotRepository.findByTeacherId(teacherId);
        boolean isAssigned = slots.stream()
                .filter(slot -> slot != null && slot.getTimetable() != null && slot.getTimetable().getSchoolClass() != null)
                .anyMatch(slot -> slot.getTimetable().getSchoolClass().getId().equals(schoolClassId));

        if (!isAssigned) {
            throw new RuntimeException("Teacher not assigned to this class");
        }
    }

    @Override
    public Map<String, Object> getStudentDashboard(Long studentId) {
        User student = userRepository.findById(studentId)
                .orElseThrow(() -> new RuntimeException("Student not found"));

        List<Grade> grades = gradeRepository.findByStudentId(studentId);
        List<Exams> exams = examsRepository.findBySchoolClassId(student.getClassId());
        double average = calculateWeightedAverage(studentId);
        String badge = getStudentBadge(studentId);

        long completedExams = grades.stream()
                .map(g -> g.getExam().getIdExam())
                .distinct().count();

        long pendingExams = exams.stream()
                .filter(e -> e.getStatus() != ExamStatus.FINISHED)
                .filter(e -> grades.stream()
                        .noneMatch(g -> g.getExam().getIdExam().equals(e.getIdExam())))
                .count();

        Map<String, Object> dashboard = new HashMap<>();
        dashboard.put("totalExams", exams.size());
        dashboard.put("completedExams", completedExams);
        dashboard.put("pendingExams", pendingExams);
        dashboard.put("average", average);
        dashboard.put("badge", badge);
        dashboard.put("passedGrades", grades.stream()
                .filter(g -> g.getStatus() == GradeStatus.PASSED).count());
        dashboard.put("failedGrades", grades.stream()
                .filter(g -> g.getStatus() == GradeStatus.FAILED).count());

        return dashboard;
    }
    @Override
    public List<Grade> getTeacherGradesByClass(Long teacherId, Long schoolClassId) {
        return gradeRepository.findByTeacherIdAndExam_SchoolClassId(teacherId, schoolClassId);
    }

    @Override
    public String analyzeStudentPerformance(Long studentId) {
        List<Grade> grades = gradeRepository.findByStudentId(studentId);
        if (grades.isEmpty()) return "Aucune note disponible pour analyse.";

        // Préparer le texte des notes (ex: "Math: 15, Physique: 8")
        StringBuilder sb = new StringBuilder();
        for (Grade g : grades) {
            sb.append(g.getExam().getTitle())
              .append(": ")
              .append(g.getScore())
              .append(", ");
        }

        String badge = getStudentBadge(studentId);
        sb.append("Current Status: ").append(badge).append(". ");

        String url = "http://127.0.0.1:8055/analyze-grades";
        org.springframework.web.client.RestTemplate rest = new org.springframework.web.client.RestTemplate();

        Map<String, Object> body = new HashMap<>();
        body.put("grades", sb.toString());
        body.put("student_id", studentId);

        try {
            // Using Map.class to parse the JSON response {"analysis": "..."}
            Map<String, Object> response = rest.postForObject(url, body, Map.class);
            return response != null ? (String) response.get("analysis") : "Erreur lors de l'analyse.";
        } catch (Exception e) {
            return "Le service d'analyse IA est en cours de démarrage ou temporairement indisponible. Veuillez réessayer dans quelques secondes.";
        }
    }

    @Override
    public List<Map<String, Object>> getAtRiskStudents(Long schoolClassId) {
        List<User> students = userRepository.findByClassId(schoolClassId);
        List<Map<String, Object>> atRiskList = new java.util.ArrayList<>();
        org.springframework.web.client.RestTemplate rest = new org.springframework.web.client.RestTemplate();
        String url = "http://127.0.0.1:8055/predict";

        for (User student : students) {
            List<Grade> grades = gradeRepository.findByStudentId(student.getId());
            if (grades.isEmpty()) continue;

            StringBuilder sb = new StringBuilder();
            for (Grade g : grades) {
                sb.append(g.getExam().getTitle()).append(": ").append(g.getScore()).append(", ");
            }
            String badge = getStudentBadge(student.getId());
            sb.append("Current Status: ").append(badge).append(". ");

            Map<String, Object> body = new HashMap<>();
            body.put("grades", sb.toString());

            try {
                Map<String, Object> response = rest.postForObject(url, body, Map.class);
                if (response != null && response.containsKey("probability")) {
                    Number probNum = (Number) response.get("probability");
                    double prob = probNum.doubleValue();
                    
                    if (prob < 50) {
                        Map<String, Object> riskData = new HashMap<>();
                        riskData.put("studentName", student.getPrenom() + " " + student.getNom());
                        riskData.put("studentId", student.getId());
                        riskData.put("probability", prob);
                        riskData.put("average", calculateWeightedAverage(student.getId()));
                        atRiskList.add(riskData);
                    }
                }
            } catch (Exception e) {
                System.err.println("❌ Error calling AI prediction for student " + student.getId() + ": " + e.getMessage());
            }
        }
        return atRiskList;
    }
}
