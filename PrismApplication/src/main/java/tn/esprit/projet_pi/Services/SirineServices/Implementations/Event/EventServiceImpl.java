package tn.esprit.projet_pi.Services.SirineServices.Implementations.Event;

import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import tn.esprit.projet_pi.DTO.Event.EventEntity.*;
import tn.esprit.projet_pi.DTO.Event.EventFilterRequest;
import tn.esprit.projet_pi.DTO.Event.MyEventResponseDTO;
import tn.esprit.projet_pi.Entities.mohamedEntity.Establishment;
import tn.esprit.projet_pi.Entities.Event.*;
import tn.esprit.projet_pi.Entities.Event.Invitation;
import tn.esprit.projet_pi.Entities.MaraneEntities.User;
import tn.esprit.projet_pi.Enums.Event.*;
import tn.esprit.projet_pi.Repositories.mohamedRepository.EstablishmentRepository;
import tn.esprit.projet_pi.Repositories.Event.EventRepository;
import tn.esprit.projet_pi.Repositories.MaraneRepositories.UserRepository;
import tn.esprit.projet_pi.Repositories.Event.*;
import org.springframework.web.server.ResponseStatusException;
import org.springframework.http.HttpStatus;
import tn.esprit.projet_pi.Services.SirineServices.Interfaces.Event.IEventService;

import java.util.HashSet;
import java.util.List;
import java.util.Set;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class EventServiceImpl implements IEventService {

    private final EventRepository eventRepository;
    private final EstablishmentRepository establishmentRepository;
    private final UserRepository userRepository;
    private final InvitationRepository invitationRepository;

    // ═══════════════════════════════════════════════════════════
    // CRÉER UN ÉVÉNEMENT — création directe par l'admin
    // Validation COMPLÈTE : meetingLink/location vérifiés ici
    // ═══════════════════════════════════════════════════════════
    @Override
    @Transactional
    public EventResponseDTO createEvent(EventRequestDTO dto) {

        Establishment establishment = establishmentRepository
                .findById(dto.getEstablishmentId())
                .orElseThrow(() -> new RuntimeException(
                        "Établissement introuvable : " + dto.getEstablishmentId()));

        User creator = userRepository.findById(dto.getCreatedById())
                .orElseThrow(() -> new RuntimeException(
                        "Utilisateur introuvable : " + dto.getCreatedById()));

        // Validation complète — meetingLink obligatoire si ONLINE
        validateEventTypeFull(dto);

        Event event = buildEvent(dto, establishment, creator);
        Event saved = eventRepository.save(event);
        return mapToResponse(saved);
    }

    // ═══════════════════════════════════════════════════════════
    // CRÉER UN ÉVÉNEMENT DEPUIS UNE SUGGESTION APPROUVÉE
    // Validation LÉGÈRE : pas de vérification meetingLink/location
    // Ces champs sont null à ce stade — l'admin les complète après
    // via PUT /api/events/{id} avant de publier
    // ═══════════════════════════════════════════════════════════
    @Override
    @Transactional
    public EventResponseDTO createEventFromSuggestion(EventRequestDTO dto) {

        Establishment establishment = establishmentRepository
                .findById(dto.getEstablishmentId())
                .orElseThrow(() -> new RuntimeException(
                        "Établissement introuvable : " + dto.getEstablishmentId()));

        User creator = userRepository.findById(dto.getCreatedById())
                .orElseThrow(() -> new RuntimeException(
                        "Utilisateur introuvable : " + dto.getCreatedById()));

        // Validation légère — type et date seulement
        // meetingLink et location seront ajoutés par l'admin plus tard
        validateEventTypeLight(dto);

        Event event = buildEvent(dto, establishment, creator);
        Event saved = eventRepository.save(event);
        return mapToResponse(saved);
    }

    // ═══════════════════════════════════════════════════════════
    // RÉCUPÉRER UN ÉVÉNEMENT PAR ID
    // ═══════════════════════════════════════════════════════════
    @Override
    public EventResponseDTO getEventById(Long id) {
        Event event = findEventById(id);
        return mapToResponse(event);
    }

    // ═══════════════════════════════════════════════════════════
    // RÉCUPÉRER TOUS LES ÉVÉNEMENTS
    // ═══════════════════════════════════════════════════════════
    @Override
    public List<EventResponseDTO> getAllEvents() {
        return eventRepository.findAll()
                .stream()
                .map(this::mapToResponse)
                .collect(Collectors.toList());
    }

    // ═══════════════════════════════════════════════════════════
    // RÉCUPÉRER PAR ÉTABLISSEMENT
    // ═══════════════════════════════════════════════════════════
    @Override
    public List<EventResponseDTO> getEventsByEstablishment(Long establishmentId) {
        return eventRepository.findByEstablishment_Id(establishmentId)
                .stream()
                .map(this::mapToResponse)
                .collect(Collectors.toList());
    }

    // ═══════════════════════════════════════════════════════════
    // RÉCUPÉRER PAR STATUT
    // ═══════════════════════════════════════════════════════════
    @Override
    public List<EventResponseDTO> getEventsByStatus(EventStatus status) {
        return eventRepository.findByStatus(status)
                .stream()
                .map(this::mapToResponse)
                .collect(Collectors.toList());
    }

    // ═══════════════════════════════════════════════════════════
    // METTRE À JOUR UN ÉVÉNEMENT
    // Utilisé par l'admin pour compléter les champs manquants
    // (meetingLink, location, maxParticipants, etc.)
    // après approbation d'une suggestion
    // Validation complète car l'admin remplit tout ici
    // ═══════════════════════════════════════════════════════════
    @Override
    @Transactional
    public EventResponseDTO updateEvent(Long id, EventRequestDTO dto) {

        Event event = findEventById(id);

        if (event.getStatus() == EventStatus.CANCELLED) {
            throw new RuntimeException(
                    "Impossible de modifier un événement annulé.");
        }

        // Validation complète lors de la mise à jour manuelle par l'admin
        validateEventTypeFull(dto);

        event.setTitle(dto.getTitle());
        event.setDescription(dto.getDescription());
        event.setType(dto.getType());
        event.setEventEnvironment(dto.getEventEnvironment());
        event.setVisibility(dto.getVisibility());
        event.setIsPaid(dto.getIsPaid() != null ? dto.getIsPaid() : false);
        event.setPricePerTicket(dto.getPricePerTicket());
        event.setMaxTickets(dto.getMaxTickets());
        event.setMaxHosts(dto.getMaxHosts());
        event.setMaxParticipants(dto.getMaxParticipants());
        event.setLocation(dto.getLocation());
        event.setMeetingLink(dto.getMeetingLink());
        event.setEventDate(dto.getEventDate());
        event.setImageUrl(dto.getImageUrl());

        if (dto.getStatus() != null) {
            event.setStatus(dto.getStatus());
        }

        // Safe check for establishment update to avoid NPE if current establishment is
        // null
        boolean isDifferentEst = dto.getEstablishmentId() != null &&
                (event.getEstablishment() == null
                        || !event.getEstablishment().getId().equals(dto.getEstablishmentId()));

        if (isDifferentEst) {
            Establishment establishment = establishmentRepository
                    .findById(dto.getEstablishmentId())
                    .orElseThrow(() -> new RuntimeException("Establishment not found"));
            event.setEstablishment(establishment);
        }

        Event updated = eventRepository.save(event);
        return mapToResponse(updated);
    }

    // ═══════════════════════════════════════════════════════════
    // CHANGER LE STATUT D'UN ÉVÉNEMENT
    // Validation complète uniquement lors de la PUBLICATION
    // C'est ici qu'on vérifie meetingLink et location avant publish
    // ═══════════════════════════════════════════════════════════
    @Override
    @Transactional
    public EventResponseDTO changeStatus(Long id, EventStatus newStatus) {

        Event event = findEventById(id);

        if (event.getStatus() == EventStatus.CANCELLED) {
            throw new RuntimeException(
                    "Un événement annulé ne peut plus changer de statut.");
        }

        // Validation complète uniquement au moment de la publication
        // Un event DRAFT depuis une suggestion peut avoir meetingLink null
        // jusqu'à ce que l'admin le complète via PUT /api/events/{id}
        if (newStatus == EventStatus.PUBLISHED) {

            if (event.getType() == EventType.ONLINE) {
                if (event.getMeetingLink() == null || event.getMeetingLink().isBlank()) {
                    throw new RuntimeException(
                            "Impossible de publier : lien de réunion manquant. " +
                                    "Complétez-le via PUT /api/events/" + id);
                }
            }

            if (event.getType() == EventType.ONSITE) {
                if (event.getLocation() == null || event.getLocation().isBlank()) {
                    throw new RuntimeException(
                            "Impossible de publier : lieu manquant. " +
                                    "Complétez-le via PUT /api/events/" + id);
                }
            }
        }

        event.setStatus(newStatus);
        Event updated = eventRepository.save(event);
        return mapToResponse(updated);
    }

    // ═══════════════════════════════════════════════════════════
    // SUPPRIMER UN ÉVÉNEMENT
    // Seulement si DRAFT ou CANCELLED
    // ═══════════════════════════════════════════════════════════
    @Override
    @Transactional
    public void deleteEvent(Long id) {
        Event event = findEventById(id);

        if (event.getStatus() == EventStatus.PUBLISHED) {
            throw new RuntimeException(
                    "Un événement publié ne peut pas être supprimé. Annulez-le d'abord.");
        }

        eventRepository.delete(event);
    }

    // ═══════════════════════════════════════════════════════════
    // MÉTHODES PRIVÉES UTILITAIRES
    // ═══════════════════════════════════════════════════════════

    /**
     * Récupère un Event ou lance une exception claire
     */
    private Event findEventById(Long id) {
        return eventRepository.findById(id)
                .orElseThrow(() -> new RuntimeException(
                        "Événement introuvable : " + id));
    }

    /**
     * Validation COMPLÈTE — création directe ou mise à jour par l'admin
     * ONLINE → meetingLink obligatoire
     * ONSITE → meetingLink interdit
     */
    private void validateEventTypeFull(EventRequestDTO dto) {
        if (dto.getType() == EventType.ONLINE) {
            if (dto.getMeetingLink() == null || dto.getMeetingLink().isBlank()) {
                throw new RuntimeException(
                        "Un événement en ligne doit avoir un lien de réunion.");
            }
        }
        if (dto.getType() == EventType.ONSITE) {
            if (dto.getMeetingLink() != null && !dto.getMeetingLink().isBlank()) {
                throw new RuntimeException(
                        "Un événement présentiel ne doit pas avoir de lien de réunion.");
            }
        }
    }

    /**
     * Validation LÉGÈRE — création depuis une suggestion approuvée
     * meetingLink et location ignorés — l'admin les complète via PUT après
     * On vérifie seulement les champs fondamentaux non nullables
     */
    private void validateEventTypeLight(EventRequestDTO dto) {
        if (dto.getType() == null) {
            throw new RuntimeException("Le type d'événement est obligatoire.");
        }
        if (dto.getEventDate() == null) {
            throw new RuntimeException("La date de l'événement est obligatoire.");
        }
        if (dto.getTitle() == null || dto.getTitle().isBlank()) {
            throw new RuntimeException("Le titre de l'événement est obligatoire.");
        }
    }

    /**
     * Construction de l'entité Event depuis un DTO
     * Factorisé pour éviter la duplication entre createEvent
     * et createEventFromSuggestion
     */
    private Event buildEvent(EventRequestDTO dto,
            Establishment establishment,
            User creator) {
        return Event.builder()
                .title(dto.getTitle())
                .description(dto.getDescription())
                .establishment(establishment)
                .type(dto.getType())
                .eventEnvironment(dto.getEventEnvironment())
                .visibility(dto.getVisibility())
                .isPaid(dto.getIsPaid() != null ? dto.getIsPaid() : false)
                .pricePerTicket(dto.getPricePerTicket())
                .maxTickets(dto.getMaxTickets())
                .maxHosts(dto.getMaxHosts())
                .maxParticipants(dto.getMaxParticipants())
                .location(dto.getLocation()) // null si vient d'une suggestion
                .meetingLink(dto.getMeetingLink()) // null si vient d'une suggestion
                .status(EventStatus.DRAFT) // toujours DRAFT à la création
                .createdBy(creator)
                .eventDate(dto.getEventDate())
                .imageUrl(dto.getImageUrl())
                .build();
    }

    /**
     * Mapping Event → EventResponseDTO
     * Inclut les compteurs d'acceptations en temps réel
     */
    private EventResponseDTO mapToResponse(Event event) {

        int acceptedParticipants = eventRepository.countAcceptedByRole(
                event.getIdEvent(), InvitationRole.PARTICIPANT);
        int acceptedHosts = eventRepository.countAcceptedByRole(
                event.getIdEvent(), InvitationRole.HOST);

        return EventResponseDTO.builder()
                .idEvent(event.getIdEvent())
                .title(event.getTitle())
                .description(event.getDescription())
                .establishmentName(event.getEstablishment().getName())
                .establishmentId(event.getEstablishment().getId())
                .type(event.getType())
                .eventEnvironment(event.getEventEnvironment())
                .visibility(event.getVisibility())
                .isPaid(event.getIsPaid())
                .pricePerTicket(event.getPricePerTicket())
                .maxTickets(event.getMaxTickets())
                .maxHosts(event.getMaxHosts())
                .maxParticipants(event.getMaxParticipants())
                .location(event.getLocation())
                .meetingLink(event.getMeetingLink())
                .status(event.getStatus())
                .createdByName(event.getCreatedBy().getPrenom() + " " +
                        event.getCreatedBy().getNom())
                .createdAt(event.getCreatedAt())
                .eventDate(event.getEventDate())
                .imageUrl(event.getImageUrl())
                .acceptedParticipants(acceptedParticipants)
                .acceptedHosts(acceptedHosts)
                .build();
    }

    // ═══════════════════════════════════════════════════════════
    // MES ÉVÉNEMENTS — vue étudiant / professeur
    //
    // Retourne tous les events auxquels l'utilisateur a été invité
    // Chaque event est enrichi avec :
    // - invitationId → pour pouvoir répondre directement
    // - roleInEvent → HOST ou PARTICIPANT
    // - invitationStatus → PENDING / ACCEPTED / REJECTED
    // - description → message personnalisé de l'invitation
    //
    // Seuls les events TARGETED (avec invitation) apparaissent ici
    // Les events PUBLIC sans invitation ne sont pas inclus
    // ═══════════════════════════════════════════════════════════
    @Override
    public List<MyEventResponseDTO> getMyEvents(Long userId) {
        // 1. Fetch events they are invited to (or already participating in)
        List<Event> myTargetedEvents = eventRepository.findEventsByInvitedUser(userId);

        // 2. Fetch all public & published events
        List<Event> publicPublishedEvents = eventRepository.findByVisibilityAndStatus(EventVisibility.PUBLIC,
                EventStatus.PUBLISHED);

        // 3. Combine them using a Set (to automatically avoid duplicates if an event is
        // both public and they are participating)
        Set<Event> combinedEvents = new HashSet<>(myTargetedEvents);
        combinedEvents.addAll(publicPublishedEvents);

        // 4. Map the combined list to MyEventResponseDTO
        return combinedEvents.stream().map(event -> {
            MyEventResponseDTO dto = new MyEventResponseDTO();
            dto.setEventId(event.getIdEvent());
            dto.setTitle(event.getTitle());
            dto.setVisibility(event.getVisibility());
            dto.setStatus(event.getStatus());
            dto.setDescription(event.getDescription());
            dto.setType(event.getType());
            dto.setEventEnvironment(event.getEventEnvironment());
            dto.setIsPaid(event.getIsPaid());
            dto.setPricePerTicket(event.getPricePerTicket());
            dto.setMaxTickets(event.getMaxTickets());
            dto.setMaxHosts(event.getMaxHosts());
            dto.setMaxParticipants(event.getMaxParticipants());
            dto.setLocation(event.getLocation());
            dto.setMeetingLink(event.getMeetingLink());
            dto.setEventDate(event.getEventDate());
            dto.setImageUrl(event.getImageUrl());
            if (event.getEstablishment() != null) {
                dto.setEstablishmentName(event.getEstablishment().getName());
            }

            int acceptedParticipants = eventRepository.countAcceptedByRole(event.getIdEvent(),
                    InvitationRole.PARTICIPANT);
            int acceptedHosts = eventRepository.countAcceptedByRole(event.getIdEvent(), InvitationRole.HOST);
            dto.setAcceptedParticipants(acceptedParticipants);
            dto.setAcceptedHosts(acceptedHosts);

            // IMPORTANT: Calculate role-specific fields for the buttons to work!
            Invitation invite = invitationRepository.findByEvent_IdEventAndUser_Id(event.getIdEvent(), userId)
                    .orElse(null);
            if (invite != null) {
                dto.setInvitationId(invite.getIdInvitation());
                dto.setRoleInEvent(invite.getRoleInEvent());
                dto.setInvitationStatus(invite.getStatus());

                dto.setParticipationStatus(invite.getStatus().name()); // "PENDING", "ACCEPTED"
                dto.setParticipant(invite.getStatus() == InvitationStatus.ACCEPTED
                        && invite.getRoleInEvent() == InvitationRole.PARTICIPANT);
                dto.setHost(invite.getStatus() == InvitationStatus.ACCEPTED
                        && invite.getRoleInEvent() == InvitationRole.HOST);
                dto.setInvitedAsParticipant(invite.getRoleInEvent() == InvitationRole.PARTICIPANT);
                dto.setInvitedAsHost(invite.getRoleInEvent() == InvitationRole.HOST);

                dto.setSentAt(invite.getSentAt());
                dto.setResponseDate(invite.getResponseDate());
                dto.setDescription_invitation(invite.getDescription());
            } else {
                dto.setParticipationStatus("NONE");
                dto.setParticipant(false);
                dto.setHost(false);
                dto.setInvitedAsParticipant(false);
                dto.setInvitedAsHost(false);
            }

            return dto;
        }).collect(Collectors.toList());
    }

    // ═══════════════════════════════════════════════════════════
    // FILTRER LES ÉVÉNEMENTS
    //
    // Tous les critères sont optionnels et combinables
    // Un critère null est simplement ignoré dans la requête JPQL
    // Exemples d'usage :
    // filter(title="port") → tous les events avec "port" dans le titre
    // filter(type=ONLINE, status=PUBLISHED) → events en ligne publiés
    // filter(dateFrom=2025-06-01, dateTo=2025-06-30) → events de juin
    // filter(title="hack", type=ONSITE, status=DRAFT) → combinaison
    // ═══════════════════════════════════════════════════════════
    @Override
    public List<EventResponseDTO> filterEvents(EventFilterRequest filter) {

        // Nettoyer le titre : chaîne vide → null (pour que le filtre soit ignoré)
        String title = (filter.getTitle() != null && filter.getTitle().isBlank())
                ? null
                : filter.getTitle();

        List<Event> results = eventRepository.filterEvents(
                title,
                filter.getDateFrom(),
                filter.getDateTo(),
                filter.getType(),
                filter.getEnvironment(),
                filter.getStatus(),
                filter.getEstablishmentId());

        return results.stream()
                .map(this::mapToResponse)
                .collect(Collectors.toList());
    }

    // ═══════════════════════════════════════════════════════════
    // AUTO-REGISTER — un user s'inscrit lui-même pour un event PUBLIC
    //
    // Crée une Invitation avec status=ACCEPTED et role=PARTICIPANT
    // Vérifie : event PUBLIC, pas déjà inscrit, capacité non atteinte
    // ═══════════════════════════════════════════════════════════
    @Override
    @Transactional
    public MyEventResponseDTO registerForEvent(Long eventId, Long userId) {

        Event event = findEventById(eventId);

        if (event.getVisibility() == null) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Visibilité de l'événement non définie.");
        }
        if (event.getStatus() == null) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Statut de l'événement non défini.");
        }
        if (event.getMaxParticipants() == null || event.getMaxParticipants() <= 0) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Capacité participants invalide. Veuillez configurer maxParticipants > 0."
            );
        }

        if (event.getVisibility() != EventVisibility.PUBLIC) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Cet événement n'est pas ouvert à l'auto-inscription.");
        }
        if (event.getStatus() != EventStatus.PUBLISHED) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "L'événement n'est pas encore publié.");
        }
        if (event.getEventDate() != null && event.getEventDate().isBefore(java.time.LocalDateTime.now())) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "La date de l'événement est dépassée.");
        }

        User user = userRepository.findById(userId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Utilisateur introuvable : " + userId));

        // Check for existing invitation / registration
        if (invitationRepository.existsByEvent_IdEventAndUser_Id(eventId, userId)) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Vous êtes déjà inscrit à cet événement.");
        }

        // Check capacity
        int accepted = eventRepository.countAcceptedByRole(eventId, InvitationRole.PARTICIPANT);
        if (accepted >= event.getMaxParticipants()) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "La capacité maximale de participants est atteinte.");
        }

        // Create self-accepted invitation
        Invitation invitation = Invitation.builder()
                .event(event)
                .user(user)
                .roleInEvent(InvitationRole.PARTICIPANT)
                .status(InvitationStatus.ACCEPTED)
                .sentAt(java.time.LocalDateTime.now())
                .responseDate(java.time.LocalDateTime.now())
                .description("Self-registration for public event")
                .build();
        invitationRepository.save(invitation);

        // Return refreshed MyEventResponseDTO
        return getMyEvents(userId).stream()
                .filter(e -> e.getEventId().equals(eventId))
                .findFirst()
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.INTERNAL_SERVER_ERROR,
                        "Inscription créée mais la réponse utilisateur est introuvable."
                ));
    }

    @Override
    public Event findById(Long id) {
        return findEventById(id);
    }
}