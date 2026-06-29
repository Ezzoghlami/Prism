package tn.esprit.projet_pi.Entities.Learning;

import com.fasterxml.jackson.annotation.JsonIgnore;
import jakarta.persistence.*;
import lombok.*;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;
import java.io.Serializable;

@Entity
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
public class Whiteboard implements Serializable {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    private String title;

    @JdbcTypeCode(SqlTypes.JSON)
    private String data;

    private boolean visible;

    @ManyToOne
    @JoinColumn(name = "course_material_id")
    @JsonIgnore
    private TeacherCourseClass courseMaterial;
}
