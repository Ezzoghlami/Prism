package tn.esprit.projet_pi.Services.mohamedService;

import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import tn.esprit.projet_pi.Entities.mohamedEntity.Department;
import tn.esprit.projet_pi.Entities.mohamedEntity.Establishment;
import tn.esprit.projet_pi.Entities.mohamedEntity.EstablishmentGrade;
import tn.esprit.projet_pi.Repositories.mohamedRepository.DepartmentRepository;
import tn.esprit.projet_pi.Repositories.mohamedRepository.EstablishmentGradeRepository;
import tn.esprit.projet_pi.Repositories.mohamedRepository.EstablishmentRepository;

import java.util.Collections;
import java.util.List;

@Service
@RequiredArgsConstructor
public class GradeService {

    private final EstablishmentGradeRepository repo;
    private final EstablishmentRepository establishmentRepo;
    private final DepartmentRepository departmentRepo;

    public List<EstablishmentGrade> getByEstablishment(Long establishmentId) {
        return repo.findByEstablishmentIdOrderByGradeOrder(establishmentId);
    }

    /**
     * Retourne les grades associés à un département spécifique.
     * Utilisé pour filtrer le combobox grade après sélection du département.
     */
    public List<EstablishmentGrade> getByDepartment(Long departmentId) {
        return departmentRepo.findById(departmentId)
                .map(Department::getGrades)
                .orElse(Collections.emptyList());
    }

    @Transactional
    public List<EstablishmentGrade> saveGrades(
            Long establishmentId, List<EstablishmentGrade> grades) {

        Establishment est = establishmentRepo.findById(establishmentId)
                .orElseThrow(() -> new RuntimeException("Establishment not found"));

        repo.deleteByEstablishmentId(establishmentId);

        for (int i = 0; i < grades.size(); i++) {
            grades.get(i).setEstablishment(est);
            grades.get(i).setGradeOrder(i + 1);
        }
        return repo.saveAll(grades);
    }

    public void deleteGrade(Long gradeId) {
        repo.deleteById(gradeId);
    }
}