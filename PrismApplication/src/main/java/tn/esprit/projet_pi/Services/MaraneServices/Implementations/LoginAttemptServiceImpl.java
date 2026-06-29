package tn.esprit.projet_pi.Services.MaraneServices.Implementations;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import tn.esprit.projet_pi.Entities.MaraneEntities.LoginAttempt;
import tn.esprit.projet_pi.Entities.MaraneEntities.LoginAttempt.AttemptStatus;
import tn.esprit.projet_pi.Repositories.MaraneRepositories.LoginAttemptRepository;
import tn.esprit.projet_pi.Repositories.MaraneRepositories.UserRepository;
import tn.esprit.projet_pi.Services.MaraneServices.Interfaces.IBruteForceDetectionService;
import tn.esprit.projet_pi.Services.MaraneServices.Interfaces.ILoginAttemptService;

import java.time.LocalDateTime;
import java.util.List;

@Slf4j
@Service
@RequiredArgsConstructor
public class LoginAttemptServiceImpl implements ILoginAttemptService {

    private final LoginAttemptRepository loginAttemptRepository;
    private final UserRepository userRepository;
    private final IBruteForceDetectionService bruteForceDetectionService;

    // ================= CONFIG =================

    @Value("${security.login.max-attempts:5}")
    private int maxAttempts;

    @Value("${security.login.lock-duration-minutes:15}")
    private int lockDurationMinutes;

    @Value("${security.login.window-minutes:10}")
    private int windowMinutes;

    @Value("${security.login.ip-max-attempts:20}")
    private int ipMaxAttempts;

    // ================= FAILED LOGIN =================

    @Override
    @Transactional
    public void registerFailedAttempt(String email, String ipAddress, String userAgent, String reason) {

        LoginAttempt attempt = LoginAttempt.builder()
                .email(email)
                .ipAddress(ipAddress)
                .userAgent(userAgent)
                .status(AttemptStatus.FAILURE)
                .failureReason(reason)
                .attemptTime(LocalDateTime.now())
                .build();

        loginAttemptRepository.save(attempt);

        log.warn("🔴 Échec connexion - Email: {}, IP: {}, Raison: {}", email, ipAddress, reason);

        analyzeAndRespond(email, ipAddress);
    }


    private long countConsecutiveFailuresByIp(String ipAddress) {
        List<LoginAttempt> attempts = loginAttemptRepository
                .findAllByIpAddressOrderByAttemptTimeDesc(ipAddress);

        long consecutive = 0;
        for (LoginAttempt attempt : attempts) {
            if (attempt.getStatus() == AttemptStatus.SUCCESS) {
                break;
            }
            consecutive++;
        }
        return consecutive;
    }


    private long countConsecutiveFailures(String email) {
        List<LoginAttempt> attempts = loginAttemptRepository
                .findAllByEmailOrderByAttemptTimeDesc(email);

        long consecutive = 0;
        for (LoginAttempt attempt : attempts) {
            if (attempt.getStatus() == AttemptStatus.SUCCESS) {
                break; // on s'arrête dès qu'on trouve un succès
            }
            consecutive++;
        }
        return consecutive;
    }

    // ================= SUCCESS LOGIN =================

    @Override
    @Transactional
    public void registerSuccessfulLogin(String email, String ipAddress, String userAgent) {

        LoginAttempt attempt = LoginAttempt.builder()
                .email(email)
                .ipAddress(ipAddress)
                .userAgent(userAgent)
                .status(AttemptStatus.SUCCESS)
                .attemptTime(LocalDateTime.now())
                .build();

        loginAttemptRepository.save(attempt);

        log.info("✅ Connexion réussie - Email: {}, IP: {}", email, ipAddress);
    }

    // ================= BLOCK CHECK =================


    @Override
    public boolean isBlocked(String email, String ipAddress) {

        long emailFailures = countConsecutiveFailures(email);

        if (emailFailures >= maxAttempts) {
            // Vérifier que le dernier échec est dans la fenêtre de blocage
            List<LoginAttempt> recent = loginAttemptRepository
                    .findTop10ByEmailOrderByAttemptTimeDesc(email);

            if (!recent.isEmpty()) {
                LocalDateTime lastAttempt = recent.get(0).getAttemptTime();
                if (lastAttempt.isAfter(LocalDateTime.now().minusMinutes(lockDurationMinutes))) {
                    log.warn("🚫 Compte bloqué: {} ({} échecs consécutifs)", email, emailFailures);
                    return true;
                }
            }
        }

        long ipFailures = countConsecutiveFailuresByIp(ipAddress);

        if (ipFailures >= ipMaxAttempts) {
            log.warn("🚫 IP bloquée: {} ({} échecs consécutifs)", ipAddress, ipFailures);
            return true;
        }

        return false;
    }

    // ================= REMAINING ATTEMPTS =================


    @Override
    public int getRemainingAttempts(String email) {
        long consecutive = countConsecutiveFailures(email);
        return Math.max(0, maxAttempts - (int) consecutive);
    }


    // ================= LOCK TIME =================

    @Override
    public long getLockTimeRemaining(String email) {

        List<LoginAttempt> recent = loginAttemptRepository
                .findTop10ByEmailOrderByAttemptTimeDesc(email);

        if (recent.isEmpty()) return 0;

        LocalDateTime lastAttempt = recent.get(0).getAttemptTime();
        LocalDateTime unlockTime = lastAttempt.plusMinutes(lockDurationMinutes);

        long seconds = java.time.Duration
                .between(LocalDateTime.now(), unlockTime)
                .getSeconds();

        return Math.max(0, seconds);
    }

    // ================= ANALYSIS =================
    private void analyzeAndRespond(String email, String ipAddress) {

        long emailFailures = countConsecutiveFailures(email);

        log.debug("Email: {} - Échecs consécutifs: {}/{}", email, emailFailures, maxAttempts);

        long ipDistinctEmails = loginAttemptRepository
                .countDistinctEmailsFailedByIpSince(ipAddress,
                        LocalDateTime.now().minusMinutes(windowMinutes));

        if (emailFailures >= maxAttempts) {
            log.error("🚨 Bruteforce détecté pour {} ({} tentatives consécutives)", email, emailFailures);
            bruteForceDetectionService.handleBruteForceDetected(email, ipAddress, emailFailures);
        }

        if (ipDistinctEmails >= 10) {
            log.error("🚨 Credential stuffing détecté IP {}", ipAddress);
            bruteForceDetectionService.handleCredentialStuffingDetected(ipAddress, ipDistinctEmails);
        }
    }
}