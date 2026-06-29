package tn.esprit.projet_pi.Repositories.AdemRepositories;


import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;
import tn.esprit.projet_pi.Entities.AdemEntities.CandidatureStage;
import tn.esprit.projet_pi.Enums.AdemEnums.StatusS;


import java.util.List;
import java.util.Optional;

@Repository
public interface CandidatureStageRepository extends JpaRepository<CandidatureStage,Long> {

    @Query("SELECT DISTINCT c FROM CandidatureStage c JOIN FETCH c.stage s WHERE s.entreprise.idEntreprise = :idEntreprise")
    List<CandidatureStage> findAllByEntrepriseId(@Param("idEntreprise") Long idEntreprise);

    @Query("SELECT c FROM CandidatureStage c JOIN FETCH c.stage WHERE c.idCanS = :id")
    Optional<CandidatureStage> findByIdWithStage(@Param("id") Long id);

    @Query("SELECT c FROM CandidatureStage c WHERE c.etudiant.id = :etudiantId")
    List<CandidatureStage> findByEtudiantId(@Param("etudiantId") Long etudiantId);

    @Query("SELECT COUNT(c) FROM CandidatureStage c WHERE c.etudiant.id = :etudiantId AND YEAR(c.dateCanS) = :year AND MONTH(c.dateCanS) = :month")
    Long countByEtudiantAndYearAndMonth(@Param("etudiantId") Long etudiantId, @Param("year") int year, @Param("month") int month);

    @Query("SELECT COUNT(c) FROM CandidatureStage c WHERE c.etudiant.id = :etudiantId AND YEAR(c.dateCanS) = :year AND MONTH(c.dateCanS) = :month AND c.statusS = :status")
    Long countByEtudiantAndYearAndMonthAndStatus(@Param("etudiantId") Long etudiantId, @Param("year") int year, @Param("month") int month, @Param("status") StatusS status);

    @Query("SELECT COUNT(c) FROM CandidatureStage c WHERE c.stage.entreprise.idEntreprise = :idEntreprise AND YEAR(c.dateCanS) = :year AND MONTH(c.dateCanS) = :month AND DAY(c.dateCanS) = :day")
    Long countByEntrepriseIdAndDate(@Param("idEntreprise") Long idEntreprise, @Param("year") int year, @Param("month") int month, @Param("day") int day);

    @Query("SELECT COUNT(c) FROM CandidatureStage c WHERE c.stage.entreprise.idEntreprise = :idEntreprise AND c.statusS = :status")
    Long countByEntrepriseIdAndStatus(@Param("idEntreprise") Long idEntreprise, @Param("status") StatusS status);

    @Query("SELECT COUNT(c) FROM CandidatureStage c WHERE c.stage.entreprise.idEntreprise = :idEntreprise")
    Long countByEntrepriseId(@Param("idEntreprise") Long idEntreprise);

    @Query("SELECT COUNT(c) FROM CandidatureStage c WHERE c.stage.entreprise.idEntreprise = :idEntreprise AND YEAR(c.dateCanS) = :year AND MONTH(c.dateCanS) = :month")
    Long countByEntrepriseIdAndYearAndMonth(@Param("idEntreprise") Long idEntreprise, @Param("year") int year, @Param("month") int month);

    @Query("SELECT COUNT(c) FROM CandidatureStage c WHERE c.stage.entreprise.idEntreprise = :idEntreprise AND YEAR(c.dateCanS) = :year AND MONTH(c.dateCanS) = :month AND c.statusS = :status")
    Long countByEntrepriseIdAndYearAndMonthAndStatus(@Param("idEntreprise") Long idEntreprise, @Param("year") int year, @Param("month") int month, @Param("status") StatusS status);

    @Query("SELECT COUNT(c) FROM CandidatureStage c WHERE c.etudiant.id = :etudiantId AND YEAR(c.dateCanS) = :year AND FUNCTION('DAYOFWEEK', c.dateCanS) = :dayOfWeek")
    Long countByEtudiantAndYearAndDayOfWeek(@Param("etudiantId") Long etudiantId, @Param("year") int year, @Param("dayOfWeek") int dayOfWeek);
}
