package tn.esprit.projet_pi.Repositories.mohamedRepository;

import org.springframework.data.jpa.repository.JpaRepository;
import tn.esprit.projet_pi.Entities.mohamedEntity.Department;

import java.util.List;

public interface DepartmentRepository extends JpaRepository<Department, Long> {
    List<Department> findByEstablishment_Id(Long establishmentId);
    List<Department> findByEstablishmentId(Long establishmentId);
    boolean existsByCodeAndEstablishmentId(String code, Long establishmentId);
}