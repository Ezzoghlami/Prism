package tn.esprit.projet_pi.Services.MaraneServices.Interfaces;

import org.springframework.security.core.userdetails.UserDetailsService;
import org.springframework.web.multipart.MultipartFile;
import tn.esprit.projet_pi.Entities.MaraneEntities.User;
import tn.esprit.projet_pi.Enums.MaraneEnums.UserStatut;

import java.io.IOException;
import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

public interface IUserServices extends UserDetailsService {

    User saveRaw(User user);

    User addUser(User user, Long establishmentId, Long departmentId, Long gradeId,
            MultipartFile photo, MultipartFile cv, MultipartFile diploma, String service, LocalDate datePrisePoste);

    User uploadFiles(Long id, MultipartFile photo, MultipartFile cv, MultipartFile diploma);

    User registerFromPublic(User user,
            MultipartFile photo,
            MultipartFile cv,
            MultipartFile diploma) throws IOException;

    User approveUser(Long id);

    User rejectUser(Long id);

    List<User> getUsersByStatut(UserStatut statut);

    Optional<User> findByEmail(String email);

    boolean checkPassword(String rawPassword, String hashedPassword);

    List<User> getAllUsers();

    Optional<User> getUserById(Long id);

    void deleteUser(Long id);

    void saveOtp(Long id, String otp);

    void resetPassword(Long id, String newPassword);

    User updateUser(Long id, User updated);

    User save(User user);

    List<User> getStudentsByEstablishment(Long establishmentId);

    List<User> getTeachersByEstablishment(Long establishmentId);

    int fixMissingLevels();

    List<User> getPendingByEstablishment(Long establishmentId);

    User updateAndSaveOAuthUser(User user, MultipartFile photo,
            MultipartFile cv, MultipartFile diploma) throws IOException;

    // 🗑️ Trash Management
    User restoreUser(Long id);

    void deletePermanently(Long id);

    List<User> getDeletedUsers();

    void emptyTrash();
}