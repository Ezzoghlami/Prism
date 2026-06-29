package tn.esprit.projet_pi.Services.MaraneServices.Implementations;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import tn.esprit.projet_pi.Entities.MaraneEntities.User;
import tn.esprit.projet_pi.Enums.MaraneEnums.UserStatut;
import tn.esprit.projet_pi.Repositories.MaraneRepositories.UserRepository;
import tn.esprit.projet_pi.Services.MaraneServices.Interfaces.IBruteForceDetectionService;
import tn.esprit.projet_pi.Services.MaraneServices.Interfaces.IEmailService;

import java.util.Optional;

@Slf4j
@Service
@RequiredArgsConstructor
public class BruteForceDetectionServiceImpl implements IBruteForceDetectionService {

    private final UserRepository userRepository;
    private final IEmailService emailService;

    // ================= BRUTE FORCE =================

    @Override
    public void handleBruteForceDetected(String email, String ipAddress, long attempts) {

        log.error("🚨 BRUTE FORCE DÉTECTÉ - Email: {}, IP: {}, Tentatives: {}",
                email, ipAddress, attempts);

        Optional<User> userOpt = userRepository.findByEmail(email);

        if (userOpt.isEmpty()) {
            log.warn("⚠️ Utilisateur introuvable: {}", email);
            return;
        }

        User user = userOpt.get();

        // 🔒 Suspendre compte si actif
        if (user.getStatut() == UserStatut.ACTIVE) {
            user.setStatut(UserStatut.SUSPENDED);
            userRepository.save(user);

            log.warn("🔒 Compte suspendu: {}", email);
        }

        // 📧 Envoyer email sécurité
        try {
            emailService.sendSecurityAlert(email, ipAddress, attempts);
            log.info("📧 Email sécurité envoyé: {}", email);
        } catch (Exception e) {
            log.error("❌ Erreur envoi email: {}", e.getMessage(), e);
        }
    }

    // ================= CREDENTIAL STUFFING =================

    @Override
    public void handleCredentialStuffingDetected(String ipAddress, long distinctEmails) {

        log.error("🚨 CREDENTIAL STUFFING - IP: {}, Comptes ciblés: {}",
                ipAddress, distinctEmails);

    }
}