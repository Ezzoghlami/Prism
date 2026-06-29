package tn.esprit.projet_pi.Services.hadilService.hadilimplementations;

import lombok.AllArgsConstructor;
import org.springframework.stereotype.Service;
import tn.esprit.projet_pi.DTO.hadildto.*;
import tn.esprit.projet_pi.Enums.hadilEnums.AttemptStatus;
import tn.esprit.projet_pi.Entities.hadilEntity.ExamAttempt;
import tn.esprit.projet_pi.Entities.hadilEntity.Exams;
import tn.esprit.projet_pi.Entities.MaraneEntities.User;
import tn.esprit.projet_pi.Repositories.hadilRepository.ExamAttemptRepository;
import tn.esprit.projet_pi.Repositories.hadilRepository.ExamsRepository;
import tn.esprit.projet_pi.Repositories.mohamedRepository.TimetableSlotRepository;
import tn.esprit.projet_pi.Repositories.MaraneRepositories.UserRepository;
import tn.esprit.projet_pi.Services.hadilService.hadilInterfaces.IExamAttemptServices;

import java.time.LocalDateTime;
import java.util.List;

@Service
@AllArgsConstructor
public class ExamAttemptServicesImpl implements IExamAttemptServices {

    private final ExamAttemptRepository examAttemptRepository;
    private final ExamsRepository examsRepository;
    private final UserRepository userRepository;
    private final TimetableSlotRepository timetableSlotRepository;
    private final tn.esprit.projet_pi.Repositories.mohamedRepository.SchoolClassRepository schoolClassRepository;

    // ------------------ GET ALL ------------------
    @Override
    public List<ExamAttemptDTO> retrieveAllAttempts() {
        return examAttemptRepository.findAll()
                .stream()
                .map(this::mapToDTO)
                .toList();
    }

    // ------------------ GET ONE ------------------
    @Override
    public ExamAttemptDTO retrieveAttempt(Long idAttempt) {
        ExamAttempt attempt = examAttemptRepository.findById(idAttempt)
                .orElseThrow(() -> new RuntimeException("Attempt not found"));
        return mapToDTO(attempt);
    }

    // ------------------ START ------------------
    @Override
    public ExamAttemptDTO startAttempt(Long studentId, Long examId) {

        User student = userRepository.findById(studentId)
                .orElseThrow(() -> new RuntimeException("Student not found"));

        Exams exam = examsRepository.findById(examId)
                .orElseThrow(() -> new RuntimeException("Exam not found"));

        if (exam.getStatus() == tn.esprit.projet_pi.Enums.hadilEnums.ExamStatus.FINISHED) {
            throw new RuntimeException("This exam is finished and no longer accepting attempts.");
        }

        // Verify that the start date has arrived
        if (exam.getStartedAt() != null && LocalDateTime.now().isBefore(exam.getStartedAt())) {
            throw new RuntimeException("Exam has not started yet. It starts on: " + exam.getStartedAt());
        }

        ExamAttempt attempt = examAttemptRepository
                .findByStudent_IdAndExam_IdExam(studentId, examId)
                .orElse(null);

        if (attempt != null) {
            if (attempt.getAttemptStatus() == AttemptStatus.IN_PROGRESS) {
                return mapToDTO(attempt);
            }

            if (attempt.getAttemptStatus() == AttemptStatus.RETRY_APPROVED) {
                // Reset attempt for retry
                attempt.setAttemptStatus(AttemptStatus.IN_PROGRESS);
                attempt.setStartTime(LocalDateTime.now());
                attempt.setEndTime(null);
                attempt.setDurationUsed(0);
                attempt.setSubmissionStatus(false);
                attempt.setFraudFlag(false);
                return mapToDTO(examAttemptRepository.save(attempt));
            }

            if (attempt.getAttemptStatus() == AttemptStatus.NEED_PROF_PERMISSION) {
                throw new RuntimeException("Waiting for professor's permission to retry");
            }

            // Other terminal states
            throw new RuntimeException("Exam already finished. Status: " + attempt.getAttemptStatus());
        }

        ExamAttempt newAttempt = ExamAttempt.builder()
                .student(student)
                .exam(exam)
                .startTime(LocalDateTime.now())
                .attemptStatus(AttemptStatus.IN_PROGRESS)
                .build();

        return mapToDTO(examAttemptRepository.save(newAttempt));
    }

    // ------------------ SUBMIT ------------------
    @Override
    public ExamAttemptDTO submitAttempt(Long attemptId) {

        ExamAttempt attempt = examAttemptRepository.findById(attemptId)
                .orElseThrow(() -> new RuntimeException("Not found"));

        if (attempt.getAttemptStatus() != AttemptStatus.IN_PROGRESS) {
            throw new RuntimeException("Not in progress");
        }

        LocalDateTime now = LocalDateTime.now();
        attempt.setEndTime(now);

        long minutes = java.time.Duration.between(attempt.getStartTime(), now).toMinutes();
        int totalDuration = attempt.getExam().getDuration();
        attempt.setDurationUsed((int) minutes);

        // Rule: cannot submit before half time
        if (minutes < totalDuration / 2) {
            throw new RuntimeException("Cannot submit yet. You must wait at least half of the exam duration ("
                    + (totalDuration / 2) + " mins).");
        }

        if (minutes > totalDuration) {
            attempt.setAttemptStatus(AttemptStatus.BLOCKED_TIME);
        } else {
            attempt.setAttemptStatus(AttemptStatus.SUBMITTED);
            attempt.setSubmissionStatus(true);
        }

        return mapToDTO(examAttemptRepository.save(attempt));
    }

    // ------------------ FRAUD ------------------
    @Override
    public ExamAttemptDTO reportFraud(Long attemptId) {

        ExamAttempt attempt = examAttemptRepository.findById(attemptId)
                .orElseThrow(() -> new RuntimeException("Not found"));

        attempt.setFraudFlag(true);
        attempt.setAttemptStatus(AttemptStatus.BLOCKED_FRAUD);
        attempt.setEndTime(LocalDateTime.now());

        return mapToDTO(examAttemptRepository.save(attempt));
    }

    // ------------------ TAB SWITCH ------------------
    @Override
    public ExamAttemptDTO reportTabSwitch(Long attemptId) {
        ExamAttempt attempt = examAttemptRepository.findById(attemptId)
            .orElseThrow(() -> new RuntimeException("Attempt not found"));

        if (attempt.getAttemptStatus() != AttemptStatus.IN_PROGRESS) {
            return mapToDTO(attempt);
        }

        int newCount = attempt.getTabSwitchCount() + 1;
        attempt.setTabSwitchCount(newCount);

        if (newCount == 1) {
            // First violation: warning only, status stays IN_PROGRESS
            examAttemptRepository.save(attempt);
        } else if (newCount >= 2) {
            // Second violation: permanent block
            attempt.setFraudFlag(true);
            attempt.setAttemptStatus(AttemptStatus.BLOCKED_FRAUD);
            attempt.setEndTime(LocalDateTime.now());
            examAttemptRepository.save(attempt);
        }

        return mapToDTO(attempt);
    }

    // ------------------ REQUEST RETRY ------------------
    @Override
    public ExamAttemptDTO requestRetryPermission(Long attemptId) {

        ExamAttempt attempt = examAttemptRepository.findById(attemptId)
                .orElseThrow(() -> new RuntimeException("Not found"));

        if (attempt.getAttemptStatus() != AttemptStatus.BLOCKED_FRAUD &&
                attempt.getAttemptStatus() != AttemptStatus.BLOCKED_TIME &&
                attempt.getAttemptStatus() != AttemptStatus.SUBMITTED) {
            throw new RuntimeException("Cannot request retry from status: " + attempt.getAttemptStatus());
        }

        attempt.setAttemptStatus(AttemptStatus.NEED_PROF_PERMISSION);

        return mapToDTO(examAttemptRepository.save(attempt));
    }

    // ------------------ APPROVE RETRY ------------------
    @Override
    public ExamAttemptDTO approveRetry(Long attemptId, Long teacherId, boolean approved) {

        ExamAttempt attempt = examAttemptRepository.findById(attemptId)
                .orElseThrow(() -> new RuntimeException("Not found"));

        User teacher = userRepository.findById(teacherId)
                .orElseThrow(() -> new RuntimeException("Teacher not found"));

        if (approved) {
            attempt.setAttemptStatus(AttemptStatus.RETRY_APPROVED);
        } else {
            attempt.setAttemptStatus(
                    attempt.isFraudFlag()
                            ? AttemptStatus.BLOCKED_FRAUD
                            : AttemptStatus.BLOCKED_TIME);
        }

        return mapToDTO(examAttemptRepository.save(attempt));
    }

    
    private ExamAttemptDTO mapToDTO(ExamAttempt attempt) {

        ExamAttemptDTO dto = new ExamAttemptDTO();

        dto.setIdAttempt(attempt.getIdAttempt());
        dto.setStudentId(attempt.getStudent() != null ? attempt.getStudent().getId() : null);
        dto.setExamId(attempt.getExam() != null ? attempt.getExam().getIdExam() : null);
        dto.setStatus(attempt.getAttemptStatus().name());
        dto.setDurationUsed(attempt.getDurationUsed());
        dto.setFraudFlag(attempt.isFraudFlag());
        dto.setSubmissionStatus(attempt.isSubmissionStatus());
        dto.setStartTime(attempt.getStartTime());
        dto.setEndTime(attempt.getEndTime());
        dto.setTabSwitchCount(attempt.getTabSwitchCount());
        dto.setWrittenAnswer(attempt.getWrittenAnswer());

        return dto;
    }

    // ------------------ GET STUDENT ATTEMPTS ------------------
    @Override
    public List<ExamAttemptDTO> getStudentAttempts(Long studentId) {
        return examAttemptRepository.findByStudent_Id(studentId)
                .stream()
                .map(this::mapToDTO)
                .toList();
    }

    // ------------------ GET EXAM ATTEMPTS ------------------
    @Override
    public List<ExamAttemptDTO> getExamAttempts(Long examId) {
        return examAttemptRepository.findByExam_IdExam(examId)
                .stream()
                .map(this::mapToDTO)
                .toList();
    }

    // ------------------ GET FRAUDS BY TEACHER ------------------
    @Override
    public List<tn.esprit.projet_pi.DTO.hadildto.FraudStudentDTO> getFraudulentAttemptsByTeacher(Long teacherId) {
        return examAttemptRepository.findByExam_Teacher_IdAndFraudFlagTrue(teacherId)
                .stream()
                .map(attempt -> {
                    return mapToFraudDTO(attempt);
                })
                .toList();
    }

    @Override
    public List<tn.esprit.projet_pi.DTO.hadildto.FraudStudentDTO> getFraudulentAttemptsByTeacherAndClass(Long teacherId, Long schoolClassId) {
        return examAttemptRepository.findByExam_Teacher_IdAndExam_SchoolClassIdAndFraudFlagTrue(teacherId, schoolClassId)
                .stream()
                .map(this::mapToFraudDTO)
                .toList();
    }

    @Override
    public List<ExamAttemptDTO> getTeacherPendingRetriesByClass(Long teacherId, Long schoolClassId) {
        return examAttemptRepository.findByExam_Teacher_IdAndExam_SchoolClassIdAndAttemptStatus(
                teacherId, schoolClassId, tn.esprit.projet_pi.Enums.hadilEnums.AttemptStatus.NEED_PROF_PERMISSION)
                .stream()
                .map(this::mapToDTO)
                .toList();
    }

    private tn.esprit.projet_pi.DTO.hadildto.FraudStudentDTO mapToFraudDTO(ExamAttempt attempt) {
        String className = "Unknown Class";
        if (attempt.getExam() != null && attempt.getExam().getSchoolClassId() != null) {
            className = schoolClassRepository.findById(attempt.getExam().getSchoolClassId())
                    .map(tn.esprit.projet_pi.Entities.mohamedEntity.SchoolClass::getName)
                    .orElse("Unknown Class");
        }

        return tn.esprit.projet_pi.DTO.hadildto.FraudStudentDTO.builder()
                .attemptId(attempt.getIdAttempt())
                .studentId(attempt.getStudent().getId())
                .studentFirstName(attempt.getStudent().getPrenom())
                .studentLastName(attempt.getStudent().getNom())
                .examId(attempt.getExam() != null ? attempt.getExam().getIdExam() : null)
                .examTitle(attempt.getExam() != null ? attempt.getExam().getTitle() : "Unknown")
                .classId(attempt.getExam() != null ? attempt.getExam().getSchoolClassId() : null)
                .className(className)
                .tabSwitches(attempt.getTabSwitchCount())
                .dateOfFraud(attempt.getEndTime())
                .build();
    }

    @Override
    public void deleteAttempt(Long idAttempt) {
        examAttemptRepository.deleteById(idAttempt);
    }

    @Override
    public ExamAttemptDTO reopenAttempt(Long attemptId, Long teacherId) {
        ExamAttempt attempt = examAttemptRepository.findById(attemptId)
                .orElseThrow(() -> new RuntimeException("Attempt not found"));
        
        // Reset to RETRY_APPROVED so the student can start again (via startAttempt logic)
        attempt.setAttemptStatus(AttemptStatus.RETRY_APPROVED);
        // Also clear fraud flags if any
        attempt.setFraudFlag(false);
        attempt.setTabSwitchCount(0);
        
        return mapToDTO(examAttemptRepository.save(attempt));
    }
}