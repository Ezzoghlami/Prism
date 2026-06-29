package tn.esprit.projet_pi.Repositories.StoreRepositories;

import org.springframework.data.jpa.repository.JpaRepository;
import tn.esprit.projet_pi.Entities.StoreEntities.Cart;
import tn.esprit.projet_pi.Enums.StoreEnums.CartStatus;

import java.util.Optional;

public interface CartRepository extends JpaRepository<Cart, Integer> {
    Optional<Cart> findByUserIdAndStatus(Long userId, CartStatus status);
    long countByStatus(CartStatus status);
}
