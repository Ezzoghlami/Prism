package tn.esprit.projet_pi.Repositories.AdemRepositories;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;
import tn.esprit.projet_pi.Entities.AdemEntities.Stage;


import java.util.List;

@Repository
public interface StageRepository extends JpaRepository<Stage,Long> {
    List<Stage> findByEntrepriseIdEntreprise(Long idEntreprise);
}
