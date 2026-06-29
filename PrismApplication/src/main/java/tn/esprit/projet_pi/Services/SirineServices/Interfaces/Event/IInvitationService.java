// tn/esprit/Services/Interfaces/Event/IInvitationService.java
package tn.esprit.projet_pi.Services.SirineServices.Interfaces.Event;


import tn.esprit.projet_pi.DTO.Event.InvitationRespond_rej_acc.*;

import java.util.List;

public interface IInvitationService {

    // User répond à son invitation (ACCEPTED ou REJECTED)
    // Vérifie les limites + déclenche auto-publish si conditions atteintes
    InvitationResponseDTO respondToInvitation(InvitationResponseRequestDTO dto);

    // User voit toutes ses invitations (PENDING + ACCEPTED + REJECTED)
    List<InvitationResponseDTO> getMyInvitations(Long userId);

    // Admin voit toutes les invitations d'un event
    List<InvitationResponseDTO> getInvitationsByEvent(Long eventId);

    // Voir une invitation précise par ID (avec vérification de userId)
    InvitationResponseDTO getInvitationById(Long invitationId, Long userId);

    // Envoi groupé d'invitations pour des hôtes
    void bulkInviteHosts(Long eventId, List<HostInvitationEntry> invitations);
}