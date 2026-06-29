package tn.esprit.projet_pi.Entities.StoreEntities;

import jakarta.persistence.*;
import lombok.*;

@Getter
@Setter
@Builder
@NoArgsConstructor
@AllArgsConstructor
@Entity
@Table(name = "order_items")
public class OrderItem {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Integer id;

    @ManyToOne(optional = false, fetch = FetchType.LAZY)
    private Commande commande;

    @ManyToOne(optional = false, fetch = FetchType.LAZY)
    private Produit produit;

    @Column(nullable = false)
    private String libelle;

    @Column(nullable = false)
    private float prix;

    @Column(nullable = false)
    private int quantite;
}
