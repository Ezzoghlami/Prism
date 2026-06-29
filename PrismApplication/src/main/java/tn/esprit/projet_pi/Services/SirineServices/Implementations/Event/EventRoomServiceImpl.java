// tn/esprit/Services/Implementations/Event/EventRoomServiceImpl.java
package tn.esprit.projet_pi.Services.SirineServices.Implementations.Event;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import tn.esprit.projet_pi.DTO.Event.EventRoom_SuggestionRoom.*;
import tn.esprit.projet_pi.Entities.Event.Event;
import tn.esprit.projet_pi.Entities.Event.EventRoom;


import tn.esprit.projet_pi.Entities.mohamedEntity.Room;
import tn.esprit.projet_pi.Entities.mohamedEntity.TimetableSlot;
import tn.esprit.projet_pi.Enums.Event.*;
import tn.esprit.projet_pi.Repositories.Event.EventRepository;
import tn.esprit.projet_pi.Repositories.Event.EventRoomRepository;
import tn.esprit.projet_pi.Repositories.mohamedRepository.RoomRepository;
import tn.esprit.projet_pi.Repositories.mohamedRepository.TimetableSlotRepository;
import tn.esprit.projet_pi.Services.SirineServices.Interfaces.Event.IEventRoomService;

import java.time.LocalDate;
import java.time.LocalTime;
import java.time.format.DateTimeFormatter;
import java.util.*;
import java.util.stream.Collectors;

@Slf4j
@Service
@RequiredArgsConstructor
public class EventRoomServiceImpl implements IEventRoomService {

    private final EventRepository eventRepository;
    private final EventRoomRepository eventRoomRepository;
    private final RoomRepository roomRepository;
    private final TimetableSlotRepository timetableSlotRepository;

    // ═══════════════════════════════════════════════════════════
    // SUGGÉRER LES SALLES
    //
    // Déclenchée uniquement si eventEnvironment = INDOOR
    //
    // Conditions pour qu'une salle soit suggérée :
    // 1. Appartient au même établissement que l'event
    // 2. isAvailable = true (pas désactivée globalement)
    // 3. Pas occupée dans TimetableSlot à la date+heure de l'event
    //    → slotDate = eventDate.toLocalDate()
    //    → startTime <= eventTime < endTime = CONFLIT
    //
    // Retourne :
    // A. Singles  : une salle capacity >= maxParticipants
    // B. Combos 2 : deux salles dont la somme >= maxParticipants
    // C. Combos 3 : trois salles dont la somme >= maxParticipants
    //
    // Si rien dispo → alternatives avec heure de libération + conseil
    // ═══════════════════════════════════════════════════════════
    @Override
    public RoomSuggestionResponseDTO suggestRooms(Long eventId) {

        Event event = findEventById(eventId);

        // Suggestions uniquement pour les events INDOOR
        if (event.getEventEnvironment() != EventEnvironment.INDOOR) {
            return RoomSuggestionResponseDTO.builder()
                    .availableSuggestions(List.of())
                    .hasAvailableSuggestions(false)
                    .adviceMessage(
                            "Les suggestions de salles s'appliquent " +
                                    "uniquement aux evenements INDOOR."
                    )
                    .alternatives(List.of())
                    .build();
        }

        int maxParticipants = event.getMaxParticipants();
        LocalDate eventDate = event.getEventDate().toLocalDate();
        LocalTime eventTime = event.getEventDate().toLocalTime();

        Long establishmentId = event.getEstablishment().getId();

        // Toutes les salles actives de l'établissement
        List<Room> allRooms = roomRepository
                .findByEstablishment_IdAndIsAvailableTrue(establishmentId);

        if (allRooms.isEmpty()) {
            return RoomSuggestionResponseDTO.builder()
                    .availableSuggestions(List.of())
                    .hasAvailableSuggestions(false)
                    .adviceMessage(
                            "Aucune salle active trouvee pour cet etablissement."
                    )
                    .alternatives(List.of())
                    .build();
        }

        // Séparer salles libres et occupées à l'heure de l'event
        // occupiedRoomsWithFreeTime : salle → heure à laquelle elle se libère
        List<Room> freeRooms = new ArrayList<>();
        Map<Room, LocalTime> occupiedRoomsWithFreeTime = new LinkedHashMap<>();

        for (Room room : allRooms) {

            boolean occupied = timetableSlotRepository.isRoomOccupiedAt(
                    room.getId(), eventDate, eventTime
            );

            if (!occupied) {
                freeRooms.add(room);
            } else {
                // Chercher quand cette salle se libère
                List<TimetableSlot> nextSlots = timetableSlotRepository
                        .findNextSlotsAfter(room.getId(), eventDate, eventTime);

                if (!nextSlots.isEmpty()) {
                    // La salle se libère après la fin du slot qui la bloque
                    LocalTime freeAt = nextSlots.get(0).getEndTime();
                    occupiedRoomsWithFreeTime.put(room, freeAt);
                }
            }
        }

        // Construire les suggestions depuis les salles libres
        List<RoomSuggestionDTO> availableSuggestions = buildSuggestions(
                freeRooms, maxParticipants
        );

        // Des suggestions disponibles → retourner directement
        if (!availableSuggestions.isEmpty()) {
            return RoomSuggestionResponseDTO.builder()
                    .availableSuggestions(availableSuggestions)
                    .hasAvailableSuggestions(true)
                    .adviceMessage(null)
                    .alternatives(List.of())
                    .build();
        }

        // Aucune salle dispo à cette heure → construire alternatives
        List<RoomAlternativeDTO> alternatives = buildAlternatives(
                occupiedRoomsWithFreeTime,
                freeRooms,
                maxParticipants,
                eventTime
        );

        String adviceMessage = buildAdviceMessage(alternatives, eventTime);

        return RoomSuggestionResponseDTO.builder()
                .availableSuggestions(List.of())
                .hasAvailableSuggestions(false)
                .adviceMessage(adviceMessage)
                .alternatives(alternatives)
                .build();
    }

    // ═══════════════════════════════════════════════════════════
    // ASSIGNER LES SALLES CHOISIES PAR L'ADMIN
    //
    // EventRoom est TEMPORAIRE — un seul event actif à la fois
    // Comme EventTarget :
    //   → clearAll() vide toute la table EventRoom
    //   → on sauvegarde les nouvelles lignes pour ce nouvel event
    //
    // Met aussi à jour Event.location depuis les noms des salles
    // ═══════════════════════════════════════════════════════════
    @Override
    @Transactional
    public EventRoomResponseDTO assignRooms(RoomAssignRequestDTO dto) {

        Event event = findEventById(dto.getEventId());

        // Vérifications
        if (event.getEventEnvironment() != EventEnvironment.INDOOR) {
            throw new RuntimeException(
                    "Les salles ne s'assignent qu'aux evenements INDOOR."
            );
        }

        if (event.getStatus() == EventStatus.CANCELLED) {
            throw new RuntimeException(
                    "Impossible d'assigner des salles a un evenement annule."
            );
        }

        if (dto.getRoomIds() == null || dto.getRoomIds().isEmpty()) {
            throw new RuntimeException("Selectionnez au moins une salle.");
        }

        List<Room> chosenRooms = roomRepository.findAllById(dto.getRoomIds());

        if (chosenRooms.size() != dto.getRoomIds().size()) {
            throw new RuntimeException(
                    "Certaines salles selectionnees sont introuvables."
            );
        }

        // Vérifier que toutes les salles appartiennent à l'établissement de l'event
        chosenRooms.forEach(room -> {
            if (!room.getEstablishment().getId()
                    .equals(event.getEstablishment().getId())) {
                throw new RuntimeException(
                        "La salle '" + room.getName() +
                                "' n'appartient pas a l'etablissement de l'evenement."
                );
            }
        });

        // Vérifier capacité totale
        int totalCapacity = chosenRooms.stream()
                .mapToInt(Room::getCapacity)
                .sum();

        if (totalCapacity < event.getMaxParticipants()) {
            throw new RuntimeException(
                    "Capacite totale (" + totalCapacity +
                            ") insuffisante pour " + event.getMaxParticipants() +
                            " participants."
            );
        }

        // ── CŒUR DU COMPORTEMENT TEMPORAIRE ─────────────────────
        // EventRoom est temporaire comme EventTarget
        // Avant d'assigner les salles d'un nouvel event :
        // on vide TOUTE la table EventRoom
        // → un seul event peut avoir des salles à la fois
        eventRoomRepository.clearAll();
        eventRoomRepository.flush();

        // Sauvegarder les nouvelles lignes EventRoom
        chosenRooms.forEach(room -> {
            EventRoom eventRoom = EventRoom.builder()
                    .event(event)
                    .room(room)
                    .build();
            eventRoomRepository.save(eventRoom);
        });

        // Mettre à jour Event.location automatiquement
        // Généré depuis les noms des salles choisies
        String location = chosenRooms.stream()
                .map(Room::getName)
                .collect(Collectors.joining(", "));

        event.setLocation(location);
        eventRepository.saveAndFlush(event);

        log.info("Salles assignees a l'event {} : {}", event.getIdEvent(), location);

        return buildEventRoomResponse(event, chosenRooms);
    }

    // ═══════════════════════════════════════════════════════════
    // VOIR LES SALLES ACTUELLEMENT DANS EVENTROOM
    // ═══════════════════════════════════════════════════════════
    @Override
    public EventRoomResponseDTO getAssignedRooms(Long eventId) {

        Event event = findEventById(eventId);

        List<Room> assignedRooms = eventRoomRepository
                .findByEvent_IdEvent(eventId)
                .stream()
                .map(EventRoom::getRoom)
                .collect(Collectors.toList());

        return buildEventRoomResponse(event, assignedRooms);
    }

    // ═══════════════════════════════════════════════════════════
    // RÉASSIGNER — changer les salles du MÊME event
    // Supprime uniquement les lignes de cet event (pas clearAll)
    // car on reste sur le même event, pas un nouveau
    // ═══════════════════════════════════════════════════════════
    @Override
    @Transactional
    public EventRoomResponseDTO reassignRooms(RoomAssignRequestDTO dto) {

        Event event = findEventById(dto.getEventId());

        if (dto.getRoomIds() == null || dto.getRoomIds().isEmpty()) {
            throw new RuntimeException("Selectionnez au moins une salle.");
        }

        List<Room> chosenRooms = roomRepository.findAllById(dto.getRoomIds());

        if (chosenRooms.size() != dto.getRoomIds().size()) {
            throw new RuntimeException(
                    "Certaines salles selectionnees sont introuvables."
            );
        }

        int totalCapacity = chosenRooms.stream()
                .mapToInt(Room::getCapacity)
                .sum();

        if (totalCapacity < event.getMaxParticipants()) {
            throw new RuntimeException(
                    "Capacite totale (" + totalCapacity +
                            ") insuffisante pour " + event.getMaxParticipants() +
                            " participants."
            );
        }

        // Pour le MÊME event → supprimer seulement ses lignes
        // pas clearAll() car on ne change pas d'event
        eventRoomRepository.deleteByEvent_IdEvent(dto.getEventId());
        eventRoomRepository.flush();

        chosenRooms.forEach(room -> {
            EventRoom eventRoom = EventRoom.builder()
                    .event(event)
                    .room(room)
                    .build();
            eventRoomRepository.save(eventRoom);
        });

        String location = chosenRooms.stream()
                .map(Room::getName)
                .collect(Collectors.joining(", "));

        event.setLocation(location);
        eventRepository.saveAndFlush(event);

        log.info("Salles reassignees a l'event {} : {}", event.getIdEvent(), location);

        return buildEventRoomResponse(event, chosenRooms);
    }

    // ═══════════════════════════════════════════════════════════
    // MÉTHODES PRIVÉES
    // ═══════════════════════════════════════════════════════════

    /**
     * Construit toutes les suggestions possibles :
     * Singles + combinations de 2 + combinations de 3
     * Triées par capacité totale croissante
     */
    private List<RoomSuggestionDTO> buildSuggestions(
            List<Room> freeRooms, int maxParticipants) {

        List<RoomSuggestionDTO> suggestions = new ArrayList<>();

        // ── Singles ─────────────────────────────────────────────
        freeRooms.stream()
                .filter(r -> r.getCapacity() >= maxParticipants)
                .sorted(Comparator.comparingInt(Room::getCapacity))
                .forEach(room -> suggestions.add(
                        RoomSuggestionDTO.builder()
                                .suggestionType("SINGLE")
                                .rooms(List.of(mapRoomToSummary(room)))
                                .totalCapacity(room.getCapacity())
                                .available(true)
                                .build()
                ));

        // ── Combinations de 2 ───────────────────────────────────
        for (int i = 0; i < freeRooms.size(); i++) {
            for (int j = i + 1; j < freeRooms.size(); j++) {
                Room r1 = freeRooms.get(i);
                Room r2 = freeRooms.get(j);
                int combined = r1.getCapacity() + r2.getCapacity();

                if (combined >= maxParticipants) {
                    suggestions.add(
                            RoomSuggestionDTO.builder()
                                    .suggestionType("COMBINATION")
                                    .rooms(List.of(
                                            mapRoomToSummary(r1),
                                            mapRoomToSummary(r2)
                                    ))
                                    .totalCapacity(combined)
                                    .available(true)
                                    .build()
                    );
                }
            }
        }

        // ── Combinations de 3 ───────────────────────────────────
        for (int i = 0; i < freeRooms.size(); i++) {
            for (int j = i + 1; j < freeRooms.size(); j++) {
                for (int k = j + 1; k < freeRooms.size(); k++) {
                    Room r1 = freeRooms.get(i);
                    Room r2 = freeRooms.get(j);
                    Room r3 = freeRooms.get(k);
                    int combined = r1.getCapacity() +
                            r2.getCapacity() +
                            r3.getCapacity();

                    if (combined >= maxParticipants) {
                        suggestions.add(
                                RoomSuggestionDTO.builder()
                                        .suggestionType("COMBINATION")
                                        .rooms(List.of(
                                                mapRoomToSummary(r1),
                                                mapRoomToSummary(r2),
                                                mapRoomToSummary(r3)
                                        ))
                                        .totalCapacity(combined)
                                        .available(true)
                                        .build()
                        );
                    }
                }
            }
        }

        // Trier : le plus ajusté à maxParticipants en premier
        suggestions.sort(Comparator.comparingInt(RoomSuggestionDTO::getTotalCapacity));

        return suggestions;
    }

    /**
     * Construit les alternatives quand aucune salle n'est dispo
     * Groupe les salles par heure de libération
     * Cherche des combinations qui couvrent maxParticipants à chaque heure
     */
    private List<RoomAlternativeDTO> buildAlternatives(
            Map<Room, LocalTime> occupiedRooms,
            List<Room> freeRooms,
            int maxParticipants,
            LocalTime eventTime) {

        List<RoomAlternativeDTO> alternatives = new ArrayList<>();
        DateTimeFormatter fmt = DateTimeFormatter.ofPattern("HH:mm");

        // Heures de libération distinctes triées chronologiquement
        Set<LocalTime> freeTimes = new TreeSet<>(occupiedRooms.values());

        for (LocalTime freeTime : freeTimes) {

            // Salles disponibles à cette heure =
            // salles libres maintenant + salles qui se libèrent à ou avant freeTime
            List<Room> availableAtThisTime = new ArrayList<>(freeRooms);

            occupiedRooms.forEach((room, roomFreeTime) -> {
                if (!roomFreeTime.isAfter(freeTime)) {
                    availableAtThisTime.add(room);
                }
            });

            List<RoomSuggestionDTO> suggestions = buildSuggestions(
                    availableAtThisTime, maxParticipants
            );

            if (!suggestions.isEmpty()) {
                RoomSuggestionDTO best = suggestions.get(0);

                alternatives.add(
                        RoomAlternativeDTO.builder()
                                .rooms(best.getRooms())
                                .totalCapacity(best.getTotalCapacity())
                                .availableFrom(freeTime)
                                .message(
                                        "Ces salles seront disponibles a partir de " +
                                                freeTime.format(fmt) +
                                                ". Pensez a modifier l'heure de votre evenement."
                                )
                                .build()
                );
            }
        }

        return alternatives;
    }

    /**
     * Message conseil pour l'admin quand aucune salle n'est dispo
     */
    private String buildAdviceMessage(
            List<RoomAlternativeDTO> alternatives,
            LocalTime eventTime) {

        DateTimeFormatter fmt = DateTimeFormatter.ofPattern("HH:mm");

        if (alternatives.isEmpty()) {
            return "Aucune salle disponible pour cet evenement. " +
                    "Verifiez que des salles sont configurees pour cet etablissement.";
        }

        LocalTime earliestFreeTime = alternatives.stream()
                .map(RoomAlternativeDTO::getAvailableFrom)
                .min(LocalTime::compareTo)
                .orElse(null);

        if (earliestFreeTime != null) {
            return "Aucune salle disponible a " + eventTime.format(fmt) +
                    ". La premiere disponibilite est a " +
                    earliestFreeTime.format(fmt) +
                    ". Nous vous conseillons de modifier l'heure de l'evenement.";
        }

        return "Aucune salle disponible pour cet evenement a cette date.";
    }

    /**
     * Construit la réponse finale d'assignation
     */
    private EventRoomResponseDTO buildEventRoomResponse(
            Event event, List<Room> rooms) {

        int totalCapacity = rooms.stream()
                .mapToInt(Room::getCapacity)
                .sum();

        String location = rooms.stream()
                .map(Room::getName)
                .collect(Collectors.joining(", "));

        return EventRoomResponseDTO.builder()
                .eventId(event.getIdEvent())
                .eventTitle(event.getTitle())
                .assignedRooms(rooms.stream()
                        .map(this::mapRoomToSummary)
                        .collect(Collectors.toList()))
                .totalCapacity(totalCapacity)
                .location(location)
                .build();
    }

    /**
     * Room → RoomSummaryDTO
     */
    private RoomSummaryDTO mapRoomToSummary(Room room) {
        return RoomSummaryDTO.builder()
                .id(room.getId())
                .name(room.getName())
                .capacity(room.getCapacity())
                .floor(room.getFloor())
                .building(room.getBuilding())
                .hasProjector(room.getHasProjector())
                .hasComputers(room.getHasComputers())
                .build();
    }

    /**
     * Récupère un Event ou lance une exception claire
     */
    private Event findEventById(Long eventId) {
        return eventRepository.findById(eventId)
                .orElseThrow(() -> new RuntimeException(
                        "Evenement introuvable : " + eventId
                ));
    }
}