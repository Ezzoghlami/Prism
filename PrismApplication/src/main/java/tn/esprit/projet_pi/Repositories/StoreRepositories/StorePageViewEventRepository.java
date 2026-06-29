package tn.esprit.projet_pi.Repositories.StoreRepositories;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import tn.esprit.projet_pi.Entities.StoreEntities.StorePageViewEvent;

import java.time.LocalDateTime;
import java.util.List;

public interface StorePageViewEventRepository extends JpaRepository<StorePageViewEvent, Long> {
    long countByEventAtBetween(LocalDateTime from, LocalDateTime to);
    long countByProductIdIsNotNullAndEventAtBetween(LocalDateTime from, LocalDateTime to);

    @Query("""
            select count(distinct e.sessionId)
            from StorePageViewEvent e
            where e.eventAt between :from and :to
            """)
    long countDistinctSessionsBetween(@Param("from") LocalDateTime from, @Param("to") LocalDateTime to);

    List<StorePageViewEvent> findByEventAtBetweenOrderByEventAtAsc(LocalDateTime from, LocalDateTime to);

    @Query("""
            select e.productId, e.productName, count(e.id)
            from StorePageViewEvent e
            where e.productId is not null and e.eventAt between :from and :to
            group by e.productId, e.productName
            order by count(e.id) desc
            """)
    List<Object[]> findTopViewedProductsBetween(@Param("from") LocalDateTime from, @Param("to") LocalDateTime to);
}
