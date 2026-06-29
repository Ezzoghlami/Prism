package tn.esprit.projet_pi.Controllers.mohamedController;

import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import tn.esprit.projet_pi.Entities.mohamedEntity.Timetable;
import tn.esprit.projet_pi.Entities.mohamedEntity.TimetableSlot;
import tn.esprit.projet_pi.Repositories.mohamedRepository.TimetableRepository;
import tn.esprit.projet_pi.Repositories.mohamedRepository.TimetableSlotRepository;
import tn.esprit.projet_pi.Services.mohamedService.GoogleCalendarService;

import java.util.*;
import java.time.LocalDate;
@RestController
@RequestMapping("/api/calendar")
@RequiredArgsConstructor
@CrossOrigin(origins = "*")
public class GoogleCalendarController {

    private final GoogleCalendarService calendarService;
    private final TimetableSlotRepository slotRepo;
    private final TimetableRepository timetableRepo;

    /**
     * Export the timetable of a class to Google Calendar.
     * Sends Google Calendar invitations to all students of that class.
     *
     * POST /api/calendar/export/class/{classId}
     *
     * Params:
     *   calendarId  (optional, default "primary") — the admin's Google Calendar
     *
     * No teacherEmail needed for now — students only.
     */


    @PostMapping("/export/class/{classId}")
    public ResponseEntity<Map<String, Object>> exportClassToCalendar(
            @PathVariable Long classId,
            @RequestParam(defaultValue = "primary") String calendarId,
            @RequestParam(required = false) String weekStart) {
        try {
            List<Timetable> timetables = timetableRepo.findBySchoolClassId(classId);

            if (timetables.isEmpty()) {
                return ResponseEntity.ok(Map.of(
                        "success", false,
                        "message", "No timetable found for class " + classId
                ));
            }

            List<TimetableSlot> slots = new ArrayList<>();
            for (Timetable t : timetables) {
                slots.addAll(slotRepo.findByTimetableId(t.getId()));
            }

            // Filter by week if weekStart is provided
            if (weekStart != null && !weekStart.isEmpty()) {
                LocalDate start = LocalDate.parse(weekStart);
                LocalDate end = start.plusDays(6);
                slots = slots.stream()
                        .filter(s -> s.getSlotDate() != null
                                && !s.getSlotDate().isBefore(start)
                                && !s.getSlotDate().isAfter(end))
                        .collect(java.util.stream.Collectors.toList());

                if (slots.isEmpty()) {
                    return ResponseEntity.ok(Map.of(
                            "success", false,
                            "message", "No slots found for week of " + weekStart +
                                    ". Generate a timetable for this week first."
                    ));
                }
            }

            Map<String, Object> exportResult =
                    calendarService.exportSlotsToStudents(slots, classId, calendarId);

            String weekInfo = weekStart != null
                    ? " for week of " + weekStart : " (all weeks)";

            Map<String, Object> response = new LinkedHashMap<>();
            response.put("success", true);
            response.put("message",
                    exportResult.get("eventsCreated") + " events created" + weekInfo +
                            ". Invitations sent to " +
                            exportResult.get("studentsNotified") + " students.");
            response.putAll(exportResult);
            return ResponseEntity.ok(response);

        } catch (java.io.FileNotFoundException e) {
            // Google Calendar credentials not configured — return friendly message
            return ResponseEntity.ok(Map.of(
                    "success", false,
                    "message", "Google Calendar is not configured yet. " +
                            "Place a credentials.json file in src/main/resources " +
                            "or set google.calendar.credentials-path in application.properties."
            ));
        } catch (Exception e) {
            return ResponseEntity.ok(Map.of(
                    "success", false,
                    "message", "Calendar export failed: " + e.getMessage()
            ));
        }
    }
}