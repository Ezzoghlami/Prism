package tn.esprit.projet_pi.Repositories.AdemRepositories;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.repository.query.Param;
import org.springframework.data.jpa.repository.Query;
import org.springframework.stereotype.Repository;
import tn.esprit.projet_pi.Entities.AdemEntities.DemandeEncadrement;
import tn.esprit.projet_pi.Enums.AdemEnums.StatusS;


import java.util.List;
import java.util.Optional;

@Repository
public interface DemandeEncadrementRepository extends JpaRepository <DemandeEncadrement, Long> {
    List<DemandeEncadrement> findByProfId(Long profId);

    List<DemandeEncadrement> findByCandidatureStageIdCanSAndStatus(Long idCanS, StatusS status);

    List<DemandeEncadrement> findByCandidatureStageIdCanS(Long idCanS);

    Long countByProfId(Long profId);

    Long countByProfIdAndStatus(Long profId, StatusS status);

    @org.springframework.data.jpa.repository.Query("SELECT COUNT(d) FROM DemandeEncadrement d WHERE d.prof.id = :profId AND ((d.createdAt IS NULL AND :year = 2026) OR YEAR(d.createdAt) = :year)")
    Long countByProfIdAndYear(Long profId, int year);

    @org.springframework.data.jpa.repository.Query("SELECT COUNT(d) FROM DemandeEncadrement d WHERE d.prof.id = :profId AND ((d.createdAt IS NULL AND :year = 2026) OR YEAR(d.createdAt) = :year) AND d.status = :status")
    Long countByProfIdAndYearAndStatus(Long profId, int year, StatusS status);

    @org.springframework.data.jpa.repository.Query("SELECT COUNT(d) FROM DemandeEncadrement d WHERE d.prof.id = :profId AND ((d.createdAt IS NULL AND :year = 2026) OR YEAR(d.createdAt) = :year) AND (d.createdAt IS NULL OR MONTH(d.createdAt) = :month)")
    Long countByProfIdAndYearAndMonth(Long profId, int year, int month);

    @org.springframework.data.jpa.repository.Query("SELECT COUNT(d) FROM DemandeEncadrement d WHERE d.prof.id = :profId AND ((d.createdAt IS NULL AND :year = 2026) OR YEAR(d.createdAt) = :year) AND (d.createdAt IS NULL OR MONTH(d.createdAt) = :month) AND d.status = :status")
    Long countByProfIdAndYearAndMonthAndStatus(Long profId, int year, int month, StatusS status);

    @Query("SELECT d FROM DemandeEncadrement d LEFT JOIN FETCH d.etudiant WHERE d.idDemande = :id")
    Optional<DemandeEncadrement> findDetailById(Long id);

    @Modifying
    @Query("DELETE FROM DemandeEncadrement d WHERE d.candidatureStage.idCanS = :candidatureId AND d.idDemande <> :acceptedDemandeId")
    int deleteOtherDemandesForSameCandidature(@Param("candidatureId") Long candidatureId, @Param("acceptedDemandeId") Long acceptedDemandeId);
}
