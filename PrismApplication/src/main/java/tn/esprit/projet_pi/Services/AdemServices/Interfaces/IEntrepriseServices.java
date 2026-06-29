package tn.esprit.projet_pi.Services.AdemServices.Interfaces;



import tn.esprit.projet_pi.Entities.AdemEntities.Entreprise;

import org.springframework.web.multipart.MultipartFile;
import java.util.List;
import java.util.Optional;

public interface IEntrepriseServices {
    List<Entreprise> retrieveAllEntreprises();
    Entreprise addEntreprise(Entreprise entreprise, MultipartFile logo, MultipartFile legalDoc);
    Entreprise updateEntreprise(Entreprise entreprise, Long idEntreprise);
    Entreprise retrieveEntreprise(Long idEntreprise);
    void deleteEntreprise(Long idEntreprise);
    Entreprise uploadFiles(Long id, MultipartFile logo, MultipartFile legalDoc);
}
