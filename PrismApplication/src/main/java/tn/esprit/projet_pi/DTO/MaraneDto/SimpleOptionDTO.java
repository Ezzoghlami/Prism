package tn.esprit.projet_pi.DTO.MaraneDto;

import java.time.LocalDate;

public class SimpleOptionDTO {

    private Long id;
    private String label;
    private String address;
    private LocalDate dateNaissance;

    public SimpleOptionDTO() {}

    public SimpleOptionDTO(Long id, String label) {
        this.id = id;
        this.label = label;
    }

    // ✅ (optionnel mais recommandé)
    public SimpleOptionDTO(Long id, String label, String address, LocalDate dateNaissance) {
        this.id = id;
        this.label = label;
        this.address = address;
        this.dateNaissance = dateNaissance;
    }

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }

    public String getLabel() { return label; }
    public void setLabel(String label) { this.label = label; }

    // 🔥 AJOUT IMPORTANT
    public String getAddress() { return address; }
    public void setAddress(String address) { this.address = address; }

    public LocalDate getDateNaissance() { return dateNaissance; }
    public void setDateNaissance(LocalDate dateNaissance) { this.dateNaissance = dateNaissance; }
}