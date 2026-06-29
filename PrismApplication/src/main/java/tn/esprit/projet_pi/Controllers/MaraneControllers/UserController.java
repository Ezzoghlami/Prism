package tn.esprit.projet_pi.Controllers.MaraneControllers;

import lombok.AllArgsConstructor;
import jakarta.transaction.Transactional;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;
import tn.esprit.projet_pi.DTO.AdemDTO.FormulaireEncadrantDTO;
import tn.esprit.projet_pi.DTO.AdemDTO.ProfDemandeDTO;
import tn.esprit.projet_pi.DTO.MaraneDto.UserResponseDTO;
import tn.esprit.projet_pi.Entities.AdemEntities.CandidatureStage;
import tn.esprit.projet_pi.Entities.AdemEntities.DemandeEncadrement;
import tn.esprit.projet_pi.Entities.MaraneEntities.User;
import tn.esprit.projet_pi.Enums.AdemEnums.StatusS;
import tn.esprit.projet_pi.Enums.MaraneEnums.Gender;
import tn.esprit.projet_pi.Enums.MaraneEnums.Role;
import tn.esprit.projet_pi.Enums.MaraneEnums.UserStatut;
import tn.esprit.projet_pi.Repositories.AdemRepositories.CandidatureStageRepository;
import tn.esprit.projet_pi.Repositories.AdemRepositories.DemandeEncadrementRepository;
import tn.esprit.projet_pi.Repositories.AdemRepositories.EntrepriseRepository;
import tn.esprit.projet_pi.Repositories.AdemRepositories.LoginHistoryRepository;
import tn.esprit.projet_pi.Repositories.MaraneRepositories.UserRepository;
import tn.esprit.projet_pi.Services.MaraneServices.Interfaces.IUserServices;

import java.time.LocalDate;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

@RestController
@RequestMapping("/api/users")
@CrossOrigin("*")
@AllArgsConstructor
public class UserController {

    @Autowired
    private IUserServices userService;

    private final UserRepository userRepository;
    private final DemandeEncadrementRepository demandeRepository;
    private final CandidatureStageRepository candidatureStageRepository;
    private final EntrepriseRepository entrepriseRepository;
    private final LoginHistoryRepository loginHistoryRepository;

    // ================= GET =================
    @GetMapping
    public List<User> getAll() {
        return userService.getAllUsers();
    }

    @GetMapping("/teachers")
    public List<User> getTeachers() {
        return userService.getAllUsers().stream()
                .filter(u -> u.getRole() == Role.ENSEIGNANT)
                .toList();
    }

    @GetMapping("/pending")
    public List<User> getPending() {
        return userService.getUsersByStatut(UserStatut.PENDING);
    }

    @GetMapping("/{id}")

    public ResponseEntity<UserResponseDTO> getById(@PathVariable Long id) {

        User u = userService.getUserById(id)

                .orElseThrow(() -> new RuntimeException("User not found"));


        UserResponseDTO dto = UserResponseDTO.builder()
                .id(u.getId())
                .prenom(u.getPrenom())
                .nom(u.getNom())
                .email(u.getEmail())
                .cin(u.getCin())
                .phoneNumber(u.getPhoneNumber())
                .address(u.getAddress())
                .dateNaissance(u.getDateNaissance() != null
                        ? u.getDateNaissance().toString() : null)
               .genre(u.getGenre() != null ? u.getGenre().name() : null)
              .photo(u.getPhoto())
                .matricule(u.getMatricule())
                .role(u.getRole() != null ? u.getRole().name() : null)
                .statut(u.getStatut() != null ? u.getStatut().name() : null)
                // relations
                .establishmentId(u.getEstablishment() != null
                        ? u.getEstablishment().getId() : null)
                .establishmentName(u.getEstablishment() != null
                        ? u.getEstablishment().getName() : null)
                .departmentId(u.getDepartment() != null
                        ? u.getDepartment().getId() : null)
                .departmentName(u.getDepartment() != null
                        ? u.getDepartment().getName() : null)
                .gradeId(u.getGrade() != null ? u.getGrade().getId() : null)
                .gradeName(u.getGrade() != null ? u.getGrade().getName() : null)
                // rôle-spécifiques
                .poste(u.getPoste())

                .gradeEtablissement(u.getGradeEtablissement())

                .diplome(u.getDiplome())

                .level(u.getLevel())

                .service(u.getService())

                .datePrisePoste(u.getDatePrisePoste() != null

                        ? u.getDatePrisePoste().toString() : null)

                .cvPath(u.getCvPath())

                .diplomaPath(u.getDiplomaPath())

                .build();
        return ResponseEntity.ok(dto);

    }
    // ================= APPROVE / REJECT =================
    @PostMapping("/{id}/approve")
    public ResponseEntity<?> approve(@PathVariable Long id) {
        try {
            return ResponseEntity.ok(userService.approveUser(id));
        } catch (RuntimeException e) {
            return ResponseEntity.badRequest().body(Map.of("error", e.getMessage()));
        }
    }

    @PostMapping("/{id}/reject")
    public ResponseEntity<?> reject(@PathVariable Long id) {
        try {
            return ResponseEntity.ok(userService.rejectUser(id));
        } catch (RuntimeException e) {
            return ResponseEntity.badRequest().body(Map.of("error", e.getMessage()));
        }
    }

    // ================= CREATE (multipart) =================
    @PostMapping(consumes = "multipart/form-data")
    public ResponseEntity<?> create(
            @RequestParam("prenom") String prenom,
            @RequestParam("nom") String nom,
            @RequestParam("email") String email,
            @RequestParam(value = "cin", required = false) String cin,
            @RequestParam(value = "password", required = false) String password,
            @RequestParam(value = "role", defaultValue = "ETUDIANT") String role,
            @RequestParam(value = "statut", defaultValue = "ACTIVE") String statut,
            @RequestParam(value = "genre", required = false) String genre,
            @RequestParam(value = "dateNaissance", required = false) String dateNaissance,
            @RequestParam(value = "address", required = false) String address,
            @RequestParam(value = "establishmentId", required = false) Long establishmentId,
            @RequestParam(value = "departmentId", required = false) Long departmentId,
            @RequestParam(value = "gradeId", required = false) Long gradeId,
            @RequestParam(value = "diplome", required = false) String diplome,
            @RequestParam(value = "poste", required = false) String poste,
            @RequestParam(value = "gradeEtablissement", required = false) String gradeEtablissement,
            @RequestPart(value = "photo", required = false) MultipartFile photo,
            @RequestPart(value = "cv", required = false) MultipartFile cv,
            @RequestPart(value = "diploma", required = false) MultipartFile diploma,
            @RequestParam(value = "phoneNumber", required = false) String phoneNumber,
            @RequestParam(value = "service", required = false) String service,
            @RequestParam(value = "datePrisePoste", required = false) String datePrisePoste
    ) {
        try {
            User user = new User();
            user.setPrenom(prenom);
            user.setNom(nom);
            user.setEmail(email);
            user.setCin(cin);
            user.setPassword(password);
            user.setRole(Role.valueOf(role));
            user.setStatut(UserStatut.valueOf(statut));;
            user.setPhoneNumber(phoneNumber);

            if (genre != null) user.setGenre(Gender.valueOf(genre));
            if (dateNaissance != null && !dateNaissance.isEmpty())
                user.setDateNaissance(LocalDate.parse(dateNaissance));
            if (address != null) user.setAddress(address);
            if (diplome != null) user.setDiplome(diplome);
            if (poste != null) user.setPoste(poste);
            if (gradeEtablissement != null) user.setGradeEtablissement(gradeEtablissement);

            if (phoneNumber != null)
                user.setPhoneNumber(phoneNumber);
            LocalDate parsedDate = (datePrisePoste != null && !datePrisePoste.isEmpty())
                    ? LocalDate.parse(datePrisePoste)
                    : null;
            return ResponseEntity.ok(userService.addUser (
                            user,
                            establishmentId,
                            departmentId,
                            gradeId,
                            photo,
                            cv,
                            diploma,
                            service,
                            parsedDate
                    )
            );
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(Map.of("error", e.getMessage()));
        }
    }

    // ================= UPDATE (JSON) =================
    @PutMapping("/{id}")
    public ResponseEntity<?> update(@PathVariable Long id, @RequestBody User user) {
        try {
            return ResponseEntity.ok(userService.updateUser(id, user));
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(Map.of("error", e.getMessage()));
        }
    }

    // ================= UPLOAD FILES =================
    @PostMapping(value = "/{id}/files", consumes = "multipart/form-data")
    public ResponseEntity<?> uploadFiles(
            @PathVariable Long id,
            @RequestPart(value = "photo", required = false) MultipartFile photo,
            @RequestPart(value = "cv", required = false) MultipartFile cv,
            @RequestPart(value = "diploma", required = false) MultipartFile diploma
    ) {
        try {
            return ResponseEntity.ok(userService.uploadFiles(id, photo, cv, diploma));
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(Map.of("error", e.getMessage()));
        }
    }

    // ================= DELETE (SOFT) =================
    @DeleteMapping("/{id}")
    public ResponseEntity<Void> delete(@PathVariable Long id) {
        userService.deleteUser(id);
        return ResponseEntity.noContent().build();
    }

    // ================= TRASH MANAGEMENT =================

    @GetMapping("/trash")
    public List<User> getTrash() {
        return userService.getDeletedUsers();
    }

    @PutMapping("/{id}/restore")
    public ResponseEntity<User> restore(@PathVariable Long id) {
        return ResponseEntity.ok(userService.restoreUser(id));
    }

    @DeleteMapping("/{id}/permanent")
    public ResponseEntity<Void> deletePermanently(@PathVariable Long id) {
        userService.deletePermanently(id);
        return ResponseEntity.noContent().build();
    }

    @DeleteMapping("/trash/empty")
    public ResponseEntity<Void> emptyTrash() {
        userService.emptyTrash();
        return ResponseEntity.noContent().build();
    }

    // ================= GET STUDENTS BY ESTABLISHMENT =================
    @GetMapping("/establishments/{establishmentId}/students")
    public List<User> getStudentsByEstablishment(@PathVariable Long establishmentId) {
        return userService.getStudentsByEstablishment(establishmentId);
    }

    // ================= GET TEACHERS BY ESTABLISHMENT =================
    @GetMapping("/establishments/{establishmentId}/teachers")
    public List<User> getTeachersByEstablishment(@PathVariable Long establishmentId) {
        return userService.getTeachersByEstablishment(establishmentId);
    }

    // ================= MIGRATION: backfill missing level values =================
    @PostMapping("/fix-levels")
    public ResponseEntity<?> fixLevels() {
        int count = userService.fixMissingLevels();
        return ResponseEntity.ok(Map.of("fixed", count, "message", count + " utilisateurs mis à jour avec leur level."));
    }
    // ================= STATS FOR DASHBOARD =================

    @GetMapping("/stats")
    public ResponseEntity<Map<String, Object>> getStats() {
        List<User> all = userService.getAllUsers();

        long totalUsers    = all.size();
        long totalStudents = all.stream().filter(u -> u.getRole() == Role.ETUDIANT).count();
        long totalTeachers = all.stream().filter(u -> u.getRole() == Role.ENSEIGNANT).count();
        long totalAdmins   = all.stream().filter(u -> u.getRole() == Role.ADMIN).count();
        long pending       = all.stream().filter(u -> u.getStatut() == UserStatut.PENDING).count();
        long active        = all.stream().filter(u -> u.getStatut() == UserStatut.ACTIVE).count();
        long blocked       = all.stream().filter(u -> u.getStatut() == UserStatut.BLOCKED).count();

        return ResponseEntity.ok(Map.of(
                "totalUsers",    totalUsers,
                "totalStudents", totalStudents,
                "totalTeachers", totalTeachers,
                "totalAdmins",   totalAdmins,
                "pending",       pending,
                "active",        active,
                "blocked",       blocked
        ));
    }

    @GetMapping("/registrations-per-day")
    public ResponseEntity<List<Map<String, Object>>> getRegistrationsPerDay() {
        List<User> all = userService.getAllUsers();

        Map<LocalDate, Long> perDay = all.stream()
                .filter(u -> u.getDateCreation() != null)
                .collect(java.util.stream.Collectors.groupingBy(
                        u -> u.getDateCreation().toLocalDate(),
                        java.util.stream.Collectors.counting()
                ));

        List<Map<String, Object>> result = perDay.entrySet().stream()
                .sorted(Map.Entry.comparingByKey())
                .map(e -> Map.<String, Object>of("date", e.getKey().toString(), "count", e.getValue()))
                .collect(java.util.stream.Collectors.toList());

        return ResponseEntity.ok(result);
    }

    @GetMapping("/pending/by-establishment/{establishmentId}")
    public ResponseEntity<List<User>> getPendingByEstablishment(@PathVariable Long establishmentId) {
        return ResponseEntity.ok(userService.getPendingByEstablishment(establishmentId));
    }

//adem

    @GetMapping("/profs/all")
    public List<java.util.Map<String, Object>> getAllProfs() {
        return userRepository.findByRole(Role.ENSEIGNANT)
                .stream()
                .filter(u -> u.getStatut() == UserStatut.ACTIVE)
                .map(u -> {
                    java.util.Map<String, Object> dto = new java.util.HashMap<>();
                    dto.put("id", u.getId());
                    dto.put("nom", u.getNom());
                    dto.put("prenom", u.getPrenom());
                    dto.put("email", u.getEmail());
                    dto.put("telephone", u.getPhoneNumber());
                    dto.put("role", u.getRole() != null ? u.getRole().name() : null);
                    // Add other needed fields for Profs, but avoiding objects
                    return dto;
                })
                .collect(Collectors.toList());
    }

    @PostMapping("/demande")
    public ResponseEntity<?> submitDemandes(@RequestBody FormulaireEncadrantDTO dto) {
        try {
            User etu = userRepository.findById(dto.getIdEtudiant()).orElse(null);
            CandidatureStage candidature = candidatureStageRepository.findById(dto.getIdCandidature()).orElse(null);

            if (etu == null) {
                return ResponseEntity.badRequest().body(Map.of("error", "Étudiant introuvable (ID: " + dto.getIdEtudiant() + ")"));
            }
            if (candidature == null) {
                return ResponseEntity.badRequest().body(Map.of("error", "Candidature de stage introuvable (ID: " + dto.getIdCandidature() + ")"));
            }

            if (dto.getEnseignantsChoisis() == null || dto.getEnseignantsChoisis().isEmpty()) {
                return ResponseEntity.badRequest().body(Map.of("error", "Veuillez sélectionner au moins un enseignant."));
            }

            for (Long profId : dto.getEnseignantsChoisis()) {
                userRepository.findById(profId).ifPresent(prof -> {
                    DemandeEncadrement demande = new DemandeEncadrement();
                    demande.setEtudiant(etu);
                    demande.setProf(prof);
                    demande.setCandidatureStage(candidature);
                    demande.setTitreProjet(dto.getTitreProjet());
                    demande.setEmailE(dto.getEmail());
                    demande.setTelephoneE(dto.getTelephone());
                    demande.setDescriptionProjet(dto.getDescriptionProjet());
                    demande.setCvFileStr(dto.getCv());
                    demande.setStatus(StatusS.EN_ATTENTE);
                    demandeRepository.save(demande);
                });
            }

            candidature.setStatusProf(StatusS.EN_ATTENTE);
            candidatureStageRepository.save(candidature);

            return ResponseEntity.ok().build();
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(Map.of("error", "Erreur lors de l'enregistrement : " + e.getMessage()));
        }
    }

    @GetMapping("/demandes/{profId}")
    public List<ProfDemandeDTO> getAllDemandes(@PathVariable Long profId) {
        return demandeRepository.findByProfId(profId).stream()
                .map(this::mapToDTO)
                .collect(Collectors.toList());
    }

    @GetMapping("/demande-detail/{id}")
    public ResponseEntity<ProfDemandeDTO> getDemandeDetail(@PathVariable Long id) {
        try {
            return demandeRepository.findDetailById(id)
                    .map(c -> ResponseEntity.ok(this.mapToDTO(c)))
                    .orElse(ResponseEntity.notFound().build());
        } catch (Exception e) {
            System.err.println("Error while loading demande detail id=" + id + ": " + e.getMessage());
            e.printStackTrace();
            return ResponseEntity.internalServerError().build();
        }
    }

    @PutMapping("/demandes/{id}/accepter")
    @Transactional
    public ResponseEntity<?> accepterDemande(@PathVariable Long id) {
        try {
            return demandeRepository.findById(id).map(demande -> {
                demande.setStatus(StatusS.ACCEPTEE);
                demandeRepository.save(demande);

                CandidatureStage candidature = demande.getCandidatureStage();
                if (candidature != null) {
                    candidature.setStatusProf(StatusS.ACCEPTEE);
                    candidatureStageRepository.save(candidature);

                    Long candidatureId = candidature.getIdCanS();
                    if (candidatureId != null) {
                        try {
                            demandeRepository.deleteOtherDemandesForSameCandidature(candidatureId, id);
                        } catch (Exception deleteEx) {
                            // Keep acceptance successful even if cleanup fails.
                            System.err.println("Accepted demande id=" + id + " but failed to cleanup sibling demandes: " + deleteEx.getMessage());
                        }
                    }
                }
                return ResponseEntity.ok().build();
            }).orElse(ResponseEntity.notFound().build());
        } catch (Exception e) {
            System.err.println("Error while accepting demande id=" + id + ": " + e.getMessage());
            e.printStackTrace();
            return ResponseEntity.internalServerError().body(Map.of("error", "Unable to accept demande at the moment."));
        }
    }

    @PutMapping("/demandes/{id}/refuser")
    public ResponseEntity<?> refuserDemande(@PathVariable Long id) {
        return demandeRepository.findById(id).map(c -> {
            c.setStatus(StatusS.REFUSEE);
            demandeRepository.save(c);

            CandidatureStage candidature = c.getCandidatureStage();
            if (candidature != null) {
                List<DemandeEncadrement> allDemandes = demandeRepository.findByCandidatureStageIdCanS(candidature.getIdCanS());
                boolean allRefused = allDemandes.stream().allMatch(d -> d.getStatus() == StatusS.REFUSEE);
                if (allRefused) {
                    candidature.setStatusProf(StatusS.REFUSEE);
                    candidatureStageRepository.save(candidature);
                }
            }
            return ResponseEntity.ok().build();
        }).orElse(ResponseEntity.notFound().build());
    }

    @GetMapping("/etudiant/{id}")
    public ResponseEntity<?> getEtudiantById(@PathVariable Long id) {
        try {
            User u = userRepository.findById(id).orElse(null);
            if (u == null) {
                return ResponseEntity.status(404).body(Map.of("error", "Utilisateur non trouvé"));
            }
            if (u.getRole() != Role.ETUDIANT) {
                return ResponseEntity.status(404).body(Map.of("error", "L'utilisateur n'est pas un étudiant (Rôle actuel: " + u.getRole() + ")"));
            }

            java.util.Map<String, Object> responseUser = new java.util.HashMap<>();
            responseUser.put("id", u.getId());
            responseUser.put("nom", u.getNom());
            responseUser.put("prenom", u.getPrenom());
            responseUser.put("email", u.getEmail());
            responseUser.put("telephone", u.getPhoneNumber());
            responseUser.put("address", u.getAddress());
            responseUser.put("dateNaissance", u.getDateNaissance() != null ? u.getDateNaissance().toString() : null);
            responseUser.put("role", u.getRole() != null ? u.getRole().name() : null);

            return ResponseEntity.ok().body(responseUser);
        } catch (Exception e) {
            e.printStackTrace();
            return ResponseEntity.status(500).body("Error details: " + e.getClass().getName() + " - " + e.getMessage());
        }
    }

    private ProfDemandeDTO mapToDTO(DemandeEncadrement c) {
        ProfDemandeDTO dto = new ProfDemandeDTO();
        dto.setIdCanS(c != null ? c.getIdDemande() : null);

        try {
            User etu = c.getEtudiant();
            if (etu != null) {
                String nom = etu.getNom() != null ? etu.getNom() : "";
                String prenom = etu.getPrenom() != null ? etu.getPrenom() : "";
                String full = (nom + " " + prenom).trim();
                dto.setNomEtPrenom(full.isEmpty() ? "Unknown student" : full);
            }
        } catch (Exception ignored) {
            dto.setNomEtPrenom("Unknown student");
        }

        dto.setEmail(safeGet(() -> c.getEmailE()));
        dto.setTelephone(safeGet(() -> c.getTelephoneE()));
        dto.setTitreProjet(safeGet(() -> c.getTitreProjet()));
        dto.setDescription(safeGet(() -> c.getDescriptionProjet()));
        dto.setStatusProf(c != null ? c.getStatus() : null);
        dto.setCvs(safeGet(() -> c.getCvFileStr()));
        return dto;
    }

    private String safeGet(java.util.concurrent.Callable<String> supplier) {
        try {
            return supplier.call();
        } catch (Exception e) {
            return null;
        }
    }

}