package tn.esprit.projet_pi.Services.MaraneServices.Implementations;

import lombok.RequiredArgsConstructor;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.mail.SimpleMailMessage;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.mail.javamail.MimeMessageHelper;
import org.springframework.stereotype.Service;
import jakarta.mail.MessagingException;
import jakarta.mail.internet.MimeMessage;
import tn.esprit.projet_pi.Services.MaraneServices.Interfaces.IEmailService;

import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;

@Service
@RequiredArgsConstructor
public class EmailServiceImpl implements IEmailService {

    private final JavaMailSender mailSender;


    @Value("${spring.mail.username:no-reply@prism.local}")
    private String fromEmail;


    // ================= SIMPLE EMAIL =================
    @Override
    public void sendEmail(String to, String subject, String body) {
        SimpleMailMessage message = new SimpleMailMessage();
        message.setTo(to);
        message.setSubject(subject);
        message.setText(body);
        message.setFrom(fromEmail);
        mailSender.send(message);
    }

    // ================= SECURITY ALERT =================
    @Override
    public void sendSecurityAlert(String email, String ipAddress, long attempts) {

        String subject = "🚨 Alerte Sécurité";

        String dateHeure = LocalDateTime.now()
                .format(DateTimeFormatter.ofPattern("dd/MM/yyyy HH:mm:ss"));

        String htmlContent = """
                <h2 style="color:red;">Alerte de sécurité</h2>
                <p>Des tentatives suspectes ont été détectées :</p>
                <ul>
                    <li>Email : %s</li>
                    <li>IP : %s</li>
                    <li>Tentatives : %d</li>
                    <li>Date : %s</li>
                </ul>
                """.formatted(email, ipAddress, attempts, dateHeure);

        try {
            MimeMessage mimeMessage = mailSender.createMimeMessage();
            MimeMessageHelper helper = new MimeMessageHelper(mimeMessage, true, "UTF-8");

            helper.setTo(email);
            helper.setSubject(subject);
            helper.setFrom(fromEmail);
            helper.setText(htmlContent, true);

            mailSender.send(mimeMessage);

        } catch (MessagingException e) {
            sendEmail(email, subject, "Tentatives suspectes détectées sur votre compte.");
        }
    }

    // ================= ACCOUNT VALIDATED =================
    @Override
    public void sendAccountValidatedEmail(String to, String nom) {
        String subject = "Compte validé";

        String body = """
                Bonjour %s,

                Votre compte a été validé.
                Vous pouvez maintenant vous connecter.

                """.formatted(nom);

        sendEmail(to, subject, body);
    }

    // ================= ACCOUNT BLOCKED =================
    @Override
    public void sendAccountBlockedEmail(String to, String nom, String raison) {

        String subject = "Compte bloqué";

        String body = """
                Bonjour %s,

                Votre compte a été bloqué :
                %s

                Contactez l'administrateur.
                """.formatted(nom, raison);

        sendEmail(to, subject, body);
    }

    @Override
    public void sendHtmlEmail(String to, String subject, String htmlBody) {
        try {
            MimeMessage mimeMessage = mailSender.createMimeMessage();
            MimeMessageHelper helper = new MimeMessageHelper(mimeMessage, true, "UTF-8");
            helper.setTo(to);
            helper.setSubject(subject);
            helper.setFrom(fromEmail);
            helper.setText(htmlBody, true); // true = HTML
            mailSender.send(mimeMessage);
        } catch (MessagingException e) {
            sendEmail(to, subject, "Your PRISM account status has been updated.");
        }
    }
}