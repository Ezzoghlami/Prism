package tn.esprit.projet_pi.Controllers.mohamedController;

import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.*;
import tn.esprit.projet_pi.Entities.Learning.Course;
import tn.esprit.projet_pi.Repositories.mohamedRepository.CourseRepository;

import java.util.List;

@RestController
@RequestMapping("/api/courses")
@RequiredArgsConstructor
@CrossOrigin(origins = "*")
public class CourseController {

    private final CourseRepository courseRepository;

    /** Returns all courses (id + name) – used by the frontend search/combobox. */
    @GetMapping
    public List<Course> getAll() {
        return courseRepository.findAll();
    }

    /** Optional: search by name prefix. */
    @GetMapping("/search")
    public List<Course> search(@RequestParam String q) {
        return courseRepository.findByNameContainingIgnoreCase(q);
    }
}
