package tn.esprit.projet_pi.Services.mohamedService;

import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import tn.esprit.projet_pi.Entities.mohamedEntity.Department;
import tn.esprit.projet_pi.Entities.mohamedEntity.Establishment;
import tn.esprit.projet_pi.Entities.mohamedEntity.EstablishmentGrade;
import tn.esprit.projet_pi.Repositories.mohamedRepository.DepartmentRepository;
import tn.esprit.projet_pi.Repositories.mohamedRepository.EstablishmentGradeRepository;
import tn.esprit.projet_pi.Repositories.mohamedRepository.EstablishmentRepository;

import java.util.ArrayList;
import java.util.List;

@Service
@RequiredArgsConstructor
public class DepartmentService {

    private final DepartmentRepository repo;
    private final EstablishmentRepository establishmentRepo;
    private final EstablishmentGradeRepository gradeRepo;

    public List<Department> getByEstablishment(Long establishmentId) {
        return repo.findByEstablishmentId(establishmentId);
    }

    /**
     * Crée un département avec les grades spécifiés par leurs IDs.
     * @param establishmentId  identifiant de l'établissement
     * @param d                données du département (name, code, description...)
     * @param gradeIds         liste des IDs de grades à associer (peut être null ou vide)
     */
    public Department create(Long establishmentId, Department d, List<Long> gradeIds) {
        if (repo.existsByCodeAndEstablishmentId(d.getCode(), establishmentId))
            throw new RuntimeException("Code already exists in this establishment: " + d.getCode());

        Establishment est = establishmentRepo.findById(establishmentId)
                .orElseThrow(() -> new RuntimeException("Establishment not found"));
        d.setEstablishment(est);

        // Associer les grades
        if (gradeIds != null && !gradeIds.isEmpty()) {
            List<EstablishmentGrade> grades = gradeRepo.findAllById(gradeIds);
            d.setGrades(grades);
        } else {
            d.setGrades(new ArrayList<>());
        }

        return repo.save(d);
    }

    /**
     * Met à jour un département, y compris ses grades associés.
     */
    public Department update(Long id, Department updated, List<Long> gradeIds) {
        Department existing = repo.findById(id)
                .orElseThrow(() -> new RuntimeException("Department not found: " + id));
        existing.setName(updated.getName());
        existing.setCode(updated.getCode());
        existing.setDescription(updated.getDescription());
        existing.setHeadUserId(updated.getHeadUserId());

        // Mise à jour des grades si fournis
        if (gradeIds != null) {
            List<EstablishmentGrade> grades = gradeRepo.findAllById(gradeIds);
            existing.setGrades(grades);
        }

        return repo.save(existing);
    }

    public void delete(Long id) {
        repo.deleteById(id);
    }
}