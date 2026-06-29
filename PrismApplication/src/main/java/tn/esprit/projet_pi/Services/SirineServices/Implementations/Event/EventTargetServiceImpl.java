// tn/esprit/Services/Implementations/Event/EventTargetServiceImpl.java
package tn.esprit.projet_pi.Services.SirineServices.Implementations.Event;

import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;
import tn.esprit.projet_pi.DTO.Event.EventTargetEntity_Invitation.*;
import tn.esprit.projet_pi.Entities.Learning.Course;
import tn.esprit.projet_pi.Entities.MaraneEntities.*;
import tn.esprit.projet_pi.Entities.mohamedEntity.*;
import tn.esprit.projet_pi.Entities.Event.*;
import tn.esprit.projet_pi.Enums.Event.*;
import tn.esprit.projet_pi.Repositories.Event.EventTargetRepository;
import tn.esprit.projet_pi.Repositories.Event.EventRepository;
import tn.esprit.projet_pi.Repositories.Event.InvitationRepository;
import tn.esprit.projet_pi.Repositories.MaraneRepositories.UserRepository;
import tn.esprit.projet_pi.Repositories.mohamedRepository.CourseRepository;
import tn.esprit.projet_pi.Repositories.mohamedRepository.DepartmentRepository;
import tn.esprit.projet_pi.Repositories.mohamedRepository.SchoolClassRepository;
import tn.esprit.projet_pi.Services.SirineServices.Interfaces.Event.IEventTargetService;

import java.util.*;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class EventTargetServiceImpl implements IEventTargetService {

    private final EventTargetRepository eventTargetRepository;
    private final EventRepository eventRepository;
    private final DepartmentRepository departmentRepository;
    private final CourseRepository courseRepository;
    private final UserRepository userRepository;
    private final InvitationRepository invitationRepository;
    private final SchoolClassRepository schoolClassRepository; // ← NOUVEAU

    // ═══════════════════════════════════════════════════════════
    // HELPER : getDepartmentsByEstablishment
    // Dropdown "département" dans le form de ciblage
    // L'établissement est déjà connu (choisi dans le form Event)
    // ═══════════════════════════════════════════════════════════
    @Override
    @Transactional(readOnly = true)
    public List<DepartmentSummaryDTO> getDepartmentsByEstablishment(Long establishmentId) {
        return departmentRepository.findByEstablishment_Id(establishmentId)
                .stream()
                .map(dept -> DepartmentSummaryDTO.builder()
                        .id(dept.getId())
                        .name(dept.getName())
                        .code(dept.getCode())
                        .build())
                .collect(Collectors.toList());
    }

    // ═══════════════════════════════════════════════════════════
    // HELPER : getAvailableLevels
    // CORRIGÉ : les niveaux viennent de SchoolClass.level
    // filtrés par département (pas depuis User.level)
    // Dropdown "niveaux" → s'affiche APRÈS que l'admin choisit un département
    // ═══════════════════════════════════════════════════════════
    @Override
    @Transactional(readOnly = true)
    public List<String> getAvailableLevels(Long departmentId) {

        // Vérifier que le département existe
        if (!departmentRepository.existsById(departmentId)) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Department not found : " + departmentId);
        }

        // Niveaux distincts depuis SchoolClass liées à ce département
        // SchoolClass → Department (ManyToOne)
        // On prend uniquement les classes actives
        List<String> levels = schoolClassRepository
                .findDistinctLevelsByDepartment(departmentId);

        if (levels.isEmpty()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                    "No levels found for this department. " +
                            "Please check that active classes exist."
            );
        }

        return levels;
    }

    // ═══════════════════════════════════════════════════════════
    // HELPER : getCoursesByEstablishment
    // Dropdown "matières" pour le ciblage des professeurs
    // Seules les matières de l'établissement de l'event s'affichent
    // ═══════════════════════════════════════════════════════════
    @Override
    @Transactional(readOnly = true)
    public List<CourseSummaryDTO> getCoursesByEstablishment(Long establishmentId) {
        return courseRepository.findByEstablishment_Id(establishmentId)
                .stream()
                .map(course -> CourseSummaryDTO.builder()
                        .id(course.getId())
                        .name(course.getName())
                        .code(course.getCode())
                        .build())
                .collect(Collectors.toList());
    }

    // ═══════════════════════════════════════════════════════════
    // ÉTAPE 1 : createTargetAndPreview
    //
    // Flow étudiant :
    //   establishment (déjà dans Event) → department → levels (de SchoolClass)
    //   → trouver Users où establishmentName + departmentName + level IN levels
    //
    // Flow professeur :
    //   establishment (déjà dans Event) → courses → TeacherCourse → teachers
    //
    // Les deux peuvent être combinés en une seule soumission
    // Résultat dédupliqué avec LinkedHashMap
    // Preview retournée avec les vraies infos de l'event (date/lieu/lien)
    // ═══════════════════════════════════════════════════════════
    @Override
    @Transactional
    public List<InvitationPreviewDTO> createTargetAndPreview(EventTargetRequestDTO dto) {

        // 1. Récupérer l'événement
        Event event = eventRepository.findById(dto.getEventId())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND,
                        "ERR_EVENT_NOT_FOUND: Event not found with ID " + dto.getEventId()
                ));

        // 2. Seuls les events TARGETED ont un ciblage
        if (event.getVisibility() != EventVisibility.TARGETED) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                    "ERR_NOT_TARGETED: This event has visibility " + event.getVisibility() + " — Targeting is only allowed for TARGETED events."
            );
        }

        // 3. Valider qu'au moins un critère est fourni
        boolean hasStudentCriteria = dto.getDepartmentId() != null
                && dto.getLevels() != null
                && !dto.getLevels().isEmpty();

        boolean hasTeacherCriteria = dto.getCourseIds() != null
                && !dto.getCourseIds().isEmpty();

        if (!hasStudentCriteria && !hasTeacherCriteria) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                    "ERR_NO_CRITERIA: No targeting criteria provided (students or professors)."
            );
        }

        // 4. Remplacer l'ancien target si l'admin refait le ciblage
        // On utilise l'orphanRemoval de la collection targets dans Event
        try {
            if (!event.getTargets().isEmpty()) {
                event.getTargets().clear();
                eventRepository.saveAndFlush(event);
            }
        } catch (Exception e) {
            throw new ResponseStatusException(HttpStatus.INTERNAL_SERVER_ERROR,
                    "ERR_CLEARING_TARGETS: Error while deleting the previous targeting : " + e.getMessage());
        }

        // 5. Construire le nouvel EventTarget
        EventTarget target = new EventTarget();
        target.setEvent(event);

        // Map pour dédupliquer : clé = userId, valeur = preview
        // LinkedHashMap conserve l'ordre : étudiants d'abord, profs ensuite
        Map<Long, InvitationPreviewDTO> previewMap = new LinkedHashMap<>();

// ─── RÉSOLUTION DES ÉTUDIANTS ──────────────────────────────
// AVANT : on passait establishment.getName() + department.getName()
// APRÈS : on passe establishment.getId() + department.getId()
// car User a maintenant des FK réelles vers ces entités
        if (hasStudentCriteria) {

            Department department = departmentRepository.findById(dto.getDepartmentId())
                    .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND,
                            "ERR_DEPT_NOT_FOUND: Department not found with ID " + dto.getDepartmentId()
                    ));

            // Vérifier que le département appartient à l'établissement de l'event
            if (!department.getEstablishment().getId()
                    .equals(event.getEstablishment().getId())) {
                throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                        "ERR_ESTABLISHMENT_MISMATCH: The department '" + department.getName() +
                                "' belongs to establishment ID " + department.getEstablishment().getId() +
                                ", but the event belongs to establishment ID " + event.getEstablishment().getId()
                );
            }

            // Vérifier que les niveaux choisis existent dans SchoolClass
            List<String> validLevels = schoolClassRepository
                    .findDistinctLevelsByDepartment(dto.getDepartmentId());

            List<String> invalidLevels = dto.getLevels().stream()
                    .filter(l -> !validLevels.contains(l))
                    .collect(Collectors.toList());

            if (!invalidLevels.isEmpty()) {
                throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                        "Invalid levels for this department: " + invalidLevels
                );
            }

            target.setDepartment(department);
            target.setLevels(dto.getLevels());

            // CHANGEMENT ICI : IDs au lieu des noms
            List<User> students = userRepository.findStudentsByTarget(
                    event.getEstablishment().getId(),   // ← ID (était getName())
                    department.getId(),                  // ← ID (était getName())
                    dto.getLevels()
            );

            students.forEach(student -> previewMap.put(
                    student.getId(),
                    buildPreview(student, "STUDENT", dto.getRoleInEvent(), event)
            ));
        }

        // ── RÉSOLUTION PROFESSEURS ──────────────────────────────
        // Chemin : establishment → courses → TeacherCourse → teachers
        if (hasTeacherCriteria) {

            List<Course> courses = courseRepository.findAllById(dto.getCourseIds());

            // Vérifier que chaque matière appartient à l'établissement de l'event
            courses.forEach(course -> {
                if (!course.getEstablishment().getId()
                        .equals(event.getEstablishment().getId())) {
                    throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                            "ERR_COURSE_MISMATCH: The subject '" + course.getName() +
                                    "' belongs to establishment ID " + course.getEstablishment().getId() +
                                    ", but the event belongs to establishment ID " + event.getEstablishment().getId()
                    );
                }
            });

            target.setCourses(courses);

            // Pour chaque matière → trouver ses profs via TeacherCourse
            // putIfAbsent : un prof qui enseigne plusieurs matières ciblées
            // n'apparaît qu'une seule fois dans la preview
            courses.forEach(course -> {
                List<User> teachers = userRepository.findTeachersByCourseAndEstablishment(
                        course.getId(),
                        event.getEstablishment().getId()
                );
                teachers.forEach(teacher -> previewMap.putIfAbsent(
                        teacher.getId(),
                        buildPreview(teacher, "TEACHER", dto.getRoleInEvent(), event)
                ));
            });
        }

        // 6. Sauvegarder le target temporairement
        // On l'ajoute à la collection de l'event pour maintenir la cohérence
        event.getTargets().add(target);
        eventRepository.saveAndFlush(event);

        // 7. Retourner la preview (étudiants + profs, dédupliqués)
        return new ArrayList<>(previewMap.values());
    }

    // ═══════════════════════════════════════════════════════════
    // ÉTAPE 2 : sendInvitations
    // L'admin a reviewé la preview, exclu certains, modifié des rôles
    // On crée une Invitation par personne dans la liste finale
    // On supprime EventTarget après — il n'a plus de raison d'exister
    // ═══════════════════════════════════════════════════════════
    @Override
    @Transactional
    public void sendInvitations(InvitationSendRequestDTO dto) {

        Event event = eventRepository.findById(dto.getEventId())
                .orElseThrow(() -> new RuntimeException(
                        "Event not found: " + dto.getEventId()
                ));

        // Vérifier que /preview a bien été fait avant /send
        if (eventTargetRepository.findByEvent_IdEvent(dto.getEventId()).isEmpty()) {
            throw new RuntimeException(
                    "No pending targeting. Please create POST /preview."
            );
        }

        for (InvitationItemDTO item : dto.getInvitations()) {

            // Skip si cet utilisateur a déjà une invitation pour cet event
            if (invitationRepository.existsByEvent_IdEventAndUser_Id(
                    dto.getEventId(), item.getUserId())) {
                continue;
            }

            InvitationRole role = InvitationRole.valueOf(item.getRoleInEvent());

            // Vérifier limite maxParticipants
            if (role == InvitationRole.PARTICIPANT) {
                int accepted = invitationRepository
                        .countByEvent_IdEventAndRoleInEventAndStatus(
                                dto.getEventId(),
                                InvitationRole.PARTICIPANT,
                                InvitationStatus.ACCEPTED
                        );
                if (accepted >= event.getMaxParticipants()) {
                    throw new RuntimeException(
                            "Participant limit reached (" +
                                    event.getMaxParticipants() + ")."
                    );
                }
            }

            // Vérifier limite maxHosts
            if (role == InvitationRole.HOST) {
                int accepted = invitationRepository
                        .countByEvent_IdEventAndRoleInEventAndStatus(
                                dto.getEventId(),
                                InvitationRole.HOST,
                                InvitationStatus.ACCEPTED
                        );
                if (accepted >= event.getMaxHosts()) {
                    throw new RuntimeException(
                            "Host limit reached(" +
                                    event.getMaxHosts() + ")."
                    );
                }
            }

            User user = userRepository.findById(item.getUserId())
                    .orElseThrow(() -> new RuntimeException(
                            "User not found: " + item.getUserId()
                    ));

            // Créer l'invitation individuelle avec :
            // - le rôle final (peut avoir été modifié par l'admin dans la preview)
            // - la description personnalisée (contient date/lieu/lien de l'event)
            Invitation invitation = Invitation.builder()
                    .event(event)
                    .user(user)
                    .roleInEvent(role)
                    .status(InvitationStatus.PENDING)
                    .description(item.getDescription())
                    .build();

            invitationRepository.saveAndFlush(invitation);
        }

        // Supprimer EventTarget — les Invitation sont la source de vérité
        eventTargetRepository.deleteByEvent_IdEvent(dto.getEventId());
    }

    // ═══════════════════════════════════════════════════════════
    // getTargetByEvent — voir le ciblage temporaire en attente
    // ═══════════════════════════════════════════════════════════
    @Override
    @Transactional(readOnly = true)
    public EventTargetResponseDTO getTargetByEvent(Long eventId) {

        EventTarget target = eventTargetRepository.findByEvent_IdEvent(eventId).orElse(null);
        if (target == null) {
            return null;
        }

        // Compter les étudiants matchés — même changement
        int studentsMatched = 0;
        if (target.getDepartment() != null
                && target.getLevels() != null
                && !target.getLevels().isEmpty()) {

            // AVANT : target.getEvent().getEstablishment().getName()
            // APRÈS : target.getEvent().getEstablishment().getId()
            studentsMatched = userRepository.findStudentsByTarget(
                    target.getEvent().getEstablishment().getId(),  // ← ID
                    target.getDepartment().getId(),                 // ← ID
                    target.getLevels()
            ).size();
        }

        // Compter les profs matchés (dédupliqués)
        int teachersMatched = 0;
        List<String> courseNames = new ArrayList<>();

        if (target.getCourses() != null && !target.getCourses().isEmpty()) {
            Set<Long> uniqueTeacherIds = new HashSet<>();
            for (Course course : target.getCourses()) {
                courseNames.add(course.getName());
                userRepository.findTeachersByCourseAndEstablishment(
                        course.getId(),
                        target.getEvent().getEstablishment().getId()
                ).forEach(t -> uniqueTeacherIds.add(t.getId()));
            }
            teachersMatched = uniqueTeacherIds.size();
        }

        List<Long> courseIds = new ArrayList<>();
        if (target.getCourses() != null) {
            for (Course c : target.getCourses()) {
                courseIds.add(c.getId());
            }
        }

        return EventTargetResponseDTO.builder()
                .idTarget(target.getIdTarget())
                .eventTitle(target.getEvent().getTitle())
                .departmentId(target.getDepartment() != null
                        ? target.getDepartment().getId() : null)
                .departmentName(target.getDepartment() != null
                        ? target.getDepartment().getName() : null)
                .levels(target.getLevels())
                .courseIds(courseIds)
                .courseNames(courseNames)
                .totalStudentsMatched(studentsMatched)
                .totalTeachersMatched(teachersMatched)
                .totalMatched(studentsMatched + teachersMatched)
                .build();
    }

    // ═══════════════════════════════════════════════════════════
    // deleteTarget — annuler le ciblage sans envoyer
    // ═══════════════════════════════════════════════════════════
    @Override
    @Transactional
    public void deleteTarget(Long eventId) {
        EventTarget target = eventTargetRepository.findByEvent_IdEvent(eventId)
                .orElseThrow(() -> new RuntimeException(
                        "No pending targeting for the event : " + eventId
                ));
        eventTargetRepository.delete(target);
    }

    // ═══════════════════════════════════════════════════════════
    // MÉTHODE PRIVÉE : buildPreview
    // Construit un InvitationPreviewDTO avec les vraies infos de l'event
    // Appelée pour chaque étudiant et chaque prof résolu
    // ═══════════════════════════════════════════════════════════
    private InvitationPreviewDTO buildPreview(
            User user,
            String userType,
            String roleInEvent,
            Event event) {

        // Construire le message de description avec les vraies infos de l'event
        // L'admin peut modifier ce message individuellement avant l'envoi
        String description = buildDescription(event);

        return InvitationPreviewDTO.builder()
                .userId(user.getId())
                .userFullName(user.getPrenom() + " " + user.getNom())
                .userEmail(user.getEmail())
                .userType(userType)
                .roleInEvent(roleInEvent)
                .eventDate(event.getEventDate())
                .location(event.getLocation())           // null si ONLINE
                .meetingLink(event.getMeetingLink())      // null si ONSITE
                .description(description)
                .included(true) // inclus par défaut — l'admin peut exclure
                .build();
    }

    // ═══════════════════════════════════════════════════════════
    // MÉTHODE PRIVÉE : buildDescription
    // Génère le message d'invitation avec les infos réelles de l'event
    // ═══════════════════════════════════════════════════════════
    private String buildDescription(Event event) {

        StringBuilder sb = new StringBuilder();
        sb.append("You are invited to the event : ")
                .append(event.getTitle())
                .append("\nDate : ")
                .append(event.getEventDate());

        // Ajouter lieu ou lien selon le type
        if (event.getLocation() != null && !event.getLocation().isBlank()) {
            sb.append("\nLink : ").append(event.getLocation());
        }
        if (event.getMeetingLink() != null && !event.getMeetingLink().isBlank()) {
            sb.append("\nLink : ").append(event.getMeetingLink());
        }

        return sb.toString();
    }
}