package tn.esprit.projet_pi.Repositories.mohamedRepository;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import tn.esprit.projet_pi.Entities.mohamedEntity.TimetableSlot;
import tn.esprit.projet_pi.Enums.mohamedEnums.DayOfWeek;
import tn.esprit.projet_pi.Entities.MaraneEntities.*;
import java.time.LocalDate;
import java.time.LocalTime;
import java.util.List;

public interface TimetableSlotRepository extends JpaRepository<TimetableSlot, Long> {
    List<TimetableSlot> findByTimetableId(Long timetableId);

    @Query("SELECT ts FROM TimetableSlot ts WHERE ts.teacher.id = :teacherId")
    List<TimetableSlot> findByTeacherId(@Param("teacherId") Long teacherId);

    @Query("SELECT CASE WHEN COUNT(ts) > 0 THEN true ELSE false END FROM TimetableSlot ts WHERE ts.room.id = :roomId AND ts.dayOfWeek = :day AND ts.startTime < :endTime AND ts.endTime > :startTime")
    boolean existsByRoomIdAndDayOfWeekAndStartTimeLessThanAndEndTimeGreaterThan(
            @Param("roomId") Long roomId, 
            @Param("day") DayOfWeek day, 
            @Param("endTime") LocalTime endTime, 
            @Param("startTime") LocalTime startTime);

    @Query("SELECT CASE WHEN COUNT(ts) > 0 THEN true ELSE false END FROM TimetableSlot ts WHERE ts.teacher.id = :teacherId AND ts.dayOfWeek = :day AND ts.startTime < :endTime AND ts.endTime > :startTime")
    boolean existsByTeacherIdAndDayOfWeekAndStartTimeLessThanAndEndTimeGreaterThan(
            @Param("teacherId") Long teacherId, 
            @Param("day") DayOfWeek day, 
            @Param("endTime") LocalTime endTime, 
            @Param("startTime") LocalTime startTime);

    @Query("SELECT COUNT(ts) FROM TimetableSlot ts WHERE ts.teacher.id = :teacherId AND ts.timetable.academicYear = :academicYear")
    long countByTeacherIdAndTimetableAcademicYear(@Param("teacherId") Long teacherId, 
                                                 @Param("academicYear") String academicYear);

    @Query("SELECT COUNT(ts) FROM TimetableSlot ts WHERE ts.teacher.id = :teacherId AND ts.slotDate >= :weekStart AND ts.slotDate <= :weekEnd")
    long countByTeacherIdAndWeek(@Param("teacherId") Long teacherId,
                                 @Param("weekStart") LocalDate weekStart,
                                 @Param("weekEnd") LocalDate weekEnd);

    @Query("SELECT COUNT(ts) FROM TimetableSlot ts WHERE ts.room.id = :roomId AND ts.slotDate >= :weekStart AND ts.slotDate <= :weekEnd AND ts.dayOfWeek = :dayOfWeek AND ts.startTime < :endTime AND ts.endTime > :startTime")
    long countRoomConflictsInWeek(@Param("roomId") Long roomId,
                                  @Param("weekStart") LocalDate weekStart,
                                  @Param("weekEnd") LocalDate weekEnd,
                                  @Param("dayOfWeek") DayOfWeek dayOfWeek,
                                  @Param("startTime") LocalTime startTime,
                                  @Param("endTime") LocalTime endTime);

    List<TimetableSlot> findBySlotDateBetweenAndTimetable_SchoolClass_Department_Establishment_Id(
            LocalDate start, LocalDate end, Long establishmentId);

    @Query("SELECT DISTINCT ts.teacher FROM TimetableSlot ts WHERE ts.timetable.schoolClass.id = :classId AND ts.teacher IS NOT NULL")
    List<tn.esprit.projet_pi.Entities.MaraneEntities.User> findDistinctTeachersByClassId(@Param("classId") Long classId);

    // Vérifier si une salle est occupée à une date et heure précise
    // Une salle est occupée si :
    //   slotDate = eventDate (même jour)
    //   ET l'heure de l'event tombe dans le créneau (startTime <= eventTime < endTime)
    @Query("""
        SELECT COUNT(ts) > 0 FROM TimetableSlot ts
        WHERE ts.room.id = :roomId
        AND ts.slotDate = :slotDate
        AND ts.startTime <= :eventTime
        AND ts.endTime > :eventTime
    """)
    boolean isRoomOccupiedAt(
            @Param("roomId") Long roomId,
            @Param("slotDate") LocalDate slotDate,
            @Param("eventTime") LocalTime eventTime
    );

    // Trouver le prochain créneau libre d'une salle après une heure donnée
    // Utilisé pour suggérer une heure alternative si la salle est occupée
    @Query("""
        SELECT ts FROM TimetableSlot ts
        WHERE ts.room.id = :roomId
        AND ts.slotDate = :slotDate
        AND ts.endTime > :eventTime
        ORDER BY ts.endTime ASC
    """)
    List<TimetableSlot> findNextSlotsAfter(
            @Param("roomId") Long roomId,
            @Param("slotDate") LocalDate slotDate,
            @Param("eventTime") LocalTime eventTime
    );
}
