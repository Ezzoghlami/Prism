package tn.esprit.projet_pi.Repositories.mohamedRepository;

import org.springframework.data.jpa.repository.JpaRepository;
import tn.esprit.projet_pi.Entities.mohamedEntity.MockStudent;

import java.util.List;
import java.util.Optional;

public interface MockStudentRepository
        extends JpaRepository<MockStudent, Long> {

    List<MockStudent> findByEstablishmentId(Long establishmentId);

    List<MockStudent> findByEstablishmentIdAndGradeIdAndDepartmentId(
            Long establishmentId, Long gradeId, Long departmentId);

    List<MockStudent> findByClassId(Long classId);

    Optional<MockStudent> findByEmail(String email);

    long countByClassId(Long classId);
    List<MockStudent> findByEstablishmentIdAndGradeIdAndClassIdIsNull(
            Long establishmentId, Long gradeId);

    List<MockStudent> findByEstablishmentIdAndLevelAndClassIdIsNull(
            Long establishmentId, String level);
}
