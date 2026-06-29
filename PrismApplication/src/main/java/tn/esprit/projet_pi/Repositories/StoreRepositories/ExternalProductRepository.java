package tn.esprit.projet_pi.Repositories.StoreRepositories;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import tn.esprit.projet_pi.Entities.StoreEntities.ExternalProduct;
import tn.esprit.projet_pi.Enums.StoreEnums.ImportStatus;

import java.util.List;

public interface ExternalProductRepository extends JpaRepository<ExternalProduct, Integer> {
    List<ExternalProduct> findByStatusOrderByCreatedAtDesc(ImportStatus status);

    List<ExternalProduct> findByStatusOrderByAiScoreDescCreatedAtDesc(ImportStatus status);

    List<ExternalProduct> findAllByOrderByCreatedAtDesc();

    long countByStatus(ImportStatus status);

    long countByPublishedProductIdIsNotNull();

    @Query("select coalesce(avg(e.aiScore), 0) from ExternalProduct e")
    Double averageAiScore();

    @Query("select e.source, count(e) from ExternalProduct e group by e.source")
    List<Object[]> countBySource();

    @Query("""
            select e from ExternalProduct e
            where (:status is null or e.status = :status)
              and (:source is null or :source = '' or lower(e.source) like lower(concat('%', :source, '%')))
              and (:q is null or :q = '' or lower(e.externalName) like lower(concat('%', :q, '%'))
                  or lower(e.externalCategory) like lower(concat('%', :q, '%'))
                  or lower(e.reason) like lower(concat('%', :q, '%')))
              and (:minScore is null or coalesce(e.aiScore, 0) >= :minScore)
              and (:maxScore is null or coalesce(e.aiScore, 0) <= :maxScore)
            """)
    Page<ExternalProduct> search(
            @Param("status") ImportStatus status,
            @Param("source") String source,
            @Param("q") String q,
            @Param("minScore") Double minScore,
            @Param("maxScore") Double maxScore,
            Pageable pageable
    );

}
