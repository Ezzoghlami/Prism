// tn/esprit/Services/Implementations/Event/InvitationServiceImpl.java
package tn.esprit.projet_pi.Services.SirineServices.Implementations.Event;

import jakarta.mail.internet.MimeMessage;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.mail.javamail.MimeMessageHelper;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import org.springframework.web.server.ResponseStatusException;
import org.springframework.http.HttpStatus;
import tn.esprit.projet_pi.DTO.Event.InvitationRespond_rej_acc.*;
import tn.esprit.projet_pi.Entities.Event.Event;
import tn.esprit.projet_pi.Entities.Event.Invitation;

import tn.esprit.projet_pi.Entities.MaraneEntities.User;
import tn.esprit.projet_pi.Enums.Event.*;
import tn.esprit.projet_pi.Repositories.Event.EventRepository;
import tn.esprit.projet_pi.Repositories.Event.InvitationRepository;
import tn.esprit.projet_pi.Repositories.MaraneRepositories.UserRepository;
import tn.esprit.projet_pi.Services.SirineServices.Interfaces.Event.IInvitationService;

import java.time.LocalDateTime;
import java.util.List;
import java.util.stream.Collectors;

@Slf4j
@Service
@RequiredArgsConstructor
public class InvitationServiceImpl implements IInvitationService {

    private final InvitationRepository invitationRepository;
    private final EventRepository eventRepository;
    private final UserRepository userRepository;

    private final JavaMailSender mailSender;

    // ═══════════════════════════════════════════════════════════
    // RÉPONDRE À UNE INVITATION
    //
    // Flow complet :
    // 1. Récupérer l'invitation
    // 2. Vérifier que le user répond à SA propre invitation
    // 3. Vérifier que l'invitation est encore PENDING
    // 4. Vérifier que l'event n'est pas annulé
    // 5. Si ACCEPTED :
    //    a. Vérifier limite selon rôle (maxParticipants ou maxHosts)
    //    b. status = ACCEPTED + responseDate = now
    //    c. checkAndAutoPublish → si les deux conditions atteintes
    //       → event.status = PUBLISHED + email créateur
    // 6. Si REJECTED :
    //    a. status = REJECTED + responseDate = now
    //    b. pas de vérification de limite
    // ═══════════════════════════════════════════════════════════
    @Override
    @Transactional
    public InvitationResponseDTO respondToInvitation(
            InvitationResponseRequestDTO dto) {

        // 1. Récupérer l'invitation
        Invitation invitation = invitationRepository
                .findById(dto.getInvitationId())
                .orElseThrow(() -> new RuntimeException(
                        "Invitation not found : " + dto.getInvitationId()
                ));

        // 2. Vérifier que le user répond à sa propre invitation
        if (!invitation.getUser().getId().equals(dto.getUserId())) {
            throw new RuntimeException(
                    "You cannot respond to another user's invitation."
            );
        }

        // 3. Vérifier que l'invitation est encore PENDING
        if (invitation.getStatus() != InvitationStatus.PENDING) {
            throw new RuntimeException(
                    "This invitation has already been processed : " +
                            invitation.getStatus()
            );
        }

        // 4. Vérifier que l'event n'est pas annulé
        Event event = invitation.getEvent();
        if (event.getStatus() == EventStatus.CANCELLED) {
            throw new RuntimeException(
                    "This event has been cancelled. You can no longer respond to it."
            );
        }

        // 5. Traiter la réponse
        boolean eventAutoPublished = false;
        InvitationStatus newStatus = InvitationStatus.valueOf(dto.getStatus());

        if (newStatus == InvitationStatus.ACCEPTED) {
            eventAutoPublished = handleAcceptance(invitation, event);

        } else if (newStatus == InvitationStatus.REJECTED) {
            handleRejection(invitation);

        } else {
            throw new RuntimeException(
                    "Invalid status: " + dto.getStatus() +
                            ". Use ACCEPTED or REJECTED."
            );
        }

        return mapToResponse(invitation, eventAutoPublished);
    }

    // ═══════════════════════════════════════════════════════════
    // MES INVITATIONS — vue du user
    // ═══════════════════════════════════════════════════════════
    @Override
    public List<InvitationResponseDTO> getMyInvitations(Long userId) {
        if (userId == null) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "User ID is required for this action.");
        }
        return invitationRepository.findByUser_Id(userId)
                .stream()
                .map(inv -> mapToResponse(inv, false))
                .collect(Collectors.toList());
    }

    // ═══════════════════════════════════════════════════════════
    // INVITATIONS D'UN EVENT — vue admin
    // ═══════════════════════════════════════════════════════════
    @Override
    public List<InvitationResponseDTO> getInvitationsByEvent(Long eventId) {
        if (!eventRepository.existsById(eventId)) {
            throw new RuntimeException(
                    "Evenement not found : " + eventId
            );
        }
        return invitationRepository.findByEvent_IdEvent(eventId)
                .stream()
                .map(inv -> mapToResponse(inv, false))
                .collect(Collectors.toList());
    }

    // ═══════════════════════════════════════════════════════════
    // UNE INVITATION PAR ID
    // ═══════════════════════════════════════════════════════════
    @Override
    public InvitationResponseDTO getInvitationById(Long invitationId, Long userId) {
        Invitation invitation = invitationRepository
                .findById(invitationId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND,
                        "Invitation not found : " + invitationId
                ));

        // Security Check
        if (userId != null && !invitation.getUser().getId().equals(userId)) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "You do not have permission to access this invitation.");
        }

        return mapToResponse(invitation, false);
    }

    // ═══════════════════════════════════════════════════════════
    // MÉTHODES PRIVÉES
    // ═══════════════════════════════════════════════════════════

    /**
     * Gère l'acceptation d'une invitation
     *
     * Vérifie les limites selon le rôle :
     * - PARTICIPANT → acceptedParticipants < maxParticipants
     * - HOST        → acceptedHosts < maxHosts
     *
     * Met à jour status = ACCEPTED + responseDate
     * Déclenche checkAndAutoPublish après la sauvegarde
     * Retourne true si l'event a été auto-publié
     */
    private boolean handleAcceptance(Invitation invitation, Event event) {

        InvitationRole role = invitation.getRoleInEvent();

        // ── Vérification limite PARTICIPANT ──────────────────────
        if (role == InvitationRole.PARTICIPANT) {
            int acceptedParticipants = invitationRepository
                    .countByEvent_IdEventAndRoleInEventAndStatus(
                            event.getIdEvent(),
                            InvitationRole.PARTICIPANT,
                            InvitationStatus.ACCEPTED
                    );

            if (acceptedParticipants >= event.getMaxParticipants()) {
                throw new RuntimeException(
                        "The maximum number of participants (" +
                                event.getMaxParticipants() +
                                ") has been reached for this event."
                );
            }
        }

        // ── Vérification limite HOST ─────────────────────────────
        if (role == InvitationRole.HOST) {
            int acceptedHosts = invitationRepository
                    .countByEvent_IdEventAndRoleInEventAndStatus(
                            event.getIdEvent(),
                            InvitationRole.HOST,
                            InvitationStatus.ACCEPTED
                    );

            // Correction : si event.getMaxHosts() est null, pas de limite.
            // Si event.getMaxHosts() est 0, personne ne peut être hôte.
            if (event.getMaxHosts() != null) {
                if (acceptedHosts >= event.getMaxHosts()) {
                    throw new RuntimeException(
                            "The maximum number of hosts (" +
                                    event.getMaxHosts() +
                                    ") has been reached for this event."
                    );
                }
            }
        }

        // ── Mettre à jour l'invitation ───────────────────────────
        invitation.setStatus(InvitationStatus.ACCEPTED);
        invitation.setResponseDate(LocalDateTime.now());
        invitationRepository.saveAndFlush(invitation);

        log.info("Invitation {} accepted by user {}",
                invitation.getIdInvitation(),
                invitation.getUser().getId()
        );

        // ── Vérifier le trigger d'auto-publish ───────────────────
        return checkAndAutoPublish(event);
    }

    /**
     * Gère le refus d'une invitation
     * Simple mise à jour status = REJECTED + responseDate
     * Pas de vérification de limite nécessaire
     */
    private void handleRejection(Invitation invitation) {
        invitation.setStatus(InvitationStatus.REJECTED);
        invitation.setResponseDate(LocalDateTime.now());
        invitationRepository.saveAndFlush(invitation);

        log.info("Invitation {} refused by user {}",
                invitation.getIdInvitation(),
                invitation.getUser().getId()
        );
    }

    /**
     * Vérifie si le trigger d'auto-publish est atteint
     *
     * CONDITION 1 : acceptedHosts == maxHosts
     *               Tous les organisateurs ont confirmé leur présence
     *
     * CONDITION 2 : acceptedParticipants >= 75% de maxParticipants
     *               Un nombre respectable de participants a confirmé
     *               Évite d'attendre un 100/100 qui n'arrive jamais
     *               Math.ceil pour arrondir au supérieur
     *               ex: maxParticipants=10 → seuil=ceil(7.5)=8
     *               ex: maxParticipants=100 → seuil=75
     *
     * Les DEUX conditions doivent être vraies simultanément
     * Retourne true si l'event a été publié
     */
    private boolean checkAndAutoPublish(Event event) {

        // Ne pas re-publier un event déjà publié ou annulé
        if (event.getStatus() == EventStatus.PUBLISHED ||
                event.getStatus() == EventStatus.CANCELLED) {
            return false;
        }

        // Compter les hôtes acceptés après cette nouvelle acceptation
        int acceptedHosts = invitationRepository
                .countByEvent_IdEventAndRoleInEventAndStatus(
                        event.getIdEvent(),
                        InvitationRole.HOST,
                        InvitationStatus.ACCEPTED
                );

        // Compter les participants acceptés
        int acceptedParticipants = invitationRepository
                .countByEvent_IdEventAndRoleInEventAndStatus(
                        event.getIdEvent(),
                        InvitationRole.PARTICIPANT,
                        InvitationStatus.ACCEPTED
                );

        // Seuil participants = 75% de maxParticipants
        // Math.ceil pour arrondir au supérieur
        int participantThreshold = (int) Math.ceil(
                event.getMaxParticipants() * 0.75
        );

        log.info(
                "Event {} — hosts: {}/{} | participants: {}/{} (75% threshold: {})",
                event.getIdEvent(),
                acceptedHosts, event.getMaxHosts(),
                acceptedParticipants, event.getMaxParticipants(),
                participantThreshold
        );

        // CONDITION 1 : tous les hôtes ont accepté (si maxHosts > 0)
        // Si maxHosts est null ou 0, on considère la condition remplie ou ignorée.
        boolean hostsComplete = true;
        if (event.getMaxHosts() != null && event.getMaxHosts() > 0) {
            hostsComplete = (acceptedHosts == event.getMaxHosts());
        }

        // CONDITION 2 : au moins 75% des participants ont accepté
        boolean participantsThresholdReached =
                (acceptedParticipants >= participantThreshold);

        if (hostsComplete && participantsThresholdReached) {

            event.setStatus(EventStatus.PUBLISHED);
            eventRepository.saveAndFlush(event);

            log.info(
                    "Event {} auto-published: {}/{} hosts AND {}/{} participants (threshold: {})",
                    event.getIdEvent(),
                    acceptedHosts, event.getMaxHosts(),
                    acceptedParticipants, event.getMaxParticipants(),
                    participantThreshold
            );

            // Email au créateur de l'event
            sendAutoPublishEmail(
                    event,
                    acceptedHosts,
                    acceptedParticipants,
                    participantThreshold
            );

            return true;
        }

        return false;
    }

    /**
     * Email au créateur quand l'event est auto-publié
     * Détaille les deux conditions atteintes
     */
    private void sendAutoPublishEmail(
            Event event,
            int acceptedHosts,
            int acceptedParticipants,
            int participantThreshold) {
        try {
            MimeMessage message = mailSender.createMimeMessage();
            MimeMessageHelper helper = new MimeMessageHelper(
                    message, true, "UTF-8"
            );

            helper.setTo(event.getCreatedBy().getEmail());
            helper.setSubject(
                    "Event published automatically : " + event.getTitle()
            );
            helper.setText(
                    "Hello " + event.getCreatedBy().getPrenom() + ",\n\n" +
                            "Your event \"" + event.getTitle() +
                            "\" has been automatically published.\n\n" +
                            "The publication conditions have been met simultaneously:\n" +
                            "- Confirmed hosts        : " +
                            acceptedHosts + "/" + event.getMaxHosts() + "\n" +
                            "- Confirmed participants : " +
                            acceptedParticipants + "/" + event.getMaxParticipants() +
                            " (minimum threshold 75% : " + participantThreshold + ")\n\n" +
                            "The event is now visible and active on the platform.\n\n" +
                            "Best regards,\nPRISM SPARK"
            );

            mailSender.send(message);
            log.info("Auto-publish email sent to {}",
                    event.getCreatedBy().getEmail());

        } catch (Exception e) {
            log.error("Error sending auto-publish email : {}", e.getMessage());
        }
    }

    @Override
    @Transactional
    public void bulkInviteHosts(Long eventId, List<HostInvitationEntry> invitations) {
        if (invitations == null) {
            log.warn("bulkInviteHosts called with null invitations list for event {}", eventId);
            return;
        }

        Event event = eventRepository.findById(eventId)
                .orElseThrow(() -> new RuntimeException("Event not found : " + eventId));

        for (HostInvitationEntry entry : invitations) {
            if (entry == null || entry.getUserId() == null) continue;

            Long userId = entry.getUserId();
            String description = entry.getDescription();

            // Éviter les doublons
            if (invitationRepository.existsByEvent_IdEventAndUser_Id(eventId, userId)) {
                log.info("Invitation already exists for user {} and event {}", userId, eventId);
                continue;
            }

            User user = userRepository.findById(userId)
                    .orElseThrow(() -> new RuntimeException("User not found : " + userId));

            Invitation invitation = Invitation.builder()
                    .event(event)
                    .user(user)
                    .roleInEvent(InvitationRole.HOST)
                    .status(InvitationStatus.PENDING)
                    .sentAt(LocalDateTime.now())
                    .description(description)
                    .build();

            invitationRepository.save(invitation);
        }
        log.info("Completed sending {} host invitations for event {}", invitations.size(), eventId);
    }

    /**
     * Invitation → InvitationResponseDTO
     */
    private InvitationResponseDTO mapToResponse(
            Invitation invitation,
            boolean eventAutoPublished) {

        Event event = invitation.getEvent();

        return InvitationResponseDTO.builder()
                .idInvitation(invitation.getIdInvitation())
                .eventId(event.getIdEvent())
                .eventTitle(event.getTitle())
                .eventLocation(event.getLocation())
                .eventMeetingLink(event.getMeetingLink())
                .eventDate(event.getEventDate())
                .userId(invitation.getUser().getId())
                .userFullName(
                        invitation.getUser().getPrenom() + " " +
                                invitation.getUser().getNom()
                )
                .roleInEvent(invitation.getRoleInEvent())
                .status(invitation.getStatus())
                .sentAt(invitation.getSentAt())
                .responseDate(invitation.getResponseDate())
                .description(invitation.getDescription())
                .eventAutoPublished(eventAutoPublished)
                .build();
    }
}