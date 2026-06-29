package tn.esprit.projet_pi.Entities.MaraneEntities;

import com.fasterxml.jackson.annotation.JsonFormat;
import com.fasterxml.jackson.annotation.JsonProperty;
import jakarta.persistence.*;
import lombok.*;

import tn.esprit.projet_pi.Entities.mohamedEntity.Department;
import tn.esprit.projet_pi.Entities.mohamedEntity.Establishment;
import tn.esprit.projet_pi.Entities.mohamedEntity.EstablishmentGrade;

import tn.esprit.projet_pi.Enums.MaraneEnums.Gender;
import tn.esprit.projet_pi.Enums.MaraneEnums.Role;
import tn.esprit.projet_pi.Enums.MaraneEnums.UserStatut;
import java.time.LocalDate;
import java.time.LocalDateTime;

@Entity
@Table(name = "utilisateur")
@Getter
@Setter
@ToString
@NoArgsConstructor
@AllArgsConstructor

public class User {

    @Column(length = 500)
    private String address;
    @JsonFormat(pattern = "yyyy-MM-dd")
    @Column(name = "date_naissance")
    private LocalDate dateNaissance;

    // Et pour dateCreation :
    @JsonFormat(pattern = "yyyy-MM-dd'T'HH:mm:ss")
    private LocalDateTime dateCreation;
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false)
    private String nom;

    @Column(nullable = false)
    private String prenom;

    @Column(unique = true, nullable = false)
    private String email;

    @JsonProperty(access = JsonProperty.Access.WRITE_ONLY)
    @Column(nullable = true)
    private String password;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private Role role;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private UserStatut statut = UserStatut.PENDING;

    @Column(unique = true, length = 32)
    private String matricule;

    @Column(unique = true, length = 32)
    private String cin;

    @Enumerated(EnumType.STRING)
    private Gender genre;

    @Column(length = 512)
    private String cvPath;


    @Column(length = 512)
    private String diplomaPath;

    @ManyToOne
    @JoinColumn(name = "establishment_id")
    private Establishment establishment;

    @ManyToOne
    @JoinColumn(name = "department_id")
    private Department department;

    @ManyToOne
    @JoinColumn(name = "grade_id")
    private EstablishmentGrade grade;

    @Column(name = "class_id")
    private Long classId;

    private String level;

    // 🔹 Enseignant
    @Column(length = 255)
    private String diplome;

    // 🔹 Admin
    @Column(length = 255)
    private String poste;
    @Column
    private String service;

    @Column(nullable = false)
    private boolean selfRegistered = false;

    @Column(columnDefinition = "TEXT")
    private String faceEmbedding;

    @Column
    private LocalDate datePrisePoste;

    private String gradeEtablissement;

    @Column(name = "photo", columnDefinition = "LONGTEXT")
    private String photo;

    @Column(nullable = true, length = 8)
    private String phoneNumber;


    @Column(name = "otp_code", length = 10)
    private String otpCode;

    @Column(name = "provider")
    private String provider;

    @Column(name = "provider_id")
    private String providerId;

    @Column(name = "profile_complete")
    private Boolean profileComplete = false;

    @JsonFormat(pattern = "yyyy-MM-dd'T'HH:mm:ss")
    private LocalDateTime deletionDate;

    @PrePersist
    public void prePersist() {
        if (dateCreation == null) dateCreation = LocalDateTime.now();
    }


}