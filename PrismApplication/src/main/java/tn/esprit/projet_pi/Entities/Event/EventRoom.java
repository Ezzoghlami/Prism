package tn.esprit.projet_pi.Entities.Event;

import jakarta.persistence.*;
import lombok.*;
import tn.esprit.projet_pi.Entities.mohamedEntity.Room;;

@Entity
@Table(name = "event_rooms")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class EventRoom {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "id_event_room")
    private Long idEventRoom;

    @ManyToOne
    @JoinColumn(name = "event_id", nullable = false)
    private Event event;

    @ManyToOne
    @JoinColumn(name = "room_id", nullable = false)
    private Room room;
}