package tn.esprit.projet_pi.Entities.Learning;

import com.fasterxml.jackson.annotation.JsonIgnore;
import jakarta.persistence.*;
import lombok.*;
import java.io.Serializable;
import java.util.List;

@Entity
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
public class ContentNode implements Serializable {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    private String title;

    @Column(columnDefinition = "LONGTEXT")
    private String data;

    @Enumerated(EnumType.STRING)
    private NodeType nodeType;

    @ManyToOne
    @JoinColumn(name = "parent_id")
    @JsonIgnore
    private ContentNode parent;

    @OneToMany(mappedBy = "parent", cascade = CascadeType.ALL, fetch = FetchType.LAZY)
    private List<ContentNode> children;

    @ManyToOne
    @JoinColumn(name = "course_model_id")
    @JsonIgnore
    private TeacherCourseClass courseModel;
}
