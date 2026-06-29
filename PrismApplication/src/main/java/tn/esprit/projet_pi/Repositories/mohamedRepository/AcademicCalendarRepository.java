package tn.esprit.projet_pi.Repositories.mohamedRepository;

import org.springframework.data.jpa.repository.JpaRepository;
import tn.esprit.projet_pi.Entities.mohamedEntity.AcademicCalendar;

import java.util.List;

public interface AcademicCalendarRepository
        extends JpaRepository<AcademicCalendar, Long> {

    List<AcademicCalendar> findByEstablishmentIdAndAcademicYear(
            Long establishmentId, String academicYear);

    List<AcademicCalendar> findByEstablishmentId(Long establishmentId);
}