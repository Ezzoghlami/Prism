package tn.esprit.projet_pi.Repositories.LearningRepositories;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import tn.esprit.projet_pi.Entities.Learning.ContentNode;
import tn.esprit.projet_pi.Entities.Learning.NodeType;

import java.util.List;

public interface ContentNodeRepository extends JpaRepository<ContentNode, Long> {

    List<ContentNode> findByCourseModelId(Long courseModelId);

    List<ContentNode> findByParentId(Long parentId);

    List<ContentNode> findByParentIsNullAndCourseModelId(Long courseModelId);

    List<ContentNode> findByNodeType(NodeType nodeType);

    @Query("SELECT cn FROM ContentNode cn WHERE cn.courseModel.id = :courseModelId AND cn.parent IS NULL")
    List<ContentNode> findRootNodesByCourseModelId(@Param("courseModelId") Long courseModelId);

    @Query("SELECT cn FROM ContentNode cn WHERE LOWER(cn.title) LIKE LOWER(CONCAT('%', :keyword, '%'))")
    List<ContentNode> searchByTitle(@Param("keyword") String keyword);

    void deleteByCourseModelId(Long courseModelId);

    @Modifying
    @Query("DELETE FROM ContentNode cn WHERE cn.id = :id")
    void deleteByIdWithoutLoading(@Param("id") Long id);
}
