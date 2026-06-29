package tn.esprit.projet_pi.Repositories.MaraneRepositories;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;
import tn.esprit.projet_pi.Entities.MaraneEntities.User;

import tn.esprit.projet_pi.Enums.MaraneEnums.Role;
import tn.esprit.projet_pi.Enums.MaraneEnums.UserStatut;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

@Repository
public interface UserRepository extends JpaRepository<User, Long> {
    Optional<User> findByEmail(String email);
    Optional<User> findFirstByEmailIgnoreCase(String email);
    boolean existsByEmail(String email);
    boolean existsByCin(String cin);
    boolean existsByMatricule(String matricule);
    List<User> findByStatut(UserStatut statut);
    List<User> findAllByStatutNot(UserStatut statut);
    List<User> findByRole(Role role);
    // Get ACTIVE teachers in an establishment (direct link or via department.establishment)
    @Query("""
        SELECT DISTINCT u FROM User u
        LEFT JOIN u.department d
        LEFT JOIN d.establishment de
        WHERE u.role = :role
        AND u.statut = :statut
        AND (
            (u.establishment IS NOT NULL AND u.establishment.id = :establishmentId)
            OR
            de.id = :establishmentId
        )
    """)
    List<User> findTeachersByEstablishmentAndStatus(
            @Param("establishmentId") Long establishmentId,
            @Param("role") Role role,
            @Param("statut") UserStatut statut
    );

    // Backward-compatible method used by other modules
    List<User> findByEstablishmentIdAndRole(Long establishmentId, Role role);
    @Query(value = "SELECT * FROM utilisateur u WHERE u.statut = :statut AND " +
            "(u.establishment_id = :estId OR " +
            "u.department_id IN (SELECT d.id FROM departments d WHERE d.establishment_id = :estId))",
            nativeQuery = true)
    List<User> findPendingByEstablishment(@Param("statut") String statut,
                                          @Param("estId") Long estId);
    List<User> findByStatutAndEstablishment_Id(UserStatut statut, Long establishmentId);
    // Get all students in an establishment
    List<User> findByEstablishmentIdAndRoleAndDepartmentId(
            Long establishmentId, Role role, Long departmentId);

    // Get students by establishment + grade + role
    List<User> findByEstablishmentIdAndRoleAndGradeId(
            Long establishmentId, Role role, Long gradeId);
    // Students in a specific class
    List<User> findByClassId(Long classId);

    // Unassigned students in an establishment (classId is null)
    List<User> findByEstablishmentIdAndRoleAndClassIdIsNull(
            Long establishmentId, Role role);

    // Unassigned students filtered by level
    List<User> findByEstablishmentIdAndRoleAndLevelAndClassIdIsNull(
            Long establishmentId, Role role, String level);

    long countByRoleAndDateCreationAfter(Role role, LocalDateTime fromDate);
    // ─────────────────────────────────────────────────────────────
    // ÉTUDIANTS — version mise à jour
    // Avant : comparaison sur String establishmentName + departmentName
    // Après : comparaison sur FK establishment.id + department.id
    // User.level reste un String — pas de changement sur ce filtre
    // ─────────────────────────────────────────────────────────────
    @Query("""
        SELECT u FROM User u
        WHERE u.establishment.id = :establishmentId
        AND u.department.id = :departmentId
        AND u.level IN :levels
    """)
    List<User> findStudentsByTarget(
            @Param("establishmentId") Long establishmentId,
            @Param("departmentId") Long departmentId,
            @Param("levels") List<String> levels
    );

    // ─────────────────────────────────────────────────────────────
    // PROFESSEURS — inchangé
    // Chemin : TeacherCourse → teacher (User)
    // Filtre par course.id et course.establishment.id
    // ─────────────────────────────────────────────────────────────
    @Query("""
        SELECT tc.teacher FROM TeacherCourse tc
        WHERE tc.course.id = :courseId
        AND tc.course.establishment.id = :establishmentId
    """)
    List<User> findTeachersByCourseAndEstablishment(
            @Param("courseId") Long courseId,
            @Param("establishmentId") Long establishmentId
    );

    // ─────────────────────────────────────────────────────────────
    // NIVEAUX DISTINCTS — inchangé
    // SchoolClass.level filtrés par département
    // (cette requête est sur SchoolClassRepository, pas ici)
    // ─────────────────────────────────────────────────────────────

}