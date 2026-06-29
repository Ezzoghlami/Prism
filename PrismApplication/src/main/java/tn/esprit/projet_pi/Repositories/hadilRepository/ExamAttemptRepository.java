package tn.esprit.projet_pi.Repositories.hadilRepository;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;
import tn.esprit.projet_pi.Entities.hadilEntity.ExamAttempt;

import java.util.List;
import java.util.Optional;

@Repository
public interface ExamAttemptRepository extends JpaRepository<ExamAttempt, Long> {
    Optional<ExamAttempt> findByStudent_IdAndExam_IdExam(Long studentId, Long examId);
    List<ExamAttempt> findByStudent_Id(Long studentId);
    List<ExamAttempt> findByExam_Teacher_IdAndFraudFlagTrue(Long teacherId);
    List<ExamAttempt> findByExam_Teacher_IdAndExam_SchoolClassId(Long teacherId, Long schoolClassId);
    List<ExamAttempt> findByExam_Teacher_IdAndExam_SchoolClassIdAndFraudFlagTrue(Long teacherId, Long schoolClassId);
    List<ExamAttempt> findByExam_Teacher_IdAndExam_SchoolClassIdAndAttemptStatus(Long teacherId, Long schoolClassId, tn.esprit.projet_pi.Enums.hadilEnums.AttemptStatus status);
    List<ExamAttempt> findByExam_IdExam(Long examId);
}
