package tn.esprit.projet_pi.Repositories.StoreRepositories;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import tn.esprit.projet_pi.Entities.StoreEntities.StoreDailyVisitor;

import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

public interface StoreDailyVisitorRepository extends JpaRepository<StoreDailyVisitor, Long> {
    Optional<StoreDailyVisitor> findByUserIdAndVisitDate(Long userId, LocalDate visitDate);

    @Query("""
            select v.visitDate, count(distinct v.userId)
            from StoreDailyVisitor v
            where v.visitDate between :fromDate and :toDate
            group by v.visitDate
            """)
    List<Object[]> countDistinctVisitorsByDayBetween(
            @Param("fromDate") LocalDate fromDate,
            @Param("toDate") LocalDate toDate
    );
}
