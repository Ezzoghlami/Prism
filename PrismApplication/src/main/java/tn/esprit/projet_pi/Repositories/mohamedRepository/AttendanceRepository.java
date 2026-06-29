package tn.esprit.projet_pi.Repositories.mohamedRepository;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import tn.esprit.projet_pi.Entities.mohamedEntity.Attendance;
import tn.esprit.projet_pi.Enums.mohamedEnums.AttendanceStatus;

import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

public interface AttendanceRepository extends JpaRepository<Attendance, Long> {

    /** Toutes les présences pour un slot donné */
    List<Attendance> findBySlot_Id(Long slotId);

    /** Présences d'un étudiant pour une date */
    List<Attendance> findByStudentIdAndAttendanceDate(Long studentId, LocalDate date);

    /** Présences d'une classe pour une date */
    List<Attendance> findByClassIdAndAttendanceDate(Long classId, LocalDate date);

    /** Présence spécifique : étudiant + slot + date */
    Optional<Attendance> findByStudentIdAndSlot_IdAndAttendanceDate(Long studentId, Long slotId, LocalDate date);

    /** Toutes les présences pour un slot et une date */
    List<Attendance> findBySlot_IdAndAttendanceDate(Long slotId, LocalDate date);

    /** Compte les absences d'un étudiant dans une période */
    @Query("SELECT COUNT(a) FROM Attendance a WHERE a.studentId = :studentId " +
           "AND a.status = :status AND a.attendanceDate BETWEEN :from AND :to")
    long countByStudentIdAndStatusAndDateBetween(
            @Param("studentId") Long studentId,
            @Param("status") AttendanceStatus status,
            @Param("from") LocalDate from,
            @Param("to") LocalDate to);

    /** Présences d'une classe pour un enseignant */
    List<Attendance> findByTeacherIdAndClassIdAndAttendanceDate(
            Long teacherId, Long classId, LocalDate date);

    @Query("SELECT DISTINCT a FROM Attendance a JOIN FETCH a.slot s JOIN FETCH s.teacher "
            + "JOIN FETCH s.timetable t JOIN FETCH t.schoolClass sc "
            + "WHERE s.id = :slotId AND a.attendanceDate = :date")
    List<Attendance> findDetailedBySlotAndDate(
            @Param("slotId") Long slotId, @Param("date") LocalDate date);

    @Query("SELECT DISTINCT a FROM Attendance a JOIN FETCH a.slot s JOIN FETCH s.teacher "
            + "JOIN FETCH s.timetable t JOIN FETCH t.schoolClass sc "
            + "WHERE a.classId = :classId AND a.attendanceDate = :date")
    List<Attendance> findDetailedByClassAndDate(
            @Param("classId") Long classId, @Param("date") LocalDate date);

    @Query("SELECT DISTINCT a FROM Attendance a JOIN FETCH a.slot s JOIN FETCH s.teacher "
            + "JOIN FETCH s.timetable t JOIN FETCH t.schoolClass sc "
            + "WHERE a.studentId = :studentId AND a.status = tn.esprit.projet_pi.Enums.mohamedEnums.AttendanceStatus.ABSENT "
            + "ORDER BY a.attendanceDate DESC, s.startTime DESC")
    List<Attendance> findStudentAbsencesDetailed(@Param("studentId") Long studentId);
}
