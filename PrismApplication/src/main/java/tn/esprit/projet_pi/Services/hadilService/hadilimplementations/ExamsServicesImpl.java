package tn.esprit.projet_pi.Services.hadilService.hadilimplementations;

import lombok.AllArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import tn.esprit.projet_pi.Entities.MaraneEntities.User;
import tn.esprit.projet_pi.Entities.hadilEntity.Exams;
import tn.esprit.projet_pi.Entities.hadilEntity.Grade;
import tn.esprit.projet_pi.Entities.Learning.Course;
import tn.esprit.projet_pi.Entities.mohamedEntity.SchoolClass;
import tn.esprit.projet_pi.Entities.mohamedEntity.TeacherCourse;
import tn.esprit.projet_pi.Entities.mohamedEntity.TimetableSlot;
import tn.esprit.projet_pi.Enums.hadilEnums.ExamStatus;
import tn.esprit.projet_pi.Enums.hadilEnums.GradeStatus;
import tn.esprit.projet_pi.Enums.MaraneEnums.Role;

import tn.esprit.projet_pi.Repositories.MaraneRepositories.UserRepository;
import tn.esprit.projet_pi.Repositories.mohamedRepository.CourseRepository;
import tn.esprit.projet_pi.Repositories.mohamedRepository.SchoolClassRepository;
import tn.esprit.projet_pi.Repositories.mohamedRepository.TeacherCourseRepository;
import tn.esprit.projet_pi.Repositories.hadilRepository.ExamsRepository;
import tn.esprit.projet_pi.Repositories.hadilRepository.GradeRepository;
import tn.esprit.projet_pi.Repositories.mohamedRepository.TimetableSlotRepository;
import tn.esprit.projet_pi.Services.hadilService.hadilInterfaces.IExamsServices;

import java.time.LocalDateTime;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.stream.Collectors;

@AllArgsConstructor
@Service
@Transactional
public class ExamsServicesImpl implements IExamsServices {

    ExamsRepository examsRepository;
    GradeRepository gradeRepository;
    UserRepository userRepository;
    TimetableSlotRepository timetableSlotRepository;
    CourseRepository courseRepository;
    SchoolClassRepository schoolClassRepository;
    TeacherCourseRepository teacherCourseRepository;

    // ============ CRUD DE BASE ============

    @Override
    public List<Exams> retriveAllExams() {
        return examsRepository.findAll();
    }

    @Override
    public List<Exams> getExamsByEstablishment(Long establishmentId) {
        List<Long> classIds = schoolClassRepository.findAll().stream()
                .filter(c -> c.getDepartment() != null
                        && c.getDepartment().getEstablishment() != null
                        && c.getDepartment().getEstablishment().getId().equals(establishmentId))
                .map(SchoolClass::getId)
                .collect(Collectors.toList());

        return examsRepository.findAll().stream()
                .filter(e -> classIds.contains(e.getSchoolClassId()))
                .collect(Collectors.toList());
    }

    @Override
    public Exams addExam(Exams exam) {
        return examsRepository.save(exam);
    }

    @Override
    @Transactional
    public Exams updateExam(Exams updatedExam) {
        Exams existingExam = examsRepository.findById(updatedExam.getIdExam())
                .orElseThrow(() -> new RuntimeException("Exam not found with id: " + updatedExam.getIdExam()));

        if (updatedExam.getTitle() != null) existingExam.setTitle(updatedExam.getTitle());
        if (updatedExam.getStartedAt() != null) existingExam.setStartedAt(updatedExam.getStartedAt());
        if (updatedExam.getFinishedAt() != null) existingExam.setFinishedAt(updatedExam.getFinishedAt());
        if (updatedExam.getDuration() > 0) existingExam.setDuration(updatedExam.getDuration());

        if (updatedExam.getExamType() != null) existingExam.setExamType(updatedExam.getExamType());
        if (updatedExam.getStatus() != null) existingExam.setStatus(updatedExam.getStatus());
        if (updatedExam.getCourse() != null) {
            existingExam.setCourse(updatedExam.getCourse());
            // Automatically sync coefficient from the new course
            if (updatedExam.getCourse().getCoefficient() != null) {
                existingExam.setCoefficient(updatedExam.getCourse().getCoefficient());
            }
        }

        return examsRepository.save(existingExam);
    }

    @Override
    public String uploadCorrection(Long examId, Long teacherId, org.springframework.web.multipart.MultipartFile file) {
        Exams exam = retriveExam(examId);

        if (!exam.getTeacher().getId().equals(teacherId)) {
            throw new RuntimeException("You are not the teacher associated with this exam.");
        }

        if (file.isEmpty() || !"application/pdf".equals(file.getContentType())) {
            throw new RuntimeException("File must be a valid PDF.");
        }

        try {
            String uploadDir = "uploads/corrections/";
            java.nio.file.Path uploadPath = java.nio.file.Paths.get(uploadDir);
            if (!java.nio.file.Files.exists(uploadPath)) {
                java.nio.file.Files.createDirectories(uploadPath);
            }

            String fileName = "correction_" + examId + "_" + java.util.UUID.randomUUID() + ".pdf";
            java.nio.file.Path filePath = uploadPath.resolve(fileName);
            java.nio.file.Files.copy(file.getInputStream(), filePath, java.nio.file.StandardCopyOption.REPLACE_EXISTING);

            exam.setCorrectionPdfPath(filePath.toString());
            examsRepository.save(exam);

            return fileName;
        } catch (java.io.IOException e) {
            throw new RuntimeException("Could not store the file. Error: " + e.getMessage());
        }
    }

    @Override
    public byte[] getCorrectionPdf(Long examId, Long studentId) {
        User student = userRepository.findById(studentId)
                .orElseThrow(() -> new RuntimeException("Student not found"));
        Exams exam = retriveExam(examId);

        if (!student.getClassId().equals(exam.getSchoolClassId())) {
            throw new RuntimeException("You are not enrolled in the class for this exam.");
        }

        if (exam.getStatus() != ExamStatus.FINISHED) {
            throw new RuntimeException("Correction is not available yet. The exam must be finished.");
        }

        if (exam.getCorrectionPdfPath() == null) {
            throw new RuntimeException("No correction PDF found for this exam.");
        }

        try {
            return java.nio.file.Files.readAllBytes(java.nio.file.Paths.get(exam.getCorrectionPdfPath()));
        } catch (java.io.IOException e) {
            throw new RuntimeException("Error reading correction PDF file.");
        }
    }

    @Override
    public Exams retriveExam(Long idExam) {
        return examsRepository.findById(idExam)
                .orElseThrow(() -> new RuntimeException("Exam not found with id: " + idExam));
    }

    @Override
    public void deleteExam(Long idExam) {
        examsRepository.deleteById(idExam);
    }

    // ============ FONCTIONS METIER ============

    @Override
    public Exams addExamToClass(Long teacherId, Long schoolClassId, Long courseId, Exams exam) {
        User teacher = userRepository.findById(teacherId)
                .orElseThrow(() -> new RuntimeException("Teacher not found with id: " + teacherId));

        if (teacher.getRole() != Role.ENSEIGNANT) {
            throw new RuntimeException("User is not a teacher");
        }

        // Verify teacher is assigned to this course via TeacherCourse
        if (courseId != null && courseId != 0) {
            boolean isAssignedToCourse = teacherCourseRepository.existsByTeacherIdAndCourseId(teacherId, courseId);
            if (!isAssignedToCourse) {
                throw new RuntimeException("Teacher is not assigned to this course");
            }
            Course course = courseRepository.findById(courseId)
                    .orElseThrow(() -> new RuntimeException("Course not found with id: " + courseId));
            exam.setCourse(course);
            // Automatically set coefficient from the course
            if (course.getCoefficient() != null) {
                exam.setCoefficient(course.getCoefficient());
            }
        } else {
            // Fallback: check via timetable slot assignment
            checkTeacherAssignment(teacherId, schoolClassId);
        }

        exam.setTeacher(teacher);
        exam.setSchoolClassId(schoolClassId);
        return examsRepository.save(exam);
    }

    @Override
    public List<Exams> getExamsByStudent(Long studentId) {
        User student = userRepository.findById(studentId)
                .orElseThrow(() -> new RuntimeException("Student not found with id: " + studentId));
        return examsRepository.findBySchoolClassId(student.getClassId());
    }

    @Override
    public Grade addGradeToStudent(Long examId, Long studentId, Long teacherId, float score) {
        Exams exam = examsRepository.findById(examId)
                .orElseThrow(() -> new RuntimeException("Exam not found with id: " + examId));
        User student = userRepository.findById(studentId)
                .orElseThrow(() -> new RuntimeException("Student not found with id: " + studentId));
        User teacher = userRepository.findById(teacherId)
                .orElseThrow(() -> new RuntimeException("Teacher not found with id: " + teacherId));

        if (student.getRole() != Role.ETUDIANT) {
            throw new RuntimeException("L'utilisateur n'est pas un étudiant");
        }
        if (teacher.getRole() != Role.ENSEIGNANT) {
            throw new RuntimeException("L'utilisateur n'est pas un enseignant");
        }

        // Verify teacher owns the exam
        if (!exam.getTeacher().getId().equals(teacherId)) {
            throw new RuntimeException("Teacher is not assigned to this exam");
        }

        if (student.getClassId() == null || !student.getClassId().equals(exam.getSchoolClassId())) {
            throw new RuntimeException("L'étudiant n'appartient pas à la classe de cet examen");
        }

        Grade grade = new Grade();
        grade.setExam(exam);
        grade.setStudent(student);
        grade.setTeacher(teacher);
        grade.setScore(score);
        grade.setGradedAt(LocalDateTime.now());
        grade.setStatus(score >= 10 ? GradeStatus.PASSED : GradeStatus.FAILED);

        return gradeRepository.save(grade);
    }

    @Override
    public List<SchoolClass> getClassesForTeacher(Long teacherId) {
        List<TimetableSlot> slots = timetableSlotRepository.findByTeacherId(teacherId);
        return slots.stream()
                .filter(slot -> slot != null && slot.getTimetable() != null
                        && slot.getTimetable().getSchoolClass() != null)
                .map(slot -> slot.getTimetable().getSchoolClass())
                .distinct()
                .collect(Collectors.toList());
    }

    @Override
    public Map<String, Object> getExamStats(Long examId) {
        Exams exam = retriveExam(examId);
        List<Grade> grades = gradeRepository.findByExamIdExam(examId);

        Map<String, Object> stats = new HashMap<>();
        int total = grades.size();

        if (total == 0) {
            stats.put("average", 0);
            stats.put("max", 0);
            stats.put("min", 0);
            stats.put("successRate", 0);
            stats.put("total", 0);
            return stats;
        }

        double sum = 0;
        float max = -1.0f;
        float min = 21.0f;
        int passed = 0;

        for (Grade g : grades) {
            float s = g.getScore();
            sum += s;
            if (s > max) max = s;
            if (s < min) min = s;
            if (s >= 10) passed++;
        }

        stats.put("average", sum / total);
        stats.put("max", max);
        stats.put("min", (min == 21.0f) ? 0 : min);
        stats.put("successRate", (double) passed / total * 100);
        stats.put("total", total);

        return stats;
    }

    /**
     * Returns only the exams that belong to courses assigned to this teacher
     * via the TeacherCourse table. Teachers can only see exams they created
     * for their assigned courses.
     */
    @Override
    public List<Exams> getExamsByTeacher(Long teacherId) {
        // Get course IDs assigned to this teacher via TeacherCourse
        List<TeacherCourse> teacherCourses = teacherCourseRepository.findByTeacherId(teacherId);
        
        // Fallback: if no explicit assignments exist, show all exams for this teacher
        if (teacherCourses.isEmpty()) {
            return examsRepository.findByTeacherId(teacherId);
        }

        Set<Long> assignedCourseIds = teacherCourses.stream()
                .map(tc -> tc.getCourse().getId())
                .collect(Collectors.toSet());

        // Return only the teacher's own exams whose course is in their assigned list
        return examsRepository.findByTeacherId(teacherId)
                .stream()
                .filter(exam -> exam.getCourse() == null
                        || assignedCourseIds.contains(exam.getCourse().getId()))
                .collect(Collectors.toList());
    }

    @Override
    public List<User> getStudentsByClass(Long classId) {
        return userRepository.findByClassId(classId)
                .stream()
                .filter(user -> user.getRole() == Role.ETUDIANT)
                .collect(Collectors.toList());
    }

    @Override
    public List<Course> getCoursesForTeacher(Long teacherId) {
        // Return courses assigned via TeacherCourse table (primary source)
        List<TeacherCourse> teacherCourses = teacherCourseRepository.findByTeacherId(teacherId);
        if (!teacherCourses.isEmpty()) {
            return teacherCourses.stream()
                    .map(TeacherCourse::getCourse)
                    .distinct()
                    .collect(Collectors.toList());
        }
        // Fallback: courses via timetable slots
        List<TimetableSlot> slots = timetableSlotRepository.findByTeacherId(teacherId);
        List<Long> courseIds = slots.stream()
                .filter(slot -> slot != null && slot.getCourseId() != null)
                .map(TimetableSlot::getCourseId)
                .distinct()
                .collect(Collectors.toList());
        return courseRepository.findAllById(courseIds);
    }

    @Override
    public List<Course> getCoursesForTeacherAndClass(Long teacherId, Long schoolClassId) {
        // Courses assigned to teacher via TeacherCourse, filtered by class timetable
        Set<Long> assignedCourseIds = teacherCourseRepository.findByTeacherId(teacherId)
                .stream()
                .map(tc -> tc.getCourse().getId())
                .collect(Collectors.toSet());

        List<TimetableSlot> slots = timetableSlotRepository.findByTeacherId(teacherId);
        List<Long> courseIds = slots.stream()
                .filter(slot -> slot != null
                        && slot.getCourseId() != null
                        && slot.getTimetable() != null
                        && slot.getTimetable().getSchoolClass() != null
                        && slot.getTimetable().getSchoolClass().getId().equals(schoolClassId)
                        && assignedCourseIds.contains(slot.getCourseId()))
                .map(TimetableSlot::getCourseId)
                .distinct()
                .collect(Collectors.toList());

        return courseRepository.findAllById(courseIds);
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

    // ============ PDF MANAGEMENT ============

    @Override
    public String uploadPdf(Long examId, Long teacherId, org.springframework.web.multipart.MultipartFile file) {
        Exams exam = retriveExam(examId);

        if (!exam.getTeacher().getId().equals(teacherId)) {
            throw new RuntimeException("You are not the teacher associated with this exam.");
        }

        if (file.isEmpty() || !"application/pdf".equals(file.getContentType())) {
            throw new RuntimeException("File must be a valid PDF.");
        }

        try {
            String uploadDir = "uploads/exams/";
            java.nio.file.Path uploadPath = java.nio.file.Paths.get(uploadDir);
            if (!java.nio.file.Files.exists(uploadPath)) {
                java.nio.file.Files.createDirectories(uploadPath);
            }

            String fileName = "exam_" + examId + "_" + java.util.UUID.randomUUID() + ".pdf";
            java.nio.file.Path filePath = uploadPath.resolve(fileName);
            java.nio.file.Files.copy(file.getInputStream(), filePath, java.nio.file.StandardCopyOption.REPLACE_EXISTING);

            exam.setPdfPath(filePath.toString());
            examsRepository.save(exam);

            return fileName;
        } catch (java.io.IOException e) {
            throw new RuntimeException("Could not store the file. Error: " + e.getMessage());
        }
    }

    @Override
    public byte[] getExamPdf(Long examId, Long studentId) {
        User student = userRepository.findById(studentId)
                .orElseThrow(() -> new RuntimeException("Student not found"));
        Exams exam = retriveExam(examId);

        if (!student.getClassId().equals(exam.getSchoolClassId())) {
            throw new RuntimeException("You are not enrolled in the class for this exam.");
        }

        if (exam.getPdfPath() == null) {
            throw new RuntimeException("No PDF subject found for this exam.");
        }

        try {
            return java.nio.file.Files.readAllBytes(java.nio.file.Paths.get(exam.getPdfPath()));
        } catch (java.io.IOException e) {
            throw new RuntimeException("Error reading PDF file.");
        }
    }

    @Override
    public void finishExam(Long idExam) {
        Exams exam = retriveExam(idExam);
        exam.setStatus(ExamStatus.FINISHED);
        examsRepository.save(exam);
    }

    @Override
    public void reopenExam(Long idExam) {
        Exams exam = retriveExam(idExam);
        exam.setStatus(ExamStatus.OPEN);
        examsRepository.save(exam);
    }

    @Override
    public Map<String, Object> getExamStatus(Long examId) {
        Exams exam = retriveExam(examId);
        Map<String, Object> result = new HashMap<>();
        LocalDateTime now = LocalDateTime.now();

        if (exam.getStatus() == ExamStatus.FINISHED) {
            result.put("status", "FINISHED");
            result.put("timeRemaining", 0);
        } else if (exam.getStartedAt() != null && now.isBefore(exam.getStartedAt())) {
            result.put("status", "NOT_STARTED");
            long secondsUntilStart = java.time.Duration.between(now, exam.getStartedAt()).getSeconds();
            result.put("secondsUntilStart", secondsUntilStart);
        } else if (exam.getFinishedAt() != null && now.isAfter(exam.getFinishedAt())) {
            result.put("status", "FINISHED");
            result.put("timeRemaining", 0);
        } else {
            result.put("status", "IN_PROGRESS");
            if (exam.getFinishedAt() != null) {
                long secondsRemaining = java.time.Duration.between(now, exam.getFinishedAt()).getSeconds();
                result.put("timeRemaining", secondsRemaining);
            }
        }

        result.put("title", exam.getTitle());
        result.put("startedAt", exam.getStartedAt());
        result.put("finishedAt", exam.getFinishedAt());
        return result;
    }

    @Override
    public Map<String, Object> getTeacherDashboard(Long teacherId) {
        List<Exams> exams = getExamsByTeacher(teacherId); // uses filtered method
        List<SchoolClass> classes = getClassesForTeacher(teacherId);

        long totalStudents = classes.stream()
                .mapToLong(c -> userRepository.findByClassId(c.getId())
                        .stream()
                        .filter(u -> u.getRole() == Role.ETUDIANT)
                        .count())
                .sum();

        Map<String, Object> dashboard = new HashMap<>();
        dashboard.put("totalExams", exams.size());
        dashboard.put("activeExams", exams.stream()
                .filter(e -> e.getStatus() != ExamStatus.FINISHED).count());
        dashboard.put("finishedExams", exams.stream()
                .filter(e -> e.getStatus() == ExamStatus.FINISHED).count());
        dashboard.put("totalStudents", totalStudents);
        dashboard.put("classCount", classes.size());

        return dashboard;
    }

    @Override
    public Map<String, Object> getTeacherDashboardByClass(Long teacherId, Long schoolClassId) {
        List<TeacherCourse> teacherCourses = teacherCourseRepository.findByTeacherId(teacherId);
        List<Exams> allExams = examsRepository.findByTeacherIdAndSchoolClassId(teacherId, schoolClassId);
        
        List<Exams> exams;
        if (teacherCourses.isEmpty()) {
            exams = allExams;
        } else {
            Set<Long> assignedCourseIds = teacherCourses.stream()
                    .map(tc -> tc.getCourse().getId())
                    .collect(Collectors.toSet());
            exams = allExams.stream()
                    .filter(exam -> exam.getCourse() == null || assignedCourseIds.contains(exam.getCourse().getId()))
                    .collect(Collectors.toList());
        }

        long totalStudents = userRepository.findByClassId(schoolClassId)
                .stream()
                .filter(u -> u.getRole() == Role.ETUDIANT)
                .count();

        Map<String, Object> dashboard = new HashMap<>();
        dashboard.put("totalExams", exams.size());
        dashboard.put("activeExams", exams.stream()
                .filter(e -> e.getStatus() != ExamStatus.FINISHED).count());
        dashboard.put("finishedExams", exams.stream()
                .filter(e -> e.getStatus() == ExamStatus.FINISHED).count());
        dashboard.put("totalStudents", totalStudents);
        dashboard.put("classCount", 1);

        return dashboard;
    }

    @Override
    public List<Exams> getExamsByTeacherAndClass(Long teacherId, Long schoolClassId) {
        List<TeacherCourse> teacherCourses = teacherCourseRepository.findByTeacherId(teacherId);
        List<Exams> allExams = examsRepository.findByTeacherIdAndSchoolClassId(teacherId, schoolClassId);

        if (teacherCourses.isEmpty()) {
            return allExams;
        }

        Set<Long> assignedCourseIds = teacherCourses.stream()
                .map(tc -> tc.getCourse().getId())
                .collect(Collectors.toSet());

        return allExams.stream()
                .filter(exam -> exam.getCourse() == null || assignedCourseIds.contains(exam.getCourse().getId()))
                .collect(Collectors.toList());
    }

    @Override
    public Map<String, Object> getAdminDashboard(Long establishmentId) {
        List<Exams> exams = getExamsByEstablishment(establishmentId);

        long totalStudents = schoolClassRepository.findAll().stream()
                .filter(c -> c.getDepartment() != null
                        && c.getDepartment().getEstablishment() != null
                        && c.getDepartment().getEstablishment().getId().equals(establishmentId))
                .mapToLong(c -> userRepository.findByClassId(c.getId())
                        .stream()
                        .filter(u -> u.getRole() == Role.ETUDIANT)
                        .count())
                .sum();

        long classCount = schoolClassRepository.findAll().stream()
                .filter(c -> c.getDepartment() != null
                        && c.getDepartment().getEstablishment() != null
                        && c.getDepartment().getEstablishment().getId().equals(establishmentId))
                .count();

        Map<String, Object> dashboard = new HashMap<>();
        dashboard.put("totalExams", exams.size());
        dashboard.put("activeExams", exams.stream()
                .filter(e -> e.getStatus() != ExamStatus.FINISHED).count());
        dashboard.put("finishedExams", exams.stream()
                .filter(e -> e.getStatus() == ExamStatus.FINISHED).count());
        dashboard.put("totalStudents", totalStudents);
        dashboard.put("classCount", classCount);

        return dashboard;
    }
    @Override
    public List<Grade> getGradesByTeacherClassAndCourse(Long teacherId, Long classId, Long courseId) {
        return gradeRepository.findByTeacherIdAndExam_SchoolClassIdAndExam_CourseId(teacherId, classId, courseId);
    }

    @Override
    public List<Grade> getGradesByStudentAndCourse(Long studentId, Long courseId) {
        return gradeRepository.findByStudentIdAndExam_CourseId(studentId, courseId);
    }
}
