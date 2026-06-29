package tn.esprit.projet_pi.Controllers.MaraneControllers;

import jakarta.servlet.http.HttpServletRequest;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import tn.esprit.projet_pi.Config.MaraneConfig.JWTUtils;
import tn.esprit.projet_pi.Entities.MaraneEntities.User;
import tn.esprit.projet_pi.Enums.MaraneEnums.UserStatut;
import tn.esprit.projet_pi.Repositories.MaraneRepositories.UserRepository;
import tn.esprit.projet_pi.Services.MaraneServices.Interfaces.IFaceRecognitionService;
import tn.esprit.projet_pi.Services.MaraneServices.Interfaces.ILoginAttemptService;

import java.util.Map;
import java.util.Optional;

@Slf4j
@RestController
@RequestMapping("/api/auth")
@CrossOrigin("*")
@RequiredArgsConstructor
public class FaceLoginController {

    private final UserRepository userRepository;
    private final IFaceRecognitionService faceRecognitionService;
    private final ILoginAttemptService loginAttemptService;
    private final JWTUtils jwtUtils;
    @PostMapping("/face-login")
    public ResponseEntity<?> faceLogin(
            @RequestBody Map<String, String> payload,
            HttpServletRequest request) {

        String email = payload.get("email");
        String capturedImage = payload.get("image");
        String ip = getClientIp(request);
        String userAgent = request.getHeader("User-Agent");

        // 1️⃣ Check if blocked
        if (loginAttemptService.isBlocked(email, ip)) {
            long seconds = loginAttemptService.getLockTimeRemaining(email);
            return ResponseEntity.status(429).body(Map.of(
                    "error", "Too many attempts. Please try again in " + (seconds / 60 + 1) + " min.",
                    "blocked", true
            ));
        }

        // 2️⃣ Find user
        Optional<User> found = userRepository.findFirstByEmailIgnoreCase(email);
        if (found.isEmpty()) {
            loginAttemptService.registerFailedAttempt(email, ip, userAgent, "Email not found");
            return ResponseEntity.status(401).body(Map.of("error", "User not found"));
        }

        User user = found.get();

        // 3️⃣ Check account status EN PREMIER
        if (user.getStatut() == UserStatut.PENDING) {
            return ResponseEntity.status(403).body(Map.of("error", "Account is pending approval"));
        }
        if (user.getStatut() == UserStatut.BLOCKED || user.getStatut() == UserStatut.SUSPENDED) {
            return ResponseEntity.status(403).body(Map.of("error", "Account is blocked"));
        }

// 4️⃣ Check embedding APRÈS
        if (user.getFaceEmbedding() == null || user.getFaceEmbedding().isBlank()) {
            return ResponseEntity.status(400).body(Map.of(
                    "error", "No facial embedding found. Please register your face first."
            ));
        }

        // 5️⃣ Face recognition
        log.info("🔍 Face recognition attempt for: {}", email);
        IFaceRecognitionService.FaceVerificationResult result =
                faceRecognitionService.verify(capturedImage, user.getFaceEmbedding());

        if (!result.verified()) {
            loginAttemptService.registerFailedAttempt(email, ip, userAgent,
                    "Face recognition failed (similarity: " + result.similarity() + "%)");
            int remaining = loginAttemptService.getRemainingAttempts(email);
            return ResponseEntity.status(401).body(Map.of(
                    "error", "Face not recognized.",
                    "similarity", result.similarity(),
                    "remainingAttempts", remaining
            ));
        }

        // 6️⃣ Success
        loginAttemptService.registerSuccessfulLogin(email, ip, userAgent);
        String token = jwtUtils.generateToken(user);

        String redirectPath = switch (user.getRole()) {
            case ADMIN -> "/admin/home";
            case ENSEIGNANT -> "/prof/home";
            case ETUDIANT -> "/student/home";
        };

        log.info("✅ Face login successful for: {} (similarity: {}%)", email, result.similarity());

        return ResponseEntity.ok(Map.of(
                "token", token,
                "email", user.getEmail(),
                "role", user.getRole().name(),
                "statut", user.getStatut().name(),
                "id", user.getId(),
                "nom", user.getNom() != null ? user.getNom() : "",
                "prenom", user.getPrenom() != null ? user.getPrenom() : "",
                "photo", user.getPhoto() != null ? user.getPhoto() : "",
                "redirectPath", redirectPath,
                "similarity", result.similarity()
        ));
    }
    @PostMapping("/face-encode")
    public ResponseEntity<?> faceEncode(
            @RequestBody Map<String, String> payload,
            HttpServletRequest request) {

        String authHeader = request.getHeader("Authorization");
        if (authHeader == null || !authHeader.startsWith("Bearer "))
            return ResponseEntity.status(401).body(Map.of("error", "Missing token"));

        String email;
        try {
            email = jwtUtils.extractEmail(authHeader.substring(7));
        } catch (Exception e) {
            return ResponseEntity.status(401).body(Map.of("error", "Invalid token"));
        }

        Optional<User> found = userRepository.findFirstByEmailIgnoreCase(email);
        if (found.isEmpty())
            return ResponseEntity.status(404).body(Map.of("error", "User not found"));

        String image = payload.get("image");
        if (image == null || image.isBlank())
            return ResponseEntity.status(400).body(Map.of("error", "Missing image"));

        String embedding = faceRecognitionService.encode(image);
        if (embedding == null)
            return ResponseEntity.status(500).body(Map.of("error", "Encoding failed — no face detected"));

        User user = found.get();
        user.setFaceEmbedding(embedding);
        userRepository.save(user);

        log.info("✅ Face embedding saved for: {}", email);

        return ResponseEntity.ok(Map.of(
                "success", true,
                "message", "Face successfully registered"
        ));
    }
    private String getClientIp(HttpServletRequest request) {
        String xff = request.getHeader("X-Forwarded-For");
        return (xff != null && !xff.isBlank()) ? xff.split(",")[0].trim() : request.getRemoteAddr();
    }


}