// tn/esprit/Services/Interfaces/Event/IEventTargetService.java
package tn.esprit.projet_pi.Services.SirineServices.Interfaces.Event;


import tn.esprit.projet_pi.DTO.Event.EventTargetEntity_Invitation.*;

import java.util.List;

public interface IEventTargetService {

    // ÉTAPE 1 — Ciblage + preview
    List<InvitationPreviewDTO> createTargetAndPreview(EventTargetRequestDTO dto);

    // ÉTAPE 2 — Confirmer + créer invitations + supprimer EventTarget
    void sendInvitations(InvitationSendRequestDTO dto);

    // Voir le target temporaire en attente
    EventTargetResponseDTO getTargetByEvent(Long eventId);

    // Annuler le ciblage sans envoyer
    void deleteTarget(Long eventId);

    // ── Helpers frontend pour remplir les dropdowns ────────────

    // Dropdown "département" → dépend de l'établissement déjà choisi dans Event form
    List<DepartmentSummaryDTO> getDepartmentsByEstablishment(Long establishmentId);

    // Dropdown "niveaux" → dépend du département choisi (via SchoolClass)
    // CORRIGÉ : vient de SchoolClass.level, pas de User.level
    List<String> getAvailableLevels(Long departmentId);

    // Dropdown "matières" → dépend de l'établissement (pour ciblage profs)
    List<CourseSummaryDTO> getCoursesByEstablishment(Long establishmentId);
}