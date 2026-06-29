package tn.esprit.projet_pi.DTO.MaraneDto;


import lombok.Builder;

import lombok.Data;


@Data

@Builder

public class UserResponseDTO {


    private Long   id;

    private String prenom;

    private String nom;

    private String email;

    private String cin;

    private String phoneNumber;

    private String address;

    private String dateNaissance;   // String ISO

    private String genre;

    private String photo;

    private String matricule;

    private String role;

    private String statut;


    // relations → on n'expose que l'id + name pour éviter les boucles

    private Long   establishmentId;

    private String establishmentName;

    private Long   departmentId;

    private String departmentName;

    private Long   gradeId;

    private String gradeName;


    // champs rôle-spécifiques

    private String poste;

    private String gradeEtablissement;

    private String diplome;

    private String level;

    private String service;

    private String datePrisePoste;  // "2024-09-01"

    private String cvPath;

    private String diplomaPath;

}