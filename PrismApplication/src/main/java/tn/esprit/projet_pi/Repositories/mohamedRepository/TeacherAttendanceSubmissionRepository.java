package tn.esprit.projet_pi.Repositories.mohamedRepository;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import tn.esprit.projet_pi.Entities.mohamedEntity.TeacherAttendanceSubmission;

import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

public interface TeacherAttendanceSubmissionRepository
        extends JpaRepository<TeacherAttendanceSubmission, Long> {

    /** Vérifie si l'enseignant a déjà soumis la présence pour ce slot et cette date */
    Optional<TeacherAttendanceSubmission> findByTeacherIdAndSlotIdAndSubmissionDate(
            Long teacherId, Long slotId, LocalDate date);

    /** Toutes les soumissions d'un enseignant pour une date */
    List<TeacherAttendanceSubmission> findByTeacherIdAndSubmissionDate(
            Long teacherId, LocalDate date);

    /** Toutes les soumissions d'une date (pour le dashboard admin) */
    List<TeacherAttendanceSubmission> findBySubmissionDate(LocalDate date);

    /** Soumissions entre deux dates (pour dashboard) */
    @Query("SELECT s FROM TeacherAttendanceSubmission s " +
           "WHERE s.submissionDate BETWEEN :from AND :to " +
           "ORDER BY s.submissionDate DESC, s.submittedAt DESC")
    List<TeacherAttendanceSubmission> findByDateRange(
            @Param("from") LocalDate from,
            @Param("to") LocalDate to);

    /** Vérifie si un enseignant a soumis aujourd'hui */
    boolean existsByTeacherIdAndSubmissionDate(Long teacherId, LocalDate date);
}
