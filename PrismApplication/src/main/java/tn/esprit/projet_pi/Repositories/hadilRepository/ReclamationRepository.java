package tn.esprit.projet_pi.Repositories.hadilRepository;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;
import tn.esprit.projet_pi.Enums.hadilEnums.ReclamationStatus;
import tn.esprit.projet_pi.Entities.hadilEntity.Reclamation;
import java.util.List;
@Repository
public interface ReclamationRepository extends JpaRepository<Reclamation, Long> {
    List<Reclamation> findByStudentId(Long studentId);
    List<Reclamation> findByTeacherId(Long teacherId);
    List<Reclamation> findByGradeIdGrade(Long gradeId);
    List<Reclamation> findByTeacherIdAndReclamationStatusIn(Long teacherId, List<ReclamationStatus> statuses);
    List<Reclamation> findByStudentIdAndReclamationStatusIn(Long studentId, List<ReclamationStatus> statuses);
    List<Reclamation> findByTeacherIdAndGrade_Exam_SchoolClassId(Long teacherId, Long schoolClassId);
    List<Reclamation> findByTeacherIdAndGrade_Exam_SchoolClassIdAndReclamationStatusIn(Long teacherId, Long schoolClassId, List<ReclamationStatus> statuses);
}
