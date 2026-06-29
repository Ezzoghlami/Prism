package tn.esprit.projet_pi.Services.MaraneServices.Interfaces;

public interface ILoginAttemptService {

    void registerFailedAttempt(String email, String ipAddress, String userAgent, String reason);

    void registerSuccessfulLogin(String email, String ipAddress, String userAgent);

    boolean isBlocked(String email, String ipAddress);

    int getRemainingAttempts(String email);

    long getLockTimeRemaining(String email);
}