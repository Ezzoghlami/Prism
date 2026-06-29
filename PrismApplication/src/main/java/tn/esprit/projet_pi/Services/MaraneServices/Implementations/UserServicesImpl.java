package tn.esprit.projet_pi.Services.MaraneServices.Implementations;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.Base64;
import java.io.IOException;
import java.io.ByteArrayOutputStream;
import java.io.InputStream;
import java.net.URL;
import java.net.URLConnection;

import jakarta.transaction.Transactional;
import lombok.RequiredArgsConstructor;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.security.core.userdetails.UsernameNotFoundException;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;
import tn.esprit.projet_pi.Entities.MaraneEntities.NotificationUtilisateur;
import tn.esprit.projet_pi.Entities.MaraneEntities.User;
import tn.esprit.projet_pi.Enums.MaraneEnums.Gender;
import tn.esprit.projet_pi.Enums.MaraneEnums.Role;
import tn.esprit.projet_pi.Enums.MaraneEnums.UserStatut;
import tn.esprit.projet_pi.Repositories.MaraneRepositories.NotificationUtilisateurRepository;
import tn.esprit.projet_pi.Repositories.MaraneRepositories.UserRepository;

import tn.esprit.projet_pi.Repositories.mohamedRepository.*;
import tn.esprit.projet_pi.Services.MaraneServices.Interfaces.IEmailService;
import tn.esprit.projet_pi.Services.MaraneServices.Interfaces.IUserServices;

import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.util.*;
import java.util.concurrent.ThreadLocalRandom;

@Service
@RequiredArgsConstructor
public class UserServicesImpl implements IUserServices {
    @Autowired
    private NotificationUtilisateurRepository notificationRepository;
    private static final Logger log = LoggerFactory.getLogger(UserServicesImpl.class);

    private final UserRepository userRepository;
    private final NotificationUtilisateurRepository notificationUtilisateurRepository;
    private final BCryptPasswordEncoder passwordEncoder;
    private final EstablishmentRepository establishmentRepository;
    private final DepartmentRepository departmentRepository;
    private final EstablishmentGradeRepository establishmentGradeRepository;
    private final IEmailService emailService;

    @Value("${app.upload.dir:uploads}")
    private String uploadDir;

    // ================= BASIC =================

    @Override
    public User saveRaw(User user) {
        return userRepository.save(user);
    }

    @Override
    public List<User> getAllUsers() {
        return userRepository.findAllByStatutNot(UserStatut.DELETED);
    }

    @Override
    public Optional<User> getUserById(Long id) {
        return userRepository.findById(id);
    }

    @Override
    @Transactional
    public void deleteUser(Long id) {
        User user = userRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("User not found"));

        // Soft delete: Change status to DELETED instead of removing from DB
        user.setStatut(UserStatut.DELETED);
        user.setDeletionDate(LocalDateTime.now());
        userRepository.save(user);
    }

    @Override
    public List<User> getUsersByStatut(UserStatut statut) {
        return userRepository.findByStatut(statut);
    }

    @Override
    public Optional<User> findByEmail(String email) {
        return userRepository.findByEmail(email);
    }

    // ================= CREATE =================

    @Override
    public User addUser(
            User user,
            Long establishmentId,
            Long departmentId,
            Long gradeId,
            MultipartFile photo,
            MultipartFile cv,
            MultipartFile diploma,
            String service,
            LocalDate datePrisePoste) {

        // ✅ instances, pas classes statiques
        log.info("[addUser] establishmentId={} departmentId={} gradeId={}", establishmentId, departmentId, gradeId);

        if (establishmentId != null)
            establishmentRepository.findById(establishmentId)
                    .ifPresent(user::setEstablishment);

        if (departmentId != null)
            departmentRepository.findById(departmentId)
                    .ifPresent(user::setDepartment);

        if (gradeId != null)
            establishmentGradeRepository.findById(gradeId)
                    .ifPresent(user::setGrade);

        log.info("[addUser] After lookup -> grade={} dept={}",
                user.getGrade() != null ? user.getGrade().getGradeOrder() : "NULL",
                user.getDepartment() != null ? user.getDepartment().getName() : "NULL");

        // 🔹 Auto-calcul du level
        computeAndSetLevel(user);

        if (user.getPassword() != null && !user.getPassword().isBlank())
            user.setPassword(passwordEncoder.encode(user.getPassword()));

        if (photo != null && !photo.isEmpty()) {
            try {
                String base64 = Base64.getEncoder().encodeToString(photo.getBytes());
                user.setPhoto("data:" + photo.getContentType() + ";base64," + base64);
            } catch (IOException e) {
                /* ignore */ }
        }

        if (cv != null && !cv.isEmpty()) {
            try {
                user.setCvPath(storeFile(cv, "cv"));
            } catch (IOException e) {
                /* ignore */ }
        }

        if (diploma != null && !diploma.isEmpty()) {
            try {
                user.setDiplomaPath(storeFile(diploma, "diplomas"));
            } catch (IOException e) {
                /* ignore */ }
        }
        if (user.getMatricule() == null || user.getMatricule().isBlank()) {
            user.setMatricule(generateMatricule(user.getRole(), user.getGenre()));
        }
        if (service != null && !service.isBlank())

            user.setService(service);

        if (datePrisePoste != null)

            user.setDatePrisePoste(datePrisePoste);

        return userRepository.save(user);
    }

    @Override
    public User uploadFiles(Long id, MultipartFile photo, MultipartFile cv, MultipartFile diploma) {
        return userRepository.findById(id).map(user -> {
            if (photo != null && !photo.isEmpty()) {
                try {
                    String base64 = Base64.getEncoder().encodeToString(photo.getBytes());
                    user.setPhoto("data:" + photo.getContentType() + ";base64," + base64);
                } catch (IOException e) {
                    throw new RuntimeException("File upload failed", e);
                }
            }
            if (cv != null && !cv.isEmpty()) {
                try {
                    user.setCvPath(storeFile(cv, "cv"));
                } catch (IOException e) {
                    /* ignore */ }
            }
            if (diploma != null && !diploma.isEmpty()) {
                try {
                    user.setDiplomaPath(storeFile(diploma, "diplomas"));
                } catch (IOException e) {
                    /* ignore */ }
            }
            return userRepository.save(user);
        }).orElseThrow(() -> new RuntimeException("User not found"));
    }

    @Override
    public User registerFromPublic(User user,
            MultipartFile photo,
            MultipartFile cv,
            MultipartFile diploma) throws IOException {

        if (userRepository.existsByEmail(user.getEmail()))
            throw new RuntimeException("Email déjà utilisé");

        if (user.getCin() != null && !user.getCin().isBlank() && userRepository.existsByCin(user.getCin()))
            throw new RuntimeException("CIN déjà utilisé");

        user.setStatut(UserStatut.PENDING);
        user.setPassword(passwordEncoder.encode(user.getPassword()));

        // Ensure level is computed if grade/dept IDs are present
        refreshUserEntities(user);
        computeAndSetLevel(user);

        switch (user.getRole()) {

            case ADMIN -> {
                // ADMIN n'a pas de fichiers obligatoires
                if (photo != null && !photo.isEmpty()) {
                    user.setPhoto(toDataUrl(photo));
                }
                user.setCvPath(null);
                user.setDiplomaPath(null);
            }

            case ETUDIANT -> {
                if (diploma == null || diploma.isEmpty())
                    throw new RuntimeException("Diplôme obligatoire");

                user.setDiplomaPath(storeFile(diploma, "diplomas"));
                user.setPhoto(photo != null ? toDataUrl(photo) : null);
            }

            case ENSEIGNANT -> {
                if (cv == null || cv.isEmpty())
                    throw new RuntimeException("CV obligatoire");

                user.setCvPath(storeFile(cv, "cv"));
                if (photo != null && !photo.isEmpty())
                    user.setPhoto(toDataUrl(photo));
            }

            default -> throw new RuntimeException("Role invalide");
        }

        // Matricule must only be assigned after admin approval.
        user.setMatricule(null);

        User saved = userRepository.save(user);
        notifyAdminsNewRegistration(saved);
        return saved;
    }

    @Override
    public List<User> getPendingByEstablishment(Long establishmentId) {
        return userRepository.findPendingByEstablishment("PENDING", establishmentId);
    }
    // ================= UPDATE =================

    @Override
    public User updateUser(Long id, User updated) {
        return userRepository.findById(id)
                .map(existing -> {

                    // ✅ Détecter si rôle ou genre change (affecte la matricule)
                    Role ancienRole = existing.getRole();
                    Gender ancienGenre = existing.getGenre();

                    // CIN uniqueness check
                    if (updated.getCin() != null && !updated.getCin().equals(existing.getCin())) {
                        if (userRepository.existsByCin(updated.getCin())) {
                            throw new RuntimeException("CIN déjà utilisé");
                        }
                    }

                    // Email uniqueness check
                    if (updated.getEmail() != null && !updated.getEmail().equals(existing.getEmail())) {
                        if (userRepository.existsByEmail(updated.getEmail())) {
                            throw new RuntimeException("Email déjà utilisé");
                        }
                    }

                    existing.setNom(updated.getNom());
                    existing.setPrenom(updated.getPrenom());
                    existing.setEmail(updated.getEmail());
                    existing.setCin(updated.getCin());
                    existing.setPhoneNumber(updated.getPhoneNumber());

                    // Genre
                    if (updated.getGenre() != null)
                        existing.setGenre(updated.getGenre());

                    // Champs optionnels
                    if (updated.getDateNaissance() != null)
                        existing.setDateNaissance(updated.getDateNaissance());
                    if (updated.getAddress() != null)
                        existing.setAddress(updated.getAddress());
                    if (updated.getStatut() != null)
                        existing.setStatut(updated.getStatut());
                    if (updated.getPassword() != null && !updated.getPassword().isBlank())
                        existing.setPassword(passwordEncoder.encode(updated.getPassword()));
                    if (updated.getPoste() != null)
                        existing.setPoste(updated.getPoste());
                    if (updated.getGradeEtablissement() != null)
                        existing.setGradeEtablissement(updated.getGradeEtablissement());
                    if (updated.getDiplome() != null)
                        existing.setDiplome(updated.getDiplome());
                    if (updated.getEstablishment() != null)
                        existing.setEstablishment(updated.getEstablishment());
                    if (updated.getDepartment() != null)
                        existing.setDepartment(updated.getDepartment());
                    if (updated.getGrade() != null)
                        existing.setGrade(updated.getGrade());

                    // Refresh entities to ensure we have names/orders for level calculation
                    refreshUserEntities(existing);
                    computeAndSetLevel(existing);

                    if (updated.getLevel() != null)
                        existing.setLevel(updated.getLevel());
                    if (updated.getClassId() != null)
                        existing.setClassId(updated.getClassId());
                    if (updated.getPhoto() != null)
                        existing.setPhoto(updated.getPhoto());
                    if (updated.getCvPath() != null)
                        existing.setCvPath(updated.getCvPath());
                    if (updated.getDiplomaPath() != null)
                        existing.setDiplomaPath(updated.getDiplomaPath());
                    if (updated.getProfileComplete() != null)
                        existing.setProfileComplete(updated.getProfileComplete());
                    if (updated.getService() != null)

                        existing.setService(updated.getService());

                    if (updated.getDatePrisePoste() != null)

                        existing.setDatePrisePoste(updated.getDatePrisePoste());

                    // ✅ Rôle + régénération matricule si rôle ou genre a changé
                    Role nouveauRole = updated.getRole() != null ? updated.getRole() : ancienRole;
                    Gender nouveauGenre = existing.getGenre(); // déjà mis à jour au-dessus

                    if (updated.getRole() != null) {
                        // Un ETUDIANT/ENSEIGNANT ne peut jamais devenir ADMIN via updateUser
                        boolean escaladeVersAdmin = updated.getRole() == Role.ADMIN
                                && existing.getRole() != Role.ADMIN;
                        if (escaladeVersAdmin) {
                            log.error(
                                    "[updateUser] CRITICAL: Unauthorized role escalation attempt for user {}: {} -> ADMIN",
                                    id, existing.getRole());
                            throw new RuntimeException("Changement de rôle vers ADMIN non autorisé");
                        }

                        if (existing.getRole() != updated.getRole()) {
                            log.info("[updateUser] Role change detected for user {}: {} -> {}", id, existing.getRole(),
                                    updated.getRole());
                        }
                        existing.setRole(updated.getRole());
                    }

                    boolean roleChange = (updated.getRole() != null && updated.getRole() != ancienRole);
                    boolean genreChange = (updated.getGenre() != null && updated.getGenre() != ancienGenre);

                    if (roleChange || genreChange) {
                        String nouvelleMatricule = generateMatricule(existing.getRole(), nouveauGenre);
                        log.info("[updateUser] Regenerating matricule for user {} due to change: {}", id,
                                nouvelleMatricule);
                        existing.setMatricule(nouvelleMatricule);
                    }

                    log.info("[updateUser] Saving user {} with role {}", id, existing.getRole());
                    return userRepository.save(existing);
                })
                .orElseThrow(() -> new RuntimeException("Utilisateur introuvable"));
    }

    @Override
    public User save(User user) {
        validateUserByRole(user);
        user.setPassword(passwordEncoder.encode(user.getPassword()));
        return userRepository.save(user);
    }

    // ================= APPROVE / REJECT =================

    @Override
    public User approveUser(Long id) {
        User u = userRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Utilisateur introuvable"));

        log.info("[approveUser] Processing approval for User ID: {}, Current Role: {}, Current Statut: {}",
                id, u.getRole(), u.getStatut());

        // PRESERVATION GUARD: Ensure role remains immutable during approval
        Role originalRole = u.getRole();

        u.setStatut(UserStatut.ACTIVE);

        if (u.getMatricule() == null || u.getMatricule().isBlank()) {
            u.setMatricule(generateMatricule(u.getRole(), u.getGenre()));
            log.info("[approveUser] Generated new matricule: {} for user {}", u.getMatricule(), id);
        }

        // Final verification before save
        if (u.getRole() != originalRole) {
            log.error("[approveUser] DETECTED ROLE CHANGE for user {}: {} -> {}. REVERTING.", id, originalRole,
                    u.getRole());
            u.setRole(originalRole);
        }

        User saved = userRepository.save(u);
        log.info("[approveUser] User {} successfully approved. Final Role: {}", id, saved.getRole());

        // Send HTML approval email
        try {
            emailService.sendHtmlEmail(
                    saved.getEmail(),
                    "✅ Your PRISM Account Has Been Approved!",
                    buildApprovalEmail(saved));
        } catch (Exception e) {
            log.error("[approveUser] Approval email failed for {}: {}", saved.getEmail(), e.getMessage());
        }

        return saved;
    }

    @Override
    public User rejectUser(Long id) {
        User u = userRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Utilisateur introuvable"));

        u.setStatut(UserStatut.BLOCKED);

        User saved = userRepository.save(u);

        // Send HTML rejection email
        try {
            emailService.sendHtmlEmail(
                    saved.getEmail(),
                    "Your PRISM Account Application Status",
                    buildRejectionEmail(saved));
        } catch (Exception e) {
            System.err.println("Rejection email failed for " + saved.getEmail() + ": " + e.getMessage());
        }

        return saved;
    }

    // ================= SECURITY =================

    @Override
    public boolean checkPassword(String rawPassword, String hashedPassword) {
        return passwordEncoder.matches(rawPassword, hashedPassword);
    }

    @Override
    public UserDetails loadUserByUsername(String email) throws UsernameNotFoundException {
        User user = userRepository.findByEmail(email)
                .orElseThrow(() -> new UsernameNotFoundException("Utilisateur introuvable"));
        return new org.springframework.security.core.userdetails.User(
                user.getEmail(),
                user.getPassword(),
                Collections.singletonList(
                        new SimpleGrantedAuthority("ROLE_" + user.getRole().name())));
    }

    // ================= OTP =================

    @Override
    public void saveOtp(Long id, String otp) {
        User user = userRepository.findById(id).orElseThrow();
        user.setOtpCode(otp);
        userRepository.save(user);
    }

    @Override
    public void resetPassword(Long id, String newPassword) {
        User user = userRepository.findById(id).orElseThrow();
        user.setPassword(passwordEncoder.encode(newPassword));
        user.setOtpCode(null);
        userRepository.save(user);
    }

    // ================= UTILS =================

    private void notifyAdminsNewRegistration(User newUser) {
        List<User> admins = userRepository.findByRole(Role.ADMIN);
        System.out.println("ADMINS TROUVÉS: " + admins.size());
        for (User admin : admins) {
            NotificationUtilisateur n = new NotificationUtilisateur();
            n.setUser(admin);
            n.setMessage("Nouvelle inscription : " + newUser.getEmail());
            notificationUtilisateurRepository.save(n);
            System.out.println("Notif créée pour admin: " + admin.getEmail());
        }
    }

    private String toDataUrl(MultipartFile file) throws IOException {
        return "data:" + file.getContentType() + ";base64," +
                Base64.getEncoder().encodeToString(file.getBytes());
    }

    private String storeFile(MultipartFile file, String folder) throws IOException {
        Path path = Paths.get(uploadDir + "/" + folder);
        Files.createDirectories(path);
        String filename = UUID.randomUUID() + "_" + file.getOriginalFilename();
        Path target = path.resolve(filename);
        Files.write(target, file.getBytes());
        return folder + "/" + filename;
    }

    private String generateMatricule(Role role, Gender genre) {
        String rolePart = switch (role) {
            case ETUDIANT -> "ET";
            case ENSEIGNANT -> "EN";
            case ADMIN -> "AD";
        };

        String genderPart = (genre == Gender.FEMALE) ? "F" : "M";

        String candidate;
        int attempts = 0;

        do {
            int n = (attempts > 50)
                    ? ThreadLocalRandom.current().nextInt(10000, 100000)
                    : ThreadLocalRandom.current().nextInt(1000, 10000);

            candidate = rolePart + genderPart + n;
            attempts++;

        } while (userRepository.existsByMatricule(candidate));

        return candidate;
    }

    private void validateUserByRole(User user) {
        switch (user.getRole()) {
            case ETUDIANT -> {
                if (user.getEstablishment() == null || user.getDepartment() == null)
                    throw new RuntimeException("Champs étudiant obligatoires");
            }
            case ENSEIGNANT -> {
                if (user.getCvPath() == null)
                    throw new RuntimeException("CV obligatoire");
            }
            case ADMIN -> {
                if (user.getPoste() == null)
                    throw new RuntimeException("Poste obligatoire");
            }
        }
    }

    @Override
    public List<User> getStudentsByEstablishment(Long establishmentId) {
        return userRepository.findByEstablishmentIdAndRole(establishmentId, Role.ETUDIANT);
    }

    @Override
    public List<User> getTeachersByEstablishment(Long establishmentId) {
        return userRepository.findTeachersByEstablishmentAndStatus(
                establishmentId,
                Role.ENSEIGNANT,
                UserStatut.ACTIVE
        );
    }

    // ================= MIGRATION : backfill level for existing users
    // =================

    @Override
    public int fixMissingLevels() {
        List<User> users = userRepository.findAll();
        int fixed = 0;
        for (User u : users) {
            if (u.getLevel() == null && u.getGrade() != null && u.getDepartment() != null) {
                String gradeNumber = String.valueOf(u.getGrade().getGradeOrder());
                String deptName = u.getDepartment().getName();
                u.setLevel(gradeNumber + " " + deptName);
                userRepository.save(u);
                fixed++;
            }
        }
        log.info("[fixMissingLevels] Fixed {} users", fixed);
        return fixed;
    }

    private String buildApprovalEmail(User user) {
        String firstName = user.getPrenom() != null ? user.getPrenom() : "";
        String lastName = user.getNom() != null ? user.getNom() : "";
        String matricule = user.getMatricule() != null ? user.getMatricule() : "N/A";
        String role = user.getRole() != null ? user.getRole().name() : "";

        return """
                <!DOCTYPE html>
                <html>
                <head>
                  <meta charset="UTF-8">
                  <style>
                    body { font-family: 'Segoe UI', Arial, sans-serif; background: #f8fafc; margin: 0; padding: 0; }
                    .wrapper { max-width: 600px; margin: 40px auto; background: #ffffff; border-radius: 16px; overflow: hidden; box-shadow: 0 4px 24px rgba(0,0,0,0.08); }
                    .header { background: linear-gradient(135deg, #4f46e5, #7c3aed); padding: 40px 32px; text-align: center; }
                    .header h1 { color: #ffffff; margin: 0; font-size: 26px; font-weight: 800; letter-spacing: -0.5px; }
                    .header p { color: rgba(255,255,255,0.8); margin: 8px 0 0; font-size: 14px; }
                    .badge { display: inline-block; background: rgba(255,255,255,0.2); color: white; border-radius: 20px; padding: 4px 14px; font-size: 12px; font-weight: 700; letter-spacing: 1px; text-transform: uppercase; margin-top: 12px; }
                    .body { padding: 40px 32px; }
                    .greeting { font-size: 20px; font-weight: 700; color: #0f172a; margin-bottom: 16px; }
                    .message { color: #475569; font-size: 15px; line-height: 1.7; margin-bottom: 28px; }
                    .info-card { background: #f1f5f9; border-radius: 12px; padding: 20px 24px; margin-bottom: 28px; border-left: 4px solid #4f46e5; }
                    .info-row { display: flex; justify-content: space-between; padding: 6px 0; font-size: 14px; }
                    .info-label { color: #64748b; font-weight: 600; }
                    .info-value { color: #0f172a; font-weight: 700; }
                    .btn { display: block; width: fit-content; margin: 0 auto 28px; background: linear-gradient(135deg, #4f46e5, #7c3aed); color: #ffffff; text-decoration: none; padding: 14px 36px; border-radius: 10px; font-weight: 700; font-size: 15px; text-align: center; }
                    .footer { background: #f8fafc; padding: 24px 32px; text-align: center; border-top: 1px solid #e2e8f0; }
                    .footer p { color: #94a3b8; font-size: 12px; margin: 4px 0; }
                    .logo { font-size: 18px; font-weight: 900; color: #4f46e5; letter-spacing: -1px; }
                  </style>
                </head>
                <body>
                  <div class="wrapper">
                    <!-- Header -->
                    <div class="header">
                      <div class="logo">PRISM</div>
                      <h1>🎉 Account Approved!</h1>
                      <p>Welcome to the next-generation learning platform</p>
                      <span class="badge">Account Active</span>
                    </div>

                    <!-- Body -->
                    <div class="body">
                      <div class="greeting">Hello, %s %s!</div>
                      <div class="message">
                        We are thrilled to let you know that your PRISM account has been reviewed and
                        <strong>approved by an administrator</strong>. You can now access the platform
                        and enjoy all features available for your role.
                      </div>

                      <!-- Account Info Card -->
                      <div class="info-card">
                        <div class="info-row">
                          <span class="info-label">📧 Email</span>
                          <span class="info-value">%s</span>
                        </div>
                        <div class="info-row">
                          <span class="info-label">🪪 Matricule</span>
                          <span class="info-value">%s</span>
                        </div>
                        <div class="info-row">
                          <span class="info-label">🎓 Role</span>
                          <span class="info-value">%s</span>
                        </div>
                      </div>

                      <!-- CTA Button -->
                      <a href="http://localhost:4200/login" class="btn">
                        🚀 Log In to PRISM
                      </a>

                      <div class="message" style="font-size: 13px; color: #94a3b8; text-align: center;">
                        If you did not create this account, please ignore this email or contact our support team.
                      </div>
                    </div>

                    <!-- Footer -->
                    <div class="footer">
                      <p class="logo">PRISM</p>
                      <p>© 2026 PRISM Platform. All rights reserved.</p>
                      <p>This is an automated message, please do not reply.</p>
                    </div>
                  </div>
                </body>
                </html>
                """
                .formatted(firstName, lastName, user.getEmail(), matricule, role);
    }

    private String buildRejectionEmail(User user) {
        String firstName = user.getPrenom() != null ? user.getPrenom() : "";
        String lastName = user.getNom() != null ? user.getNom() : "";

        return """
                <!DOCTYPE html>
                <html>
                <head>
                  <meta charset="UTF-8">
                  <style>
                    body { font-family: 'Segoe UI', Arial, sans-serif; background: #f8fafc; margin: 0; padding: 0; }
                    .wrapper { max-width: 600px; margin: 40px auto; background: #ffffff; border-radius: 16px; overflow: hidden; box-shadow: 0 4px 24px rgba(0,0,0,0.08); }
                    .header { background: linear-gradient(135deg, #dc2626, #9f1239); padding: 40px 32px; text-align: center; }
                    .header h1 { color: #ffffff; margin: 0; font-size: 24px; font-weight: 800; }
                    .header p { color: rgba(255,255,255,0.8); margin: 8px 0 0; font-size: 14px; }
                    .body { padding: 40px 32px; }
                    .greeting { font-size: 20px; font-weight: 700; color: #0f172a; margin-bottom: 16px; }
                    .message { color: #475569; font-size: 15px; line-height: 1.7; margin-bottom: 24px; }
                    .info-card { background: #fff1f2; border-radius: 12px; padding: 20px 24px; margin-bottom: 28px; border-left: 4px solid #dc2626; }
                    .footer { background: #f8fafc; padding: 24px 32px; text-align: center; border-top: 1px solid #e2e8f0; }
                    .footer p { color: #94a3b8; font-size: 12px; margin: 4px 0; }
                    .logo { font-size: 18px; font-weight: 900; color: #4f46e5; letter-spacing: -1px; }
                    .support-link { color: #4f46e5; font-weight: 700; text-decoration: none; }
                  </style>
                </head>
                <body>
                  <div class="wrapper">
                    <!-- Header -->
                    <div class="header">
                      <div class="logo" style="color:white;">PRISM</div>
                      <h1>Account Application Update</h1>
                      <p>An update regarding your registration request</p>
                    </div>

                    <!-- Body -->
                    <div class="body">
                      <div class="greeting">Hello, %s %s</div>
                      <div class="message">
                        Thank you for your interest in joining PRISM. After careful review,
                        we regret to inform you that your account application has
                        <strong>not been approved</strong> at this time.
                      </div>

                      <div class="info-card">
                        <p style="margin:0; color:#be123c; font-weight:600; font-size:14px;">
                          ℹ️ This decision may be due to incomplete information, missing documents,
                          or not meeting the current eligibility criteria.
                        </p>
                      </div>

                      <div class="message">
                        If you believe this decision was made in error or would like more information,
                        please don't hesitate to reach out to our support team at
                        <a href="mailto:support@prism.tn" class="support-link">support@prism.tn</a>.
                      </div>

                      <div class="message" style="font-size: 13px; color: #94a3b8;">
                        You are welcome to reapply after addressing any issues with your application.
                      </div>
                    </div>

                    <!-- Footer -->
                    <div class="footer">
                      <p class="logo">PRISM</p>
                      <p>© 2026 PRISM Platform. All rights reserved.</p>
                      <p>This is an automated message, please do not reply.</p>
                    </div>
                  </div>
                </body>
                </html>
                """
                .formatted(firstName, lastName);
    }

    @Override
    public User updateAndSaveOAuthUser(User user,
            MultipartFile photo,
            MultipartFile cv,
            MultipartFile diploma) throws IOException {

        // Check CIN uniqueness if provided
        if (user.getCin() != null && !user.getCin().isBlank()) {
            Optional<User> existingCin = userRepository.findByEmail(user.getEmail());
            // If the user already has this CIN, it's fine. If another user has it, it's NOT
            // fine.
            // But we already have the user object here. We need to check if ANY OTHER user
            // has this CIN.
            userRepository.findByEmail(user.getEmail()).ifPresent(u -> {
                // This is the current user.
            });

            // Simpler: findByCin and check if it's NOT this user
            userRepository.findByEmail(user.getEmail()).ifPresent(currentUser -> {
                // Check if CIN is changed and already exists
                // Actually, in OAuth registration, the user might not have a CIN yet.
            });

            // To be safe and simple:
            User cinUser = userRepository.findAll().stream()
                    .filter(u -> user.getCin().equals(u.getCin()) && !user.getEmail().equals(u.getEmail()))
                    .findFirst().orElse(null);

            if (cinUser != null) {
                throw new RuntimeException("CIN déjà utilisé");
            }
        }

        if (photo != null && !photo.isEmpty())
            user.setPhoto(toDataUrl(photo));
        else if (user.getPhoto() != null && user.getPhoto().startsWith("http")) {
            // Persist social avatars as data URLs to avoid external URL failures in UI tables.
            user.setPhoto(remoteImageUrlToDataUrl(user.getPhoto()));
        }

        if (user.getRole() != null) {
            switch (user.getRole()) {
                case ETUDIANT -> {
                    if (diploma != null && !diploma.isEmpty())
                        user.setDiplomaPath(storeFile(diploma, "diplomas"));
                }
                case ENSEIGNANT -> {
                    if (cv != null && !cv.isEmpty())
                        user.setCvPath(storeFile(cv, "cv"));
                }
                default -> {
                }
            }
        }

        if (user.getPassword() != null && !user.getPassword().isBlank()
                && !user.getPassword().startsWith("$2a$")) {
            user.setPassword(passwordEncoder.encode(user.getPassword()));
        }

        // Ensure level is set
        refreshUserEntities(user);
        computeAndSetLevel(user);

        user.setStatut(UserStatut.PENDING);
        // Matricule must only be assigned after admin approval.
        user.setMatricule(null);
        user.setProfileComplete(true);
        User saved = userRepository.save(user);
        notifyAdminsNewRegistration(saved);
        return saved;
    }

    private String remoteImageUrlToDataUrl(String imageUrl) {
        try {
            URL url = new URL(imageUrl);
            URLConnection connection = url.openConnection();
            connection.setConnectTimeout(5000);
            connection.setReadTimeout(5000);

            String contentType = connection.getContentType();
            if (contentType == null || !contentType.startsWith("image/")) {
                contentType = "image/jpeg";
            }

            try (InputStream in = connection.getInputStream();
                 ByteArrayOutputStream out = new ByteArrayOutputStream()) {
                byte[] buffer = new byte[4096];
                int read;
                while ((read = in.read(buffer)) != -1) {
                    out.write(buffer, 0, read);
                }
                String base64 = Base64.getEncoder().encodeToString(out.toByteArray());
                return "data:" + contentType + ";base64," + base64;
            }
        } catch (Exception e) {
            log.warn("[oauth-photo] Could not convert remote photo URL, keeping original: {}", e.getMessage());
            return imageUrl;
        }
    }

    // 🗑️ Trash Management Implementation

    @Override
    public User restoreUser(Long id) {
        User user = userRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("User not found"));

        // Restore to ACTIVE status
        user.setStatut(UserStatut.ACTIVE);
        user.setDeletionDate(null);
        return userRepository.save(user);
    }

    @Override
    @Transactional
    public void deletePermanently(Long id) {
        User user = userRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("User not found"));

        // Final cleanup
        notificationRepository.deleteByUserId(id);
        userRepository.delete(user);
    }

    @Override
    public List<User> getDeletedUsers() {
        return userRepository.findByStatut(UserStatut.DELETED);
    }

    @Override
    @Transactional
    public void emptyTrash() {
        List<User> deleted = userRepository.findByStatut(UserStatut.DELETED);
        for (User u : deleted) {
            notificationRepository.deleteByUserId(u.getId());
        }
        userRepository.deleteAll(deleted);
    }

    /**
     * Re-fetches Grade and Department from DB if they only have IDs.
     * This is necessary when receiving partial objects from JSON.
     */
    private void refreshUserEntities(User user) {
        if (user.getGrade() != null && (user.getGrade().getGradeOrder() == null)) {
            establishmentGradeRepository.findById(user.getGrade().getId())
                    .ifPresent(user::setGrade);
        }
        if (user.getDepartment() != null && (user.getDepartment().getName() == null)) {
            departmentRepository.findById(user.getDepartment().getId())
                    .ifPresent(user::setDepartment);
        }
    }

    /**
     * Computes level based on Grade and Department.
     * Logic: "GradeOrder DepartmentName" (e.g., "4 Arctic")
     */
    private void computeAndSetLevel(User user) {
        if (user.getGrade() != null && user.getDepartment() != null) {
            // Ensure entities are loaded
            Integer order = user.getGrade().getGradeOrder();
            String deptName = user.getDepartment().getName();

            if (order != null && deptName != null) {
                String computedLevel = order + " " + deptName;
                user.setLevel(computedLevel);
                log.info("[computeLevel] Level set to: {}", computedLevel);
            } else {
                log.warn("[computeLevel] Could not compute: order={} deptName={}", order, deptName);
            }
        }
    }
}