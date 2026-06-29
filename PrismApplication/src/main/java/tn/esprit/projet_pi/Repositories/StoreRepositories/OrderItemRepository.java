package tn.esprit.projet_pi.Repositories.StoreRepositories;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import tn.esprit.projet_pi.Entities.StoreEntities.OrderItem;
import java.util.List;

public interface OrderItemRepository extends JpaRepository<OrderItem, Integer> {
    List<OrderItem> findByCommandeId(Integer commandeId);

    @Query("""
            select oi
            from OrderItem oi
            join fetch oi.produit p
            join fetch p.categorie
            join fetch oi.commande c
            where c.user.id = :userId
            order by c.createdAt desc
            """)
    List<OrderItem> findByUserIdOrderByOrderCreatedAtDesc(@Param("userId") Long userId);

    @Query("""
            select oi.produit.id, coalesce(sum(oi.quantite), 0)
            from OrderItem oi
            group by oi.produit.id
            """)
    List<Object[]> sumQuantitiesByProductId();

    @Query("""
            select p.id, coalesce(sum(oi.quantite), 0), coalesce(sum(oi.quantite * oi.prix), 0)
            from OrderItem oi
            join oi.produit p
            join oi.commande c
            where p.seller.id = :sellerId
              and c.status = tn.esprit.projet_pi.Enums.StoreEnums.OrderStatus.PAID
            group by p.id
            """)
    List<Object[]> salesBySellerProduct(@Param("sellerId") Long sellerId);

    @Query("""
            select p.id, c.user.id, c.firstname, c.lastname, c.email, coalesce(sum(oi.quantite), 0), coalesce(sum(oi.quantite * oi.prix), 0)
            from OrderItem oi
            join oi.produit p
            join oi.commande c
            where p.seller.id = :sellerId
              and c.status = tn.esprit.projet_pi.Enums.StoreEnums.OrderStatus.PAID
            group by p.id, c.user.id, c.firstname, c.lastname, c.email
            """)
    List<Object[]> buyersBySellerProduct(@Param("sellerId") Long sellerId);

}
