package tn.esprit.projet_pi.Repositories.hadilRepository;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;
import tn.esprit.projet_pi.Entities.hadilEntity.Exams;

import java.time.LocalDateTime;
import java.util.List;

@Repository
public interface ExamsRepository extends JpaRepository<Exams, Long> {
    List<Exams> findBySchoolClassId(Long schoolClassId);
    List<Exams> findByTeacherId(Long teacherId);
    List<Exams> findByFinishedAtBefore(LocalDateTime date);
    List<Exams> findByStartedAtBetween(LocalDateTime start, LocalDateTime end);
    List<Exams> findByTeacherIdAndSchoolClassId(Long teacherId, Long schoolClassId);
}
