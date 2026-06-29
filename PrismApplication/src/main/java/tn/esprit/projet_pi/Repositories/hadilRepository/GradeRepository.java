package tn.esprit.projet_pi.Repositories.hadilRepository;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;
import tn.esprit.projet_pi.Entities.hadilEntity.Grade;
import java.util.List;

@Repository
public interface GradeRepository extends JpaRepository<Grade, Long> {
    List<Grade> findByStudentId(Long studentId);
    List<Grade> findByExamIdExam(Long examId);
    List<Grade> findByExamIdExamAndStudentId(Long examId, Long studentId);
    List<Grade> findByTeacherIdAndExam_SchoolClassId(Long teacherId, Long schoolClassId);
    List<Grade> findByTeacherIdAndExam_SchoolClassIdAndExam_CourseId(Long teacherId, Long schoolClassId, Long courseId);
    List<Grade> findByStudentIdAndExam_CourseId(Long studentId, Long courseId);
}
