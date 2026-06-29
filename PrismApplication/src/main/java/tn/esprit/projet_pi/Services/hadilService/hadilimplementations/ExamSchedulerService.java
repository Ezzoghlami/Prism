package tn.esprit.projet_pi.Services.hadilService.hadilimplementations;
import lombok.AllArgsConstructor;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;
import tn.esprit.projet_pi.Entities.hadilEntity.Exams;
import tn.esprit.projet_pi.Entities.MaraneEntities.User;
import tn.esprit.projet_pi.Enums.hadilEnums.ExamStatus;
import tn.esprit.projet_pi.Repositories.hadilRepository.ExamsRepository;
import tn.esprit.projet_pi.Repositories.MaraneRepositories.UserRepository;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.HashSet;
import java.util.List;
import java.util.Set;

/**
 * Scheduled service that checks for upcoming exams and notifies
 * the students linked to each exam's class.
 *
 * Improvements over v1:
 *  - Database query optimized (only fetches exams in the next 24h)
 *  - Duplicate notifications prevented via in-memory tracking
 *  - Proper SLF4J logging instead of System.out.println
 *  - Safe null handling on teacher, startedAt, schoolClassId
 */
@AllArgsConstructor
@Service
public class ExamSchedulerService {

    private static final Logger log = LoggerFactory.getLogger(ExamSchedulerService.class);
    private static final DateTimeFormatter FMT = DateTimeFormatter.ofPattern("dd/MM/yyyy HH:mm");

    private final ExamsRepository examsRepository;
    private final UserRepository userRepository;

    /**
     * Tracks which exams have already been notified at which urgency level.
     * Key format: "examId:URGENT" or "examId:REMINDER"
     * Prevents spamming the same notification every minute.
     */
    private static final Set<String> notifiedExams = new HashSet<>();

    // ═══════════════════════════════════════════════════════
    //  Scheduled method — runs every 60 seconds
    // ═══════════════════════════════════════════════════════

    @Scheduled(fixedRate = 60000)
    public void checkUpcomingExams() {
        LocalDateTime now = LocalDateTime.now();
        LocalDateTime in24Hours = now.plusHours(24);

        // Optimized: only fetch exams starting in the next 24h (not ALL exams)
        List<Exams> upcomingExams = examsRepository.findByStartedAtBetween(now, in24Hours);

        if (upcomingExams.isEmpty()) {
            log.debug("Aucun examen à venir dans les prochaines 24h.");
            return;
        }

        log.info("📋 {} examen(s) détecté(s) dans les 24 prochaines heures.", upcomingExams.size());

        for (Exams exam : upcomingExams) {
            processExamNotification(exam, now);
        }
    }

    /**
     * Periodically checks for exams that have reached their finishedAt deadline
     * and marks them as FINISHED.
     */
    @Scheduled(fixedRate = 60000)
    public void deleteExpiredExams() {
        LocalDateTime now = LocalDateTime.now();
        List<Exams> expiredExams = examsRepository.findByFinishedAtBefore(now);

        for (Exams exam : expiredExams) {
            if (exam.getStatus() != ExamStatus.FINISHED) {
                exam.setStatus(ExamStatus.FINISHED);
                examsRepository.save(exam);
                log.info("✅ Examen '{}' (ID={}) marqué FINISHED automatiquement car le délai est dépassé.",
                        exam.getTitle(), exam.getIdExam());
            }
        }
    }

    // ═══════════════════════════════════════════════════════
    //  Core notification logic
    // ═══════════════════════════════════════════════════════

    private void processExamNotification(Exams exam, LocalDateTime now) {
        // Safe null checks
        if (exam.getStartedAt() == null || exam.getSchoolClassId() == null) {
            log.warn("⚠ Examen ID={} ignoré (startedAt ou schoolClassId est null).", exam.getIdExam());
            return;
        }

        // Determine urgency
        LocalDateTime examStart = exam.getStartedAt();
        String urgencyLevel = examStart.isBefore(now.plusHours(1)) ? "URGENT" : "REMINDER";
        String notifKey = exam.getIdExam() + ":" + urgencyLevel;

        // Skip if already notified at this urgency level
        if (notifiedExams.contains(notifKey)) {
            return;
        }

        // Find students in the exam's class
        List<User> students = userRepository.findByClassId(exam.getSchoolClassId());
        if (students.isEmpty()) {
            log.debug("Aucun étudiant trouvé pour la classe ID={}.", exam.getSchoolClassId());
            return;
        }

        // Build and log the notification
        logExamNotification(exam, urgencyLevel, students);

        // Mark as notified to prevent duplicates
        notifiedExams.add(notifKey);
    }

    // ═══════════════════════════════════════════════════════
    //  Notification formatting
    // ═══════════════════════════════════════════════════════

    private void logExamNotification(Exams exam, String urgencyLevel, List<User> students) {
        String urgencyLabel = "URGENT".equals(urgencyLevel)
                ? "🔴 URGENT (moins d'1 heure)"
                : "🟡 RAPPEL (dans les prochaines 24h)";

        String teacherName = getTeacherName(exam);

        log.info("═══════════════════════════════════════════════════════");
        log.info("{} — Examen à venir !", urgencyLabel);
        log.info("  📝 Examen   : {}", exam.getTitle());
        log.info("  📅 Date     : {}", exam.getStartedAt().format(FMT));
        log.info("  ⏱  Durée    : {} min", exam.getDuration());
        log.info("  👨‍🏫 Prof     : {}", teacherName);
        log.info("  🎓 Étudiants notifiés ({}) :", students.size());

        for (User student : students) {
            log.info("     → {} {} ({})", student.getNom(), student.getPrenom(), student.getEmail());
        }

        log.info("═══════════════════════════════════════════════════════");
    }

    private String getTeacherName(Exams exam) {
        if (exam.getTeacher() == null) {
            return "Non assigné";
        }
        return exam.getTeacher().getNom() + " " + exam.getTeacher().getPrenom();
    }

    // ═══════════════════════════════════════════════════════
    //  Cleanup — remove expired keys to prevent memory leaks
    //  Runs every hour
    // ═══════════════════════════════════════════════════════

    @Scheduled(fixedRate = 3600000)
    public void cleanupExpiredNotifications() {
        if (notifiedExams.isEmpty()) return;

        LocalDateTime now = LocalDateTime.now();
        Set<String> toRemove = new HashSet<>();

        for (String key : notifiedExams) {
            Long examId = Long.parseLong(key.split(":")[0]);
            examsRepository.findById(examId).ifPresent(exam -> {
                if (exam.getStartedAt() != null && exam.getStartedAt().isBefore(now)) {
                    toRemove.add(key);
                }
            });
        }

        if (!toRemove.isEmpty()) {
            notifiedExams.removeAll(toRemove);
            log.info("🧹 Nettoyage : {} notification(s) expirée(s) supprimée(s).", toRemove.size());
        }
    }
}
