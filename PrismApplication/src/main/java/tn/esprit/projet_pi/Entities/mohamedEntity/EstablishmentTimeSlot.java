package tn.esprit.projet_pi.Entities.mohamedEntity;

import com.fasterxml.jackson.annotation.JsonFormat;
import com.fasterxml.jackson.databind.annotation.JsonDeserialize;
import jakarta.persistence.*;
import lombok.*;
import tn.esprit.projet_pi.Config.mohamedConfig.FlexibleLocalTimeDeserializer;

import java.time.LocalTime;

@Entity
@Table(name = "establishment_time_slots")
@Getter @Setter @NoArgsConstructor @AllArgsConstructor @Builder
public class EstablishmentTimeSlot {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne
    @JoinColumn(name = "establishment_id", nullable = false)
    private Establishment establishment;

    @Column(name = "slot_order", nullable = false)
    private Integer slotOrder;

    @Column(name = "start_time", nullable = false)
    @JsonFormat(shape = JsonFormat.Shape.STRING, pattern = "HH:mm")
    @JsonDeserialize(using = FlexibleLocalTimeDeserializer.class)
    private LocalTime startTime;

    @Column(name = "end_time", nullable = false)
    @JsonFormat(shape = JsonFormat.Shape.STRING, pattern = "HH:mm")
    @JsonDeserialize(using = FlexibleLocalTimeDeserializer.class)
    private LocalTime endTime;

    @Column(name = "label")
    private String label;
}
