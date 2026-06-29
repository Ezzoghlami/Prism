package tn.esprit.projet_pi.Repositories.mohamedRepository;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import tn.esprit.projet_pi.Entities.mohamedEntity.SchoolClass;

import java.util.List;

public interface SchoolClassRepository extends JpaRepository<SchoolClass, Long> {
    List<SchoolClass> findByDepartmentId(Long departmentId);
    List<SchoolClass> findByDepartmentEstablishmentIdAndLevelAndActiveTrue(Long establishmentId, String level);
    List<SchoolClass> findByDepartmentEstablishmentIdAndActiveTrue(Long establishmentId);

    // Toutes les classes d'un département donné
    // Utilisé pour récupérer les niveaux disponibles quand l'admin
    // choisit un département dans le form de ciblage
    List<SchoolClass> findByDepartment_Id(Long departmentId);

    // Niveaux distincts disponibles dans un département
    // C'est ce qui remplace le findDistinctLevelsByEstablishment sur User
    // Le niveau vient de SchoolClass, pas de User directement
    @Query("""
        SELECT DISTINCT sc.level FROM SchoolClass sc
        WHERE sc.department.id = :departmentId
        AND sc.active = true
        ORDER BY sc.level
    """)
    List<String> findDistinctLevelsByDepartment(
            @Param("departmentId") Long departmentId
    );
}