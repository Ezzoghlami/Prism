package tn.esprit.projet_pi.Repositories.StoreRepositories;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import tn.esprit.projet_pi.Entities.StoreEntities.Commande;
import tn.esprit.projet_pi.Enums.StoreEnums.OrderStatus;
import tn.esprit.projet_pi.Enums.StoreEnums.PaymentMethod;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

public interface CommandeRepository extends JpaRepository<Commande, Integer> {
    List<Commande> findByUserIdOrderByCreatedAtDesc(Long userId);
    Optional<Commande> findByStripeSessionId(String stripeSessionId);
    long countByStatus(OrderStatus status);
    long countByCreatedAtBetween(LocalDateTime from, LocalDateTime to);
    long countByStatusAndCreatedAtBetween(OrderStatus status, LocalDateTime from, LocalDateTime to);
    List<Commande> findTop20ByOrderByCreatedAtDesc();
    List<Commande> findByCreatedAtBetween(LocalDateTime from, LocalDateTime to);

    @Query("""
            select c from Commande c
            where (:q is null or :q = '' or
                   str(c.id) like concat('%', :q, '%') or
                   lower(c.firstname) like lower(concat('%', :q, '%')) or
                   lower(c.lastname) like lower(concat('%', :q, '%')) or
                   lower(c.email) like lower(concat('%', :q, '%')) or
                   lower(c.tel) like lower(concat('%', :q, '%')))
              and (:orderStatus is null or c.status = :orderStatus)
              and (:paymentMethod is null or c.paymentMethod = :paymentMethod)
              and (:paymentStatus is null or (:paymentStatus = 'PAID' and c.status = :paidStatus) or (:paymentStatus = 'PENDING' and c.status <> :paidStatus))
              and (:fromDate is null or c.createdAt >= :fromDate)
              and (:toDate is null or c.createdAt <= :toDate)
              and (:minTotal is null or c.total >= :minTotal)
              and (:maxTotal is null or c.total <= :maxTotal)
            """)
    Page<Commande> searchAdminOrders(
            @Param("q") String q,
            @Param("orderStatus") OrderStatus orderStatus,
            @Param("paymentStatus") String paymentStatus,
            @Param("paidStatus") OrderStatus paidStatus,
            @Param("paymentMethod") PaymentMethod paymentMethod,
            @Param("fromDate") LocalDateTime fromDate,
            @Param("toDate") LocalDateTime toDate,
            @Param("minTotal") Float minTotal,
            @Param("maxTotal") Float maxTotal,
            Pageable pageable
    );

}
