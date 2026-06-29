package tn.esprit.projet_pi.Controllers.MaraneControllers;

import tn.esprit.projet_pi.DTO.MaraneDto.EntrepriseRegisterDTO;
import tn.esprit.projet_pi.Entities.AdemEntities.Entreprise;
import tn.esprit.projet_pi.Repositories.AdemRepositories.EntrepriseRepository;
import org.springframework.security.crypto.password.PasswordEncoder;
import java.nio.file.Files;
import java.nio.file.Paths;
import com.fasterxml.jackson.databind.ObjectMapper;
import jakarta.servlet.http.HttpServletRequest;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;
import tn.esprit.projet_pi.Config.MaraneConfig.JWTUtils;
import tn.esprit.projet_pi.DTO.MaraneDto.RegisterDTO;
import tn.esprit.projet_pi.Entities.MaraneEntities.User;
import tn.esprit.projet_pi.Entities.mohamedEntity.Department;
import tn.esprit.projet_pi.Entities.mohamedEntity.Establishment;
import tn.esprit.projet_pi.Entities.mohamedEntity.EstablishmentGrade;
import tn.esprit.projet_pi.Enums.MaraneEnums.Gender;
import tn.esprit.projet_pi.Enums.MaraneEnums.Role;
import tn.esprit.projet_pi.Enums.MaraneEnums.UserStatut;
import tn.esprit.projet_pi.Repositories.mohamedRepository.DepartmentRepository;
import tn.esprit.projet_pi.Repositories.mohamedRepository.EstablishmentGradeRepository;
import tn.esprit.projet_pi.Repositories.mohamedRepository.EstablishmentRepository;
import tn.esprit.projet_pi.Services.MaraneServices.Interfaces.IEmailService;
import tn.esprit.projet_pi.Services.MaraneServices.Interfaces.IUserServices;
import tn.esprit.projet_pi.Services.MaraneServices.Interfaces.ILoginAttemptService;

import java.time.LocalDate;
import java.util.Map;
import java.util.Optional;

@RestController
@RequestMapping("/api/auth")

public class AuthController {

    private final IUserServices userService;
    private final JWTUtils jwtUtils;
    private final IEmailService emailService;
    private final ObjectMapper objectMapper;
    private final ILoginAttemptService loginAttemptService;
    private final EstablishmentRepository establishmentRepository;
    private final DepartmentRepository departmentRepository;
    private final EstablishmentGradeRepository gradeRepository;
    private final EntrepriseRepository entrepriseRepository;
    private final PasswordEncoder passwordEncoder;

    public AuthController(IUserServices userService, JWTUtils jwtUtils,
            IEmailService emailService, ObjectMapper objectMapper,
            ILoginAttemptService loginAttemptService, EstablishmentRepository establishmentRepository,
            DepartmentRepository departmentRepository,
            EstablishmentGradeRepository gradeRepository, EntrepriseRepository entrepriseRepository, // ← ajoute
            PasswordEncoder passwordEncoder) {
        this.userService = userService;
        this.jwtUtils = jwtUtils;
        this.emailService = emailService;
        this.objectMapper = objectMapper;
        this.loginAttemptService = loginAttemptService;
        this.establishmentRepository = establishmentRepository;
        this.departmentRepository = departmentRepository;
        this.gradeRepository = gradeRepository;
        this.entrepriseRepository = entrepriseRepository;
        this.passwordEncoder = passwordEncoder;
    }

    @PostMapping(value = "/register", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public ResponseEntity<?> register(
            @RequestPart("user") String userJson,
            @RequestPart(value = "photo", required = false) MultipartFile photo,
            @RequestPart(value = "cv", required = false) MultipartFile cv,
            @RequestPart(value = "diploma", required = false) MultipartFile diploma) {
        try {
            objectMapper.findAndRegisterModules();

            System.out.println("========== REGISTER START ==========");

            System.out.println("RAW USER JSON = " + userJson);

            RegisterDTO dto = objectMapper.readValue(userJson, RegisterDTO.class);

            System.out.println("DTO PARSED OK");

            if (dto == null) {
                System.out.println("DTO IS NULL");
                return ResponseEntity.badRequest()
                        .body(Map.of("error", "DTO null"));
            }

            System.out.println("DTO DATA:");
            System.out.println("prenom = " + dto.prenom);
            System.out.println("nom = " + dto.nom);
            System.out.println("email = " + dto.email);
            System.out.println("cin = " + dto.cin);
            System.out.println("role = " + dto.role);
            System.out.println("genre = " + dto.genre);
            System.out.println("phoneNumber = " + dto.phoneNumber);
            System.out.println("address = " + dto.address);
            System.out.println("dateNaissance = " + dto.dateNaissance);

            User user = new User();

            System.out.println("CREATING USER ENTITY");

            user.setPrenom(dto.prenom);
            user.setNom(dto.nom);
            user.setEmail(dto.email);
            user.setCin(dto.cin);
            user.setPassword(dto.password);

            System.out.println("SETTING ENUMS");

            user.setRole(Role.valueOf(dto.role.toUpperCase()));
            user.setGenre(Gender.valueOf(dto.genre.toUpperCase()));
            user.setStatut(UserStatut.PENDING);

            user.setPhoneNumber(dto.phoneNumber);
            user.setAddress(dto.address);

            System.out.println("SETTING DATE");

            if (dto.dateNaissance != null && !dto.dateNaissance.isBlank()) {
                System.out.println("date raw = " + dto.dateNaissance);
                user.setDateNaissance(LocalDate.parse(dto.dateNaissance));
            }
            System.out.println("DTO establishmentId = " + dto.establishmentId);
            System.out.println("DTO departmentId = " + dto.departmentId);
            System.out.println("DTO gradeId = " + dto.gradeId);

            if (dto.establishmentId != null) {
                establishmentRepository.findById(dto.establishmentId)
                        .ifPresent(user::setEstablishment);
            }

            if (dto.departmentId != null) {
                departmentRepository.findById(dto.departmentId)
                        .ifPresent(user::setDepartment);
            }

            if (dto.gradeId != null) {
                gradeRepository.findById(dto.gradeId)
                        .ifPresent(user::setGrade);
            }

            System.out.println("CALLING SERVICE");
            user.setSelfRegistered(true);

            User saved = userService.updateAndSaveOAuthUser(user, photo, cv, diploma);

            String fullToken = jwtUtils.generateToken(saved);

            return ResponseEntity.ok(Map.of(
                    "message", "Profil complété avec succès",
                    "email", saved.getEmail(),
                    "token", fullToken));

        } catch (Exception e) {
            System.out.println("========== ERROR IN REGISTER ==========");
            e.printStackTrace();

            return ResponseEntity.status(500)
                    .body(Map.of(
                            "error", e.getClass().getSimpleName(),
                            "message", e.getMessage() != null ? e.getMessage() : "Unknown error (null message)"));
        } finally {
            System.out.println("========== REGISTER END ==========");
        }
    }

    @PostMapping(value = "/register-entreprise", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public ResponseEntity<?> registerEntreprise(
            @RequestPart("entreprise") String entrepriseJson,
            @RequestPart(value = "logo", required = false) MultipartFile logo,
            @RequestPart("legalDoc") MultipartFile legalDoc) {
        try {
            objectMapper.findAndRegisterModules();

            System.out.println("========== REGISTER ENTREPRISE START ==========");
            System.out.println("RAW JSON = " + entrepriseJson);

            EntrepriseRegisterDTO dto = objectMapper.readValue(entrepriseJson, EntrepriseRegisterDTO.class);

            System.out.println("nomE       = " + dto.nomE);
            System.out.println("emailE     = " + dto.emailE);
            System.out.println("telephoneE = " + dto.telephoneE);
            System.out.println("secteur    = " + dto.secteurActiviteE);

            if (entrepriseRepository.existsByEmailE(dto.emailE)) {
                return ResponseEntity.badRequest()
                        .body(Map.of("message", "email already registered"));
            }

            Entreprise entreprise = new Entreprise();
            entreprise.setNomE(dto.nomE);
            entreprise.setAdresseE(dto.adresseE);
            entreprise.setEmailE(dto.emailE);
            entreprise.setTelephoneE(dto.telephoneE);
            entreprise.setSecteurActiviteE(dto.secteurActiviteE);
            entreprise.setDescriptionE(dto.descriptionE);
            entreprise.setMdp(passwordEncoder.encode(dto.mdp));
            entreprise.setStatut(UserStatut.PENDING);

            // Logo (optionnel)
            if (logo != null && !logo.isEmpty()) {
                String logoDir = "uploads/logos/";
                Files.createDirectories(Paths.get(logoDir));
                String logoName = System.currentTimeMillis() + "_" + logo.getOriginalFilename();
                Files.write(Paths.get(logoDir + logoName), logo.getBytes());
                entreprise.setLogoPath("http://localhost:8081/uploads/logos/" + logoName);
            }

            // Document légal (obligatoire)
            if (legalDoc != null && !legalDoc.isEmpty()) {
                String legalDir = "uploads/legal-docs/";
                Files.createDirectories(Paths.get(legalDir));
                String legalName = System.currentTimeMillis() + "_" + legalDoc.getOriginalFilename();
                Files.write(Paths.get(legalDir + legalName), legalDoc.getBytes());
                entreprise.setLegalDocPath("http://localhost:8081/uploads/legal-docs/" + legalName);
            }

            entrepriseRepository.save(entreprise);

            System.out.println("✅ Entreprise saved: " + entreprise.getEmailE());

            return ResponseEntity.ok(Map.of(
                    "message", "Registration submitted, pending admin approval"));

        } catch (Exception e) {
            System.out.println("========== ERROR REGISTER ENTREPRISE ==========");
            e.printStackTrace();
            return ResponseEntity.status(500).body(Map.of(
                    "error", e.getClass().getSimpleName(),
                    "message", e.getMessage() != null ? e.getMessage() : "Unknown error"));
        } finally {
            System.out.println("========== REGISTER ENTREPRISE END ==========");
        }
    }

    @PostMapping("/login")
    public ResponseEntity<?> login(@RequestBody User request, HttpServletRequest httpRequest) {

        try {
            String ip = getClientIp(httpRequest);
            String userAgent = httpRequest.getHeader("User-Agent");
            String email = request.getEmail();

            // ================= VALIDATION EMAIL =================
            if (email == null || email.isBlank()) {
                return ResponseEntity.badRequest()
                        .body(Map.of("error", "Email is required"));
            }

            // ================= ANTI BRUTE FORCE =================
            if (loginAttemptService.isBlocked(email, ip)) {

                long secondsLeft = loginAttemptService.getLockTimeRemaining(email);
                long minutesLeft = (secondsLeft / 60) + 1;

                return ResponseEntity.status(429)
                        .body(Map.of(
                                "error", "Too many failed attempts. Try again later.",
                                "retryAfterSeconds", secondsLeft,
                                "blocked", true
                        ));
            }

            // ================= FIND USER =================
            Optional<User> found = userService.findByEmail(email);

            if (found.isEmpty()) {
                loginAttemptService.registerFailedAttempt(email, ip, userAgent, "User not found");

                return ResponseEntity.status(401)
                        .body(Map.of("error", "Invalid credentials"));
            }

            User u = found.get();

            // ================= PROVIDER CHECK =================
            if (u.getProvider() != null && !u.getProvider().isBlank()) {
                return ResponseEntity.status(400)
                        .body(Map.of("error", "Please login with Google/GitHub"));
            }

            // ================= STATUS CHECK =================
            if (u.getStatut() == UserStatut.PENDING) {
                return ResponseEntity.status(403)
                        .body(Map.of("error", "Account pending approval"));
            }

            if (u.getStatut() == UserStatut.BLOCKED) {
                loginAttemptService.registerFailedAttempt(email, ip, userAgent, "Blocked account");

                return ResponseEntity.status(403)
                        .body(Map.of("error", "Account blocked"));
            }

            // ================= PASSWORD CHECK =================
            if (request.getPassword() == null || request.getPassword().isBlank()) {
                loginAttemptService.registerFailedAttempt(email, ip, userAgent, "Empty password");

                return ResponseEntity.status(400)
                        .body(Map.of("error", "Password required"));
            }

            boolean match = userService.checkPassword(request.getPassword(), u.getPassword());

            if (!match) {
                loginAttemptService.registerFailedAttempt(email, ip, userAgent, "Incorrect password");

                int remaining = loginAttemptService.getRemainingAttempts(email);

                return ResponseEntity.status(401)
                        .body(Map.of(
                                "error", "Incorrect password",
                                "remainingAttempts", remaining,
                                "blocked", remaining == 0
                        ));
            }

            // ================= SUCCESS LOGIN =================
            loginAttemptService.registerSuccessfulLogin(email, ip, userAgent);

            String token = jwtUtils.generateToken(u);

            String redirectPath = switch (u.getRole()) {
                case ADMIN -> "/admin-dashboard";
                case ENSEIGNANT -> "/teacher-dashboard";
                case ETUDIANT -> "/student-dashboard";
            };

            return ResponseEntity.ok(Map.of(
                    "token", token,
                    "email", u.getEmail(),
                    "role", u.getRole().name(),
                    "id", u.getId(),
                    "nom", u.getNom() != null ? u.getNom() : "",
                    "prenom", u.getPrenom() != null ? u.getPrenom() : "",
                    "photo", u.getPhoto() != null ? u.getPhoto() : "",
                    "redirectPath", redirectPath,
                    "statut", u.getStatut().name(),
                    "matricule", u.getMatricule() != null ? u.getMatricule() : ""
            ));

        } catch (Exception e) {
            e.printStackTrace();

            return ResponseEntity.status(500)
                    .body(Map.of(
                            "error", "LOGIN_SERVER_ERROR",
                            "message", e.getMessage() != null ? e.getMessage() : "Unknown error"
                    ));
        }
    }

    @PostMapping("/login-entreprise")
    public ResponseEntity<?> loginEntreprise(@RequestBody Map<String, String> request,
            HttpServletRequest httpRequest) {

        String ip = getClientIp(httpRequest);
        String userAgent = httpRequest.getHeader("User-Agent");
        String email = request.get("email");
        String password = request.get("password");

        // Récupérer l'entreprise par email
        Optional<Entreprise> found = entrepriseRepository.findByEmailE(email);
        if (found.isEmpty()) {
            return ResponseEntity.status(401)
                    .body(Map.of("error", "Invalid credentials"));
        }

        Entreprise e = found.get();

        // Vérifier statut
        if (e.getStatut() == UserStatut.PENDING) {
            return ResponseEntity.status(403)
                    .body(Map.of("error", "Company account pending approval"));
        }

        if (e.getStatut() == UserStatut.BLOCKED) {
            return ResponseEntity.status(403)
                    .body(Map.of("error", "Company account blocked. Contact the administrator."));
        }

        // Vérifier mot de passe
        boolean match = passwordEncoder.matches(password, e.getMdp());
        if (!match) {
            return ResponseEntity.status(401)
                    .body(Map.of("error", "Incorrect password."));
        }

        // Générer token JWT avec un rôle COMPANY
        String token = jwtUtils.generateTokenEntreprise(e);

        return ResponseEntity.ok(Map.of(
                "token", token,
                "email", e.getEmailE(),
                "role", "COMPANY",
                "id", e.getIdEntreprise(),
                "nom", e.getNomE() != null ? e.getNomE() : "",
                "photo", e.getLogoPath() != null ? e.getLogoPath() : "",
                "redirectPath", "/company-dashboard",
                "statut", e.getStatut().name()));
    }

    @PostMapping(value = "/complete-profile-oauth", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public ResponseEntity<?> completeProfileOAuth(
            @RequestPart("user") String userJson,
            @RequestPart(value = "photo", required = false) MultipartFile photo,
            @RequestPart(value = "cv", required = false) MultipartFile cv,
            @RequestPart(value = "diploma", required = false) MultipartFile diploma,
            HttpServletRequest request) {

        try {
            System.out.println("===== COMPLETE PROFILE OAUTH START =====");

            String authHeader = request.getHeader("Authorization");
            System.out.println("Auth header: " + authHeader);

            if (authHeader == null || !authHeader.startsWith("Bearer ")) {
                return ResponseEntity.status(401).body(Map.of("error", "Token manquant"));
            }

            String token = authHeader.substring(7);
            System.out.println("isPendingToken: " + jwtUtils.isPendingToken(token));

            if (!jwtUtils.isPendingToken(token)) {
                return ResponseEntity.status(403).body(Map.of("error", "Token invalide"));
            }

            String email = jwtUtils.extractEmail(token);
            System.out.println("Email extrait: " + email);

            // ✅ Chercher l'user existant créé par OAuth2LoginSuccessHandler
            Optional<User> found = userService.findByEmail(email);
            System.out.println("User trouvé: " + found.isPresent());

            if (found.isEmpty()) {
                // ✅ Si pas trouvé → le créer (cas où la session a expiré)
                User newUser = new User();
                newUser.setEmail(email);
                newUser.setProvider("oauth2");
                newUser.setStatut(UserStatut.PENDING);
                newUser.setPassword("");
                found = Optional.of(userService.saveRaw(newUser));
            }

            User user = found.get();

            objectMapper.findAndRegisterModules();
            RegisterDTO dto = objectMapper.readValue(userJson, RegisterDTO.class);

            // Compléter les champs
            if (dto.prenom != null)
                user.setPrenom(dto.prenom);
            if (dto.nom != null)
                user.setNom(dto.nom);
            if (dto.cin != null)
                user.setCin(dto.cin);
            if (dto.phoneNumber != null)
                user.setPhoneNumber(dto.phoneNumber);
            if (dto.address != null)
                user.setAddress(dto.address);

            if (dto.genre != null && !dto.genre.isBlank())
                user.setGenre(Gender.valueOf(dto.genre.toUpperCase()));
            if (dto.role != null && !dto.role.isBlank())
                user.setRole(Role.valueOf(dto.role.toUpperCase()));
            if (dto.dateNaissance != null && !dto.dateNaissance.isBlank())
                user.setDateNaissance(LocalDate.parse(dto.dateNaissance));
            if (dto.password != null && !dto.password.isBlank())
                user.setPassword(dto.password); // sera encodé dans updateAndSaveOAuthUser
            if ((photo == null || photo.isEmpty()) && dto.photoUrl != null && !dto.photoUrl.isBlank())
                user.setPhoto(dto.photoUrl);

            if (dto.establishmentId != null)
                establishmentRepository.findById(dto.establishmentId)
                        .ifPresent(user::setEstablishment);
            if (dto.departmentId != null)
                departmentRepository.findById(dto.departmentId)
                        .ifPresent(user::setDepartment);
            if (dto.gradeId != null)
                gradeRepository.findById(dto.gradeId)
                        .ifPresent(user::setGrade);

            // ✅ Appeler updateAndSaveOAuthUser au lieu de registerFromPublic
            User saved = userService.updateAndSaveOAuthUser(user, photo, cv, diploma);

            // Générer un vrai token JWT (plus pending)
            String fullToken = jwtUtils.generateToken(saved);

            return ResponseEntity.ok(Map.of(
                    "message", "Profil complété avec succès",
                    "email", saved.getEmail(),
                    "token", fullToken));

        } catch (Exception e) {
            System.out.println("❌ ERREUR COMPLETE PROFILE: " + e.getMessage());
            e.printStackTrace();
            return ResponseEntity.status(500).body(Map.of(
                    "error", e.getClass().getSimpleName(),
                    "message", e.getMessage() != null ? e.getMessage() : "Erreur inconnue"));
        }
    }

    @PostMapping("/forgot-password")
    public ResponseEntity<?> forgotPassword(@RequestBody Map<String, String> payload) {
        String email = payload.get("email");
        Optional<User> found = userService.findByEmail(email);
        if (found.isEmpty()) {
            return ResponseEntity.badRequest().body(Map.of("error", "Email introuvable"));
        }
        User u = found.get();
        String otp = String.format("%04d", new java.util.Random().nextInt(10000));
        userService.saveOtp(u.getId(), otp);

        System.out.println("====== CODE OTP POUR " + email + " : " + otp + " ======");

        try {
            emailService.sendEmail(email, "Réinitialisation de votre mot de passe",
                    "Votre code de confirmation est : " + otp);
            return ResponseEntity.ok(Map.of("message", "Un code a été envoyé à votre email."));
        } catch (Exception e) {
            e.printStackTrace();
            return ResponseEntity.ok(Map.of("message",
                    "Mode Dév : L'email n'a pas pu être envoyé mais vous pouvez continuer. Regardez la console Spring Boot pour l'OTP."));
        }
    }

    @PostMapping("/verify-otp")
    public ResponseEntity<?> verifyOtp(@RequestBody Map<String, String> payload) {
        String email = payload.get("email");
        String otp = payload.get("otp");
        Optional<User> found = userService.findByEmail(email);
        if (found.isEmpty()) {
            return ResponseEntity.badRequest().body(Map.of("error", "Email introuvable"));
        }
        User u = found.get();
        if (u.getOtpCode() == null || !u.getOtpCode().equals(otp)) {
            return ResponseEntity.badRequest().body(Map.of("error", "Code OTP invalide"));
        }
        return ResponseEntity.ok(Map.of("message", "Code OTP vérifié avec succès"));
    }

    @PostMapping("/reset-password")
    public ResponseEntity<?> resetPassword(@RequestBody Map<String, String> payload) {
        String email = payload.get("email");
        String newPassword = payload.get("password");
        String otp = payload.get("otp");
        Optional<User> found = userService.findByEmail(email);
        if (found.isEmpty()) {
            return ResponseEntity.badRequest().body(Map.of("error", "Email not found"));
        }
        User u = found.get();
        if (u.getOtpCode() == null || !u.getOtpCode().equals(otp)) {
            return ResponseEntity.badRequest().body(Map.of("error", "Invalid OTP code"));
        }
        userService.resetPassword(u.getId(), newPassword);
        return ResponseEntity.ok(Map.of("message", "Password reset successfully"));
    }

    private String getClientIp(HttpServletRequest request) {
        String xForwardedFor = request.getHeader("X-Forwarded-For");
        if (xForwardedFor != null && !xForwardedFor.isBlank()) {
            return xForwardedFor.split(",")[0].trim();
        }
        String xRealIp = request.getHeader("X-Real-IP");
        if (xRealIp != null && !xRealIp.isBlank()) {
            return xRealIp.trim();
        }
        return request.getRemoteAddr();
    }

    @PostMapping("/change-password")
    public ResponseEntity<?> changePassword(
            @RequestBody Map<String, String> payload,
            HttpServletRequest request) {

        // 1. Extraire le token JWT du header Authorization
        String authHeader = request.getHeader("Authorization");
        if (authHeader == null || !authHeader.startsWith("Bearer ")) {
            return ResponseEntity.status(401).body(Map.of("error", "Token manquant ou invalide"));
        }
        String token = authHeader.substring(7);

        // 2. Extraire l'email depuis le token
        String email;
        try {
            email = jwtUtils.extractEmail(token);
        } catch (Exception e) {
            return ResponseEntity.status(401).body(Map.of("error", "Token invalide"));
        }

        // 3. Récupérer les mots de passe depuis le body
        String oldPassword = payload.get("oldPassword");
        String newPassword = payload.get("newPassword");

        if (oldPassword == null || oldPassword.isBlank() ||
                newPassword == null || newPassword.isBlank()) {
            return ResponseEntity.badRequest().body(Map.of("error", "Champs manquants"));
        }

        // 4. Trouver l'utilisateur
        Optional<User> found = userService.findByEmail(email);
        if (found.isEmpty()) {
            return ResponseEntity.status(404).body(Map.of("error", "Utilisateur introuvable"));
        }
        User u = found.get();

        // 5. Vérifier l'ancien mot de passe (BCrypt check)
        boolean match = userService.checkPassword(oldPassword, u.getPassword());
        if (!match) {
            return ResponseEntity.status(401).body(Map.of("error", "Mot de passe actuel incorrect"));
        }

        // 6. Sauvegarder le nouveau mot de passe (hashé par le service)
        userService.resetPassword(u.getId(), newPassword);

        return ResponseEntity.ok(Map.of("message", "Mot de passe modifié avec succès"));
    }

    @PostMapping(value = "/upload-photo", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public ResponseEntity<?> uploadPhoto(
            @RequestPart("photo") MultipartFile photo,
            HttpServletRequest request) {
        try {
            String token = request.getHeader("Authorization").substring(7);
            String email = jwtUtils.extractEmail(token);
            User user = userService.findByEmail(email)
                    .orElseThrow(() -> new RuntimeException("User not found"));

            String fileName = System.currentTimeMillis() + "_" + photo.getOriginalFilename();
            String path = "uploads/" + fileName;

            java.nio.file.Files.createDirectories(java.nio.file.Paths.get("uploads"));
            java.nio.file.Files.write(java.nio.file.Paths.get(path), photo.getBytes());

            String photoUrl = "http://localhost:8081/uploads/" + fileName;

            user.setPhoto(photoUrl);
            userService.saveRaw(user);

            return ResponseEntity.ok(Map.of("photoUrl", photoUrl));

        } catch (Exception e) {
            return ResponseEntity.status(500).body(Map.of("error", e.getMessage()));
        }
    }

    @ExceptionHandler(Exception.class)
    public ResponseEntity<?> handleException(Exception e) {

        String msg = e.getMessage();

        if (msg != null && msg.contains("Duplicate entry")) {

            if (msg.contains("email")) {
                return ResponseEntity.status(400)
                        .body(Map.of("message", "EMAIL_ALREADY_EXISTS"));
            }

            if (msg.contains("cin")) {
                return ResponseEntity.status(400)
                        .body(Map.of("message", "CIN_ALREADY_EXISTS"));
            }
        }

        return ResponseEntity.status(500)
                .body(Map.of("message", "SERVER_ERROR"));
    }

    @GetMapping("/users/me")
    public ResponseEntity<?> getCurrentUser(HttpServletRequest request) {
        String authHeader = request.getHeader("Authorization");
        if (authHeader == null || !authHeader.startsWith("Bearer ")) {
            return ResponseEntity.status(401).body(Map.of("error", "Token manquant"));
        }

        String token = authHeader.substring(7);
        String email = jwtUtils.extractEmail(token);

        return userService.findByEmail(email)
                .map(user -> ResponseEntity.ok(user))
                .orElse(ResponseEntity.status(404).build());
    }

}