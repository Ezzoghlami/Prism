package tn.esprit.projet_pi.Repositories.StoreRepositories;

import org.springframework.data.jpa.repository.JpaRepository;
import tn.esprit.projet_pi.Entities.StoreEntities.Categorie;

import java.util.Optional;

public interface CategorieRepository extends JpaRepository<Categorie, Integer> {
    boolean existsByNomIgnoreCase(String nom);

    Optional<Categorie> findFirstByNomIgnoreCase(String nom);
}
