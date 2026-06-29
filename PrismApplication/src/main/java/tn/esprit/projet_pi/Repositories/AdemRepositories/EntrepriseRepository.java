package tn.esprit.projet_pi.Repositories.AdemRepositories;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;
import tn.esprit.projet_pi.Entities.AdemEntities.Entreprise;
import tn.esprit.projet_pi.Enums.MaraneEnums.UserStatut;
import java.util.List;

@Repository
public interface EntrepriseRepository extends JpaRepository<Entreprise,Long> {
    java.util.Optional<Entreprise> findByEmailE(String email);
    java.util.Optional<Entreprise> findByEmailEIgnoreCase(String email);
    boolean existsByEmailE(String emailE);
    List<Entreprise> findByStatut(UserStatut statut);
}