package tn.esprit.projet_pi.Repositories.StoreRepositories;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import tn.esprit.projet_pi.Entities.StoreEntities.ProductReview;

import java.util.List;
import java.util.Optional;

public interface ProductReviewRepository extends JpaRepository<ProductReview, Integer> {
    List<ProductReview> findByProduitIdOrderByUpdatedAtDesc(Integer produitId);

    Optional<ProductReview> findByProduitIdAndAuthorId(Integer produitId, Long authorId);

    @Query("select avg(r.rating) from ProductReview r where r.produit.id = :produitId")
    Double averageRatingByProductId(Integer produitId);

    long countByProduitId(Integer produitId);
}
