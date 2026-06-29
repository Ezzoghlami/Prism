package tn.esprit.projet_pi.Entities.StoreEntities;

import jakarta.persistence.*;
import lombok.*;

@Getter
@Setter
@Builder
@NoArgsConstructor
@AllArgsConstructor
@Entity
@Table(name = "cart_items")
public class CartItem {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Integer id;

    @Column(nullable = false)
    private String libelle;

    @Column(nullable = false)
    private float prix;

    @Column(nullable = false)
    private int quantite;

    @ManyToOne(optional = false, fetch = FetchType.LAZY)
    private Cart cart;

    @ManyToOne(optional = false, fetch = FetchType.LAZY)
    private Produit produit;
}
