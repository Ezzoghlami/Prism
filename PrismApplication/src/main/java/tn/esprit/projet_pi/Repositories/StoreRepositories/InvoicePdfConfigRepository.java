package tn.esprit.projet_pi.Repositories.StoreRepositories;

import org.springframework.data.jpa.repository.JpaRepository;
import tn.esprit.projet_pi.Entities.StoreEntities.InvoicePdfConfig;

public interface InvoicePdfConfigRepository extends JpaRepository<InvoicePdfConfig, Integer> {
}
