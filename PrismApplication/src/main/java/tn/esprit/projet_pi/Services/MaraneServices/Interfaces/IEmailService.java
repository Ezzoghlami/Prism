package tn.esprit.projet_pi.Services.MaraneServices.Interfaces;

public interface IEmailService {

    void sendEmail(String to, String subject, String body);

    void sendSecurityAlert(String email, String ipAddress, long attempts);
    void sendHtmlEmail(String to, String subject, String htmlBody);

    void sendAccountValidatedEmail(String to, String nom);

    void sendAccountBlockedEmail(String to, String nom, String raison);
}