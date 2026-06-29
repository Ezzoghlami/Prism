package tn.esprit.projet_pi.Repositories.mohamedRepository;

import org.springframework.data.jpa.repository.JpaRepository;
import tn.esprit.projet_pi.Entities.mohamedEntity.Timetable;
import tn.esprit.projet_pi.Enums.mohamedEnums.Semester;
import java.util.List;
import java.util.Optional;

public interface TimetableRepository extends JpaRepository<Timetable, Long> {
    List<Timetable> findBySchoolClassId(Long classId);
    Optional<Timetable> findBySchoolClassIdAndSemesterAndAcademicYear(Long classId, Semester semester, String academicYear);

}