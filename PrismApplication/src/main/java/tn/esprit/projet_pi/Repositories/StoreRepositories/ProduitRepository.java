package tn.esprit.projet_pi.Repositories.StoreRepositories;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import tn.esprit.projet_pi.Entities.StoreEntities.Produit;

public interface ProduitRepository extends JpaRepository<Produit, Integer> {
    boolean existsByRef(String ref);
    boolean existsBySourceTypeAndSourceProposalId(String sourceType, Integer sourceProposalId);
    long countByStockBetween(int minInclusive, int maxInclusive);
    long countByStockLessThanEqual(int maxInclusive);
    long countByFeaturedTrue();
    java.util.List<Produit> findBySellerIdOrderByUpdatedAtDesc(Long sellerId);

    @Query(
            value = """
            select p from Produit p
            join p.categorie c
            where (:q is null or :q = '' or lower(p.libelle) like lower(concat('%', :q, '%'))
                or lower(p.ref) like lower(concat('%', :q, '%'))
                or lower(c.nom) like lower(concat('%', :q, '%')))
              and (:categorieId is null or p.categorie.id = :categorieId)
              and (:onlyActiveCategory is null or (:onlyActiveCategory = true and c.isActive = true) or (:onlyActiveCategory = false))
              and (:onlyAvailable is null or (:onlyAvailable = true and p.stock > 0) or (:onlyAvailable = false))
              and (:minPrice is null or p.prix >= :minPrice)
              and (:maxPrice is null or p.prix <= :maxPrice)
            """,
            countQuery = """
            select count(p) from Produit p
            join p.categorie c
            where (:q is null or :q = '' or lower(p.libelle) like lower(concat('%', :q, '%'))
                or lower(p.ref) like lower(concat('%', :q, '%'))
                or lower(c.nom) like lower(concat('%', :q, '%')))
              and (:categorieId is null or p.categorie.id = :categorieId)
              and (:onlyActiveCategory is null or (:onlyActiveCategory = true and c.isActive = true) or (:onlyActiveCategory = false))
              and (:onlyAvailable is null or (:onlyAvailable = true and p.stock > 0) or (:onlyAvailable = false))
              and (:minPrice is null or p.prix >= :minPrice)
              and (:maxPrice is null or p.prix <= :maxPrice)
            """
    )
    Page<Produit> search(
            @Param("q") String q,
            @Param("categorieId") Integer categorieId,
            @Param("onlyActiveCategory") Boolean onlyActiveCategory,
            @Param("onlyAvailable") Boolean onlyAvailable,
            @Param("minPrice") Double minPrice,
            @Param("maxPrice") Double maxPrice,
            Pageable pageable
    );
}
