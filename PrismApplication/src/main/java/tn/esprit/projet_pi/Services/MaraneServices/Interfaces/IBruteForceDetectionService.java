package tn.esprit.projet_pi.Services.MaraneServices.Interfaces;

public interface IBruteForceDetectionService {

    void handleBruteForceDetected(String email, String ipAddress, long attempts);

    void handleCredentialStuffingDetected(String ipAddress, long distinctEmails);
}