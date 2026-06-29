package tn.esprit.projet_pi.Services.SirineServices.Implementations.Event;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.mail.SimpleMailMessage;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.mail.javamail.MimeMessageHelper;
import jakarta.mail.internet.InternetAddress;
import jakarta.mail.internet.MimeMessage;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;
import org.springframework.http.HttpStatus;
import tn.esprit.projet_pi.DTO.Event.EventEntity.*;
import tn.esprit.projet_pi.DTO.Event.EventSuggestion_ImageModeration.*;
import tn.esprit.projet_pi.Entities.mohamedEntity.Establishment;
import tn.esprit.projet_pi.Entities.Event.EventSuggestion;
import tn.esprit.projet_pi.Entities.MaraneEntities.User;
import tn.esprit.projet_pi.Enums.Event.*;
import tn.esprit.projet_pi.Repositories.mohamedRepository.EstablishmentRepository;
import tn.esprit.projet_pi.Repositories.Event.EventSuggestionRepository;
import tn.esprit.projet_pi.Repositories.MaraneRepositories.UserRepository;
import tn.esprit.projet_pi.Services.SirineServices.Interfaces.Event.*;

import java.util.List;
import java.util.stream.Collectors;

@Slf4j
@Service
@RequiredArgsConstructor
public class EventSuggestionServiceImpl implements IEventSuggestionService {

    private final EventSuggestionRepository suggestionRepository;
    private final EstablishmentRepository establishmentRepository;
    private final UserRepository userRepository;
    private final IEventService eventService;
    private final JavaMailSender mailSender;

    @Value("${spring.mail.username:}")
    private String mailFrom;

    // Service de modération Google Vision — injecté séparément
    // pour garder la logique de modération isolée et testable
    private final ImageModerationService imageModerationService;

    // ═══════════════════════════════════════════════════════════
    // SOUMETTRE UNE SUGGESTION
    // Flow :
    // 1. Valider établissement + proposeur
    // 2. Sauvegarder avec statuts initiaux (PENDING + invisible)
    // 3. Si image → appeler Google Vision
    // 4. Si SAFE → isVisibleToAdmin = true
    // Si BLOCKED → isVisibleToAdmin = false (jamais soumise à l'admin)
    // 5. Envoyer email résultat modération au proposeur
    // ═══════════════════════════════════════════════════════════
    @Override
    @Transactional
    public EventSuggestionResponseDTO submitSuggestion(EventSuggestionRequestDTO dto) {

        // 1. Vérifier l'établissement
        Establishment establishment = establishmentRepository
                .findById(dto.getEstablishmentId())
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "Establishment not found : " + dto.getEstablishmentId()));

        // 2. Vérifier le proposeur
        User proposer = userRepository.findById(dto.getProposedById())
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "User not found : " + dto.getProposedById()));

        // 3. Construire la suggestion avec statuts initiaux
        EventSuggestion suggestion = EventSuggestion.builder()
                .title(dto.getTitle())
                .description(dto.getDescription())
                .type(dto.getType())
                .isPaid(dto.getIsPaid() != null ? dto.getIsPaid() : false)
                .pricePerTicket(dto.getPricePerTicket())
                .maxTickets(dto.getMaxTickets())
                .establishment(establishment)
                .eventDate(dto.getEventDate())
                .imageUrl(dto.getImageUrl())
                .imageModerationStatus(ImageModerationStatus.PENDING) // initial
                .isVisibleToAdmin(false) // initial
                .status(SuggestionStatus.PENDING)
                .proposerComment(dto.getProposerComment())
                .proposedBy(proposer)
                .emailProposer((dto.getEmailProposer() != null && !dto.getEmailProposer().isBlank())
                        ? dto.getEmailProposer()
                        : proposer.getEmail())
                .build();

        // 4. Sauvegarder d'abord pour avoir un ID
        EventSuggestion saved = suggestionRepository.saveAndFlush(suggestion);

        // 5. Modération de l'image
        if (dto.getImageUrl() != null && !dto.getImageUrl().isBlank()) {

            // Appel Google Vision — retourne SAFE, BLOCKED, ou PENDING (erreur)
            ImageModerationStatus moderationResult = imageModerationService.moderateImageUrl(dto.getImageUrl());

            saved.setImageModerationStatus(moderationResult);

            // SAFE uniquement → visible par l'admin
            // BLOCKED ou PENDING → reste invisible
            saved.setIsVisibleToAdmin(moderationResult == ImageModerationStatus.SAFE);

        } else {
            // Pas d'image → SAFE par défaut, visible par l'admin
            saved.setImageModerationStatus(ImageModerationStatus.SAFE);
            saved.setIsVisibleToAdmin(true);
        }

        try {
            // 6. Sauvegarder avec le résultat de modération
            EventSuggestion finalSaved = suggestionRepository.saveAndFlush(saved);

            // 7. Email au proposeur avec le résultat de la modération
            sendModerationResultEmail(finalSaved);

            // Seules les suggestions SAFE sont considérées comme "envoyées" à l'admin
            if (finalSaved.getImageModerationStatus() != ImageModerationStatus.SAFE) {
                throw new ResponseStatusException(
                        HttpStatus.BAD_REQUEST,
                        "Suggestion not sent: image " + finalSaved.getImageModerationStatus());
            }

            return mapToResponse(finalSaved);
        } catch (ResponseStatusException e) {
            throw e;
        } catch (Exception e) {
            log.error("CRITICAL: Error during suggestion submission: {}", e.getMessage(), e);
            throw new ResponseStatusException(
                    HttpStatus.INTERNAL_SERVER_ERROR, "Internal error during submission: " + e.getMessage());
        }
    }

    // ═══════════════════════════════════════════════════════════
    // GET — une suggestion par ID
    // ═══════════════════════════════════════════════════════════
    @Override
    public EventSuggestionResponseDTO getSuggestionById(Long id, Long userId) {
        EventSuggestion suggestion = findById(id);

        // Security Check: If userId is provided, ensure they own the suggestion
        if (userId != null) {
            if (suggestion.getProposedBy() == null || !suggestion.getProposedBy().getId().equals(userId)) {
                throw new ResponseStatusException(HttpStatus.FORBIDDEN,
                        "You do not have the right to access this suggestion.");
            }
        }

        return mapToResponse(suggestion);
    }

    // ═══════════════════════════════════════════════════════════
    // GET — toutes les suggestions (vue admin complète)
    // ═══════════════════════════════════════════════════════════
    @Override
    public List<EventSuggestionResponseDTO> getAllSuggestions() {
        return suggestionRepository.findByIsVisibleToAdminTrue()
                .stream()
                .map(this::mapToResponse)
                .collect(Collectors.toList());
    }

    // ═══════════════════════════════════════════════════════════
    // GET — suggestions SAFE uniquement
    // Ce que l'admin voit — les BLOCKED n'apparaissent jamais ici
    // ═══════════════════════════════════════════════════════════
    @Override
    public List<EventSuggestionResponseDTO> getVisibleSuggestions() {
        return suggestionRepository.findByIsVisibleToAdminTrue()
                .stream()
                .map(this::mapToResponse)
                .collect(Collectors.toList());
    }

    // ═══════════════════════════════════════════════════════════
    // GET — SAFE + PENDING → ce qui attend une décision admin
    // ═══════════════════════════════════════════════════════════
    @Override
    public List<EventSuggestionResponseDTO> getPendingForAdmin() {
        return suggestionRepository
                .findByIsVisibleToAdminTrueAndStatus(SuggestionStatus.PENDING)
                .stream()
                .map(this::mapToResponse)
                .collect(Collectors.toList());
    }

    // ═══════════════════════════════════════════════════════════
    // GET — suggestions d'un utilisateur
    // ═══════════════════════════════════════════════════════════
    @Override
    public List<EventSuggestionResponseDTO> getSuggestionsByUser(Long userId) {
        if (userId == null) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "User ID is required for this action.");
        }
        return suggestionRepository.findByProposedBy_Id(userId)
                .stream()
                .map(this::mapToResponse)
                .collect(Collectors.toList());
    }

    // ═══════════════════════════════════════════════════════════
    // APPROUVER UNE SUGGESTION
    // Utilise createEventFromSuggestion — validation légère
    // meetingLink et location null — l'admin les complète via PUT après
    // ═══════════════════════════════════════════════════════════
    @Override
    @Transactional
    public EventSuggestionResponseDTO approveSuggestion(Long suggestionId, Long adminId) {

        EventSuggestion suggestion = findById(suggestionId);

        if (suggestion.getImageModerationStatus() != ImageModerationStatus.SAFE) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Cannot approve a suggestion with an image " + suggestion.getImageModerationStatus());
        }

        if (suggestion.getStatus() != SuggestionStatus.PENDING) {
            throw new RuntimeException(
                    "This suggestion has already been processed: " + suggestion.getStatus());
        }

        suggestion.setStatus(SuggestionStatus.APPROVED);
        EventSuggestion saved = suggestionRepository.saveAndFlush(suggestion);

        sendAdminDecisionEmail(suggestion, true, null);

        return mapToResponse(saved);
    }

    // ═══════════════════════════════════════════════════════════
    // REJETER UNE SUGGESTION
    // Statut → REJECTED + commentaire de refus
    // Email de refus avec motif au proposeur
    // ═══════════════════════════════════════════════════════════
    @Override
    @Transactional
    public EventSuggestionResponseDTO rejectSuggestion(Long suggestionId, String adminComment) {

        EventSuggestion suggestion = findById(suggestionId);

        if (suggestion.getImageModerationStatus() != ImageModerationStatus.SAFE) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Unable to process a suggestion with an image " + suggestion.getImageModerationStatus());
        }

        if (suggestion.getStatus() != SuggestionStatus.PENDING) {
            throw new RuntimeException(
                    "This suggestion has already been processed: " + suggestion.getStatus());
        }

        suggestion.setStatus(SuggestionStatus.REJECTED);
        // Le commentaire de refus écrase le proposerComment
        // pour que le proposeur reçoive le motif exact
        suggestion.setProposerComment(adminComment);

        EventSuggestion updated = suggestionRepository.saveAndFlush(suggestion);

        // Email de refus avec motif au proposeur
        sendAdminDecisionEmail(suggestion, false, adminComment);

        return mapToResponse(updated);
    }

    // ═══════════════════════════════════════════════════════════
    // METTRE À JOUR UNE SUGGESTION (Seulement PENDING)
    // ═══════════════════════════════════════════════════════════
    @Override
    @Transactional
    public EventSuggestionResponseDTO updateSuggestion(Long id, EventSuggestionRequestDTO dto, Long userId) {
        EventSuggestion suggestion = findById(id);

        // Security Check: Only the owner can update
        if (userId != null) {
            if (suggestion.getProposedBy() == null || !suggestion.getProposedBy().getId().equals(userId)) {
                throw new ResponseStatusException(HttpStatus.FORBIDDEN,
                        "You cannot modify another user's suggestion.");
            }
        }

        if (suggestion.getStatus() != SuggestionStatus.PENDING) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                    "Only pending suggestions can be modified.");
        }

        Establishment establishment = establishmentRepository
                .findById(dto.getEstablishmentId())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND,
                        "Establishment not found: " + dto.getEstablishmentId()));

        suggestion.setTitle(dto.getTitle());
        suggestion.setDescription(dto.getDescription());
        suggestion.setType(dto.getType());
        suggestion.setIsPaid(dto.getIsPaid() != null ? dto.getIsPaid() : false);
        suggestion.setPricePerTicket(dto.getPricePerTicket());
        suggestion.setMaxTickets(dto.getMaxTickets());
        suggestion.setEstablishment(establishment);
        suggestion.setEventDate(dto.getEventDate());
        suggestion.setEmailProposer((dto.getEmailProposer() != null && !dto.getEmailProposer().isBlank())
                ? dto.getEmailProposer()
                : (suggestion.getProposedBy() != null ? suggestion.getProposedBy().getEmail() : ""));
        suggestion.setProposerComment(dto.getProposerComment());

        boolean imageChanged = false;
        if (dto.getImageUrl() != null && !dto.getImageUrl().trim().isEmpty()) {
            if (!dto.getImageUrl().equals(suggestion.getImageUrl())) {
                suggestion.setImageUrl(dto.getImageUrl());
                imageChanged = true;
            }
        } else {
            if (suggestion.getImageUrl() != null) {
                suggestion.setImageUrl(null);
                suggestion.setImageModerationStatus(ImageModerationStatus.SAFE);
                suggestion.setIsVisibleToAdmin(true);
            }
        }

        if (imageChanged) {
            ImageModerationStatus moderationResult = imageModerationService.moderateImageUrl(dto.getImageUrl());
            suggestion.setImageModerationStatus(moderationResult);
            suggestion.setIsVisibleToAdmin(moderationResult == ImageModerationStatus.SAFE);
            sendModerationResultEmail(suggestion);

            if (moderationResult != ImageModerationStatus.SAFE) {
                throw new ResponseStatusException(
                        HttpStatus.BAD_REQUEST,
                        "Update rejected: image " + moderationResult);
            }
        }

        EventSuggestion updated = suggestionRepository.saveAndFlush(suggestion);
        return mapToResponse(updated);
    }

    // ═══════════════════════════════════════════════════════════
    // SUPPRIMER UNE SUGGESTION
    // Autorisé seulement si BLOCKED ou REJECTED
    // ═══════════════════════════════════════════════════════════
    @Override
    @Transactional
    public void deleteSuggestion(Long id, Long userId) {
        EventSuggestion suggestion = findById(id);

        // Security Check: Only the owner can delete
        if (userId != null) {
            if (suggestion.getProposedBy() == null || !suggestion.getProposedBy().getId().equals(userId)) {
                throw new ResponseStatusException(HttpStatus.FORBIDDEN,
                        "You cannot delete another user's suggestion.");
            }
        }

        if (suggestion.getStatus() == SuggestionStatus.APPROVED) {
            throw new RuntimeException(
                    "An approved suggestion cannot be deleted.");
        }

        suggestionRepository.delete(suggestion);
    }

    // ═══════════════════════════════════════════════════════════
    // EMAIL — Résultat de modération
    // MimeMessage + UTF-8 pour supporter tous les caracteres
    // ═══════════════════════════════════════════════════════════
    private void sendModerationResultEmail(EventSuggestion suggestion) {
        String to = suggestion.getEmailProposer();
        log.info("Attempting to send moderation result email to: {}", to);
        try {
            MimeMessage message = mailSender.createMimeMessage();
            MimeMessageHelper helper = new MimeMessageHelper(message, true, "UTF-8");

            helper.setTo(to);
            if (mailFrom != null && !mailFrom.isBlank()) {
                helper.setFrom(mailFrom.trim());
            }

            String prenom = (suggestion.getProposedBy() != null) ? suggestion.getProposedBy().getPrenom() : "User";
            String titre = suggestion.getTitle();

            switch (suggestion.getImageModerationStatus()) {
                case SAFE -> {
                    helper.setSubject("Suggestion received : " + titre);
                    helper.setText(
                            "Hello " + prenom + ",\n\n" +
                                    "Your suggestion \"" + titre + "\" has been successfully submitted.\n" +
                                    "Your image has been automatically approved.\n" +
                                    "Your suggestion is now pending administrative decision.\n\n" +
                                    "We will contact you as soon as a decision is made.\n\n" +
                                    "Best regards,\nPRISM SPARKS");
                }
                case BLOCKED -> {
                    helper.setSubject("Suggestion rejected: inappropriate image");
                    helper.setText(
                            "Hello " + prenom + ",\n\n" +
                                    "Your suggestion \"" + titre + "\" could not be submitted.\n" +
                                    "The provided image was detected as inappropriate  " +
                                    "by our automatic moderation system.\n\n" +
                                    "Please submit a new suggestion with an image " +
                                    "suitable for a professional academic context.\n\n" +
                                    "Best regards,\nPRISM SPARKS");
                }
                case PENDING -> {
                    helper.setSubject("Suggestion being processed : " + titre);
                    helper.setText(
                            "Hello " + prenom + ",\n\n" +
                                    "Your suggestion \"" + titre + "\" has been successfully received.\n" +
                                    "The moderation of your image is in progress.\n" +
                                    "You will receive a notification soon.\n\n" +
                                    "Best regards,\nPRISM SPARKS");
                }
            }

            mailSender.send(message);
            log.info("Email moderation SUCCESS to {}", to);

        } catch (Exception e) {
            log.error("FAILURE sending moderation email to {}: {}", to, e.getMessage(), e);
        }
    }

    // ═══════════════════════════════════════════════════════════
    // EMAIL — Decision admin (APPROVED ou REJECTED)
    // ═══════════════════════════════════════════════════════════
    private void sendAdminDecisionEmail(
            EventSuggestion suggestion,
            boolean approved,
            String adminComment) {
        String to = suggestion.getEmailProposer();
        log.info("Attempting to send admin decision email to: {}", to);
        try {
            MimeMessage message = mailSender.createMimeMessage();
            MimeMessageHelper helper = new MimeMessageHelper(message, true, "UTF-8");

            helper.setTo(to);
            if (mailFrom != null && !mailFrom.isBlank()) {
                helper.setFrom(mailFrom.trim());
            }

            String prenom = (suggestion.getProposedBy() != null) ? suggestion.getProposedBy().getPrenom() : "User";
            String titre = suggestion.getTitle();

            if (approved) {
                helper.setSubject("Suggestion approved : " + titre);
                helper.setText(
                        "Hello " + prenom + ",\n\n" +
                                "Your suggestion \"" + titre + "\" has been approved by the administration.\n\n" +
                                "The event will be published soon on the platform.\n\n" +
                                "Thank you for your contribution !\n\n" +
                                "Best regards,\nPRISM SPARK");
            } else {
                helper.setSubject("Suggestion rejected : " + titre);
                helper.setText(
                        "Hello " + prenom + ",\n\n" +
                                "Your suggestion \"" + titre + "\" has been rejected by the administration.\n\n" +
                                (adminComment != null && !adminComment.isBlank()
                                        ? "Reason for rejection : " + adminComment + "\n\n"
                                        : "")
                                +
                                "You can submit a new suggestion.\n\n" +
                                "Best regards,\nPRISM SPARK");
            }

            mailSender.send(message);
            log.info("Email decision admin SUCCESS to {}", to);

        } catch (Exception e) {
            log.error("FAILURE sending admin decision email to {}: {}", to, e.getMessage(), e);
        }
    }

    // ═══════════════════════════════════════════════════════════
    // UTILITAIRES PRIVÉES
    // ═══════════════════════════════════════════════════════════

    private EventSuggestion findById(Long id) {
        return suggestionRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "Suggestion introuvable : " + id));
    }

    private EventSuggestionResponseDTO mapToResponse(EventSuggestion s) {
        return EventSuggestionResponseDTO.builder()
                .idEventSuggestion(s.getIdEventSuggestion())
                .title(s.getTitle())
                .description(s.getDescription())
                .type(s.getType())
                .isPaid(s.getIsPaid())
                .pricePerTicket(s.getPricePerTicket())
                .maxTickets(s.getMaxTickets())
                .establishmentId(s.getEstablishment() != null ? s.getEstablishment().getId() : null)
                .establishmentName(s.getEstablishment() != null
                        ? s.getEstablishment().getName()
                        : null)
                .eventDate(s.getEventDate())
                .imageUrl(s.getImageUrl())
                .imageModerationStatus(s.getImageModerationStatus())
                .isVisibleToAdmin(s.getIsVisibleToAdmin())
                .status(s.getStatus())
                .proposerComment(s.getProposerComment())
                .proposedByName(s.getProposedBy() != null ? 
                        s.getProposedBy().getPrenom() + " " + s.getProposedBy().getNom() 
                        : "Unknown User")
                .emailProposer(s.getEmailProposer())
                .createdAt(s.getCreatedAt())
                .build();
    }

    private String sanitizeAndValidateEmail(String rawEmail) {
        if (rawEmail == null) {
            throw new IllegalArgumentException("emailProposer is null");
        }
        String email = rawEmail.trim();
        if (email.isBlank()) {
            throw new IllegalArgumentException("emailProposer is blank");
        }
        try {
            InternetAddress address = new InternetAddress(email, true);
            address.validate();
        } catch (Exception ex) {
            throw new IllegalArgumentException("Invalid emailProposer: '" + rawEmail + "'", ex);
        }
        return email;
    }
}