package tn.esprit.projet_pi.Services.AdemServices.Implementations;

import lombok.RequiredArgsConstructor;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;
import tn.esprit.projet_pi.Entities.AdemEntities.Entreprise;
import tn.esprit.projet_pi.Enums.MaraneEnums.UserStatut;
import tn.esprit.projet_pi.Repositories.AdemRepositories.EntrepriseRepository;
import tn.esprit.projet_pi.Services.AdemServices.Interfaces.IEntrepriseServices;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

@RequiredArgsConstructor
@Service
public class EntrepriseServicesImpl implements IEntrepriseServices {
    private final PasswordEncoder passwordEncoder; // si vous encodez le mdp
    private final EntrepriseRepository entrepriseRepository;

    @Value("${app.upload.dir:uploads}")
    private String uploadDir;

    public Optional<Entreprise> findByEmail(String email) {
        return entrepriseRepository.findByEmailE(email);
    }

    @Override
    public List<Entreprise> retrieveAllEntreprises() {
        return entrepriseRepository.findAll();
    }

    @Override
    public Entreprise addEntreprise(Entreprise entreprise, MultipartFile logo, MultipartFile legalDoc) {
        if (entreprise.getMdp() != null) {
            entreprise.setMdp(passwordEncoder.encode(entreprise.getMdp()));
        }

        try {
            if (logo != null && !logo.isEmpty()) {
                entreprise.setLogoPath("http://localhost:8081/uploads/" + storeFile(logo, "logos"));
            }
            if (legalDoc != null && !legalDoc.isEmpty()) {
                entreprise.setLegalDocPath("http://localhost:8081/uploads/" + storeFile(legalDoc, "legal_docs"));
            }
        } catch (IOException e) {
            throw new RuntimeException("File upload failed", e);
        }

        return entrepriseRepository.save(entreprise);
    }

    @Override
    public Entreprise updateEntreprise(Entreprise entreprise, Long idEntreprise) {
        entreprise.setIdEntreprise(idEntreprise);
        return entrepriseRepository.save(entreprise);
    }

    @Override
    public Entreprise retrieveEntreprise(Long idEntreprise) {
        return entrepriseRepository.findById(idEntreprise).orElse(null);
    }

    @Override
    public void deleteEntreprise(Long idEntreprise) {
        entrepriseRepository.deleteById(idEntreprise);
    }

    @Override
    public Entreprise uploadFiles(Long id, MultipartFile logo, MultipartFile legalDoc) {
        return entrepriseRepository.findById(id).map(e -> {
            try {
                if (logo != null && !logo.isEmpty()) {
                    e.setLogoPath("http://localhost:8081/uploads/" + storeFile(logo, "logos"));
                }
                if (legalDoc != null && !legalDoc.isEmpty()) {
                    e.setLegalDocPath("http://localhost:8081/uploads/" + storeFile(legalDoc, "legal_docs"));
                }
                return entrepriseRepository.save(e);
            } catch (IOException ex) {
                throw new RuntimeException("File upload failed", ex);
            }
        }).orElseThrow(() -> new RuntimeException("Entreprise not found"));
    }

    private String storeFile(MultipartFile file, String folder) throws IOException {
        Path path = Paths.get(uploadDir + "/" + folder);
        Files.createDirectories(path);
        String filename = UUID.randomUUID() + "_" + file.getOriginalFilename();
        Path target = path.resolve(filename);
        Files.write(target, file.getBytes());
        return folder + "/" + filename;
    }

    // ✅ Inscription publique → statut PENDING
    public Entreprise inscrire(Entreprise entreprise) {
        if (entrepriseRepository.existsByEmailE(entreprise.getEmailE())) {
            throw new RuntimeException("Email déjà utilisé !");
        }
        entreprise.setStatut(UserStatut.PENDING);
        entreprise.setMdp(passwordEncoder.encode(entreprise.getMdp()));
        return entrepriseRepository.save(entreprise);
    }

    // ✅ Admin : lister les demandes en attente
    public List<Entreprise> getPending() {
        return entrepriseRepository.findByStatut(UserStatut.PENDING);
    }

    // ✅ Admin : approuver → ACTIVE
    public Entreprise approuver(Long id) {
        Entreprise e = findById(id);
        e.setStatut(UserStatut.ACTIVE);
        return entrepriseRepository.save(e);
    }

    // ✅ Admin : rejeter → BLOCKED
    public Entreprise rejeter(Long id) {
        Entreprise e = findById(id);
        e.setStatut(UserStatut.BLOCKED);
        return entrepriseRepository.save(e);
    }

    // ✅ Admin : lister toutes les entreprises actives
    public List<Entreprise> getActives() {
        return entrepriseRepository.findByStatut(UserStatut.ACTIVE);
    }

    // ✅ Admin : lister toutes les entreprises
    public List<Entreprise> getAll() {
        return entrepriseRepository.findAll();
    }

    private Entreprise findById(Long id) {
        return entrepriseRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Entreprise introuvable avec id: " + id));
    }
}
