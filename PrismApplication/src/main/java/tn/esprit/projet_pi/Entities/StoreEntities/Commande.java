package tn.esprit.projet_pi.Entities.StoreEntities;

import jakarta.persistence.*;
import lombok.*;
import tn.esprit.projet_pi.Entities.MaraneEntities.User;
import tn.esprit.projet_pi.Enums.StoreEnums.OrderStatus;
import tn.esprit.projet_pi.Enums.StoreEnums.PaymentMethod;

import java.time.LocalDateTime;
import java.math.BigDecimal;

@Getter
@Setter
@Builder
@NoArgsConstructor
@AllArgsConstructor
@Entity
@Table(name = "orders")
public class Commande {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Integer id;

    @Column(nullable = false)
    private String firstname;

    @Column(nullable = false)
    private String lastname;

    @Column(nullable = false)
    private String email;

    @Column(nullable = false)
    private String tel;

    @Column(nullable = false)
    private String city;

    @Column(nullable = false)
    private String adresse;

    @Column(length = 8)
    private String countryCode;

    @ManyToOne(optional = false, fetch = FetchType.LAZY)
    private User user;

    @OneToOne(optional = false, fetch = FetchType.LAZY)
    private Cart cart;

    @Column(nullable = false)
    private float total;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private OrderStatus status = OrderStatus.PENDING;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 32)
    private PaymentMethod paymentMethod = PaymentMethod.OFFLINE;

    @Column(nullable = false)
    private LocalDateTime createdAt;

    private String invoiceFileName;
    private String stripeSessionId;
    private Boolean smsPaidSent;
    @Column(precision = 10, scale = 4)
    private BigDecimal invoiceVatOverridePercent;

    @PrePersist
    public void initCreatedAt() {
        this.createdAt = LocalDateTime.now();
    }
}
