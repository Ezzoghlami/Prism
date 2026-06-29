package tn.esprit.projet_pi.Services.mohamedService;

import com.google.api.client.auth.oauth2.Credential;
import com.google.api.client.extensions.java6.auth.oauth2.AuthorizationCodeInstalledApp;
import com.google.api.client.extensions.jetty.auth.oauth2.LocalServerReceiver;
import com.google.api.client.googleapis.auth.oauth2.GoogleAuthorizationCodeFlow;
import com.google.api.client.googleapis.auth.oauth2.GoogleClientSecrets;
import com.google.api.client.googleapis.javanet.GoogleNetHttpTransport;
import com.google.api.client.http.javanet.NetHttpTransport;
import com.google.api.client.json.JsonFactory;
import com.google.api.client.json.gson.GsonFactory;
import com.google.api.client.util.DateTime;
import com.google.api.client.util.store.FileDataStoreFactory;
import com.google.api.services.calendar.Calendar;
import com.google.api.services.calendar.CalendarScopes;
import com.google.api.services.calendar.model.Event;
import com.google.api.services.calendar.model.EventAttendee;
import com.google.api.services.calendar.model.EventDateTime;
import lombok.RequiredArgsConstructor;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.io.ClassPathResource;
import org.springframework.stereotype.Service;
import tn.esprit.projet_pi.Entities.MaraneEntities.User;
import tn.esprit.projet_pi.Entities.mohamedEntity.TimetableSlot;
import tn.esprit.projet_pi.Enums.MaraneEnums.Role;
import tn.esprit.projet_pi.Repositories.MaraneRepositories.UserRepository;

import java.io.*;
import java.nio.file.Files;
import java.nio.file.Path;
import java.time.*;
import java.util.*;
import java.util.regex.Pattern;

@Service
@RequiredArgsConstructor
public class GoogleCalendarService {

    private static final String APPLICATION_NAME = "LMS Etablissement";
    private static final JsonFactory JSON_FACTORY = GsonFactory.getDefaultInstance();
    private static final String TOKENS_DIRECTORY_PATH = "tokens";
    private static final List<String> SCOPES =
            Collections.singletonList(CalendarScopes.CALENDAR);
    private static final String CLASSPATH_CREDENTIALS_FILE = "credentials.json";

    // Basic email validation regex
    private static final Pattern EMAIL_PATTERN =
            Pattern.compile("^[A-Za-z0-9+_.-]+@[A-Za-z0-9.-]+\\.[A-Za-z]{2,}$");

    private final UserRepository userRepository;

    @Value("${google.calendar.credentials-path:}")
    private String credentialsPath;

    // -----------------------------------------------------------------------
    // Auth
    // -----------------------------------------------------------------------

    private Credential getCredentials(final NetHttpTransport HTTP_TRANSPORT)
            throws IOException {
        InputStream in = resolveCredentialsStream();

        GoogleClientSecrets clientSecrets =
                GoogleClientSecrets.load(JSON_FACTORY, new InputStreamReader(in));

        GoogleAuthorizationCodeFlow flow = new GoogleAuthorizationCodeFlow.Builder(
                HTTP_TRANSPORT, JSON_FACTORY, clientSecrets, SCOPES)
                .setDataStoreFactory(new FileDataStoreFactory(new File(TOKENS_DIRECTORY_PATH)))
                .setAccessType("offline")
                .build();

        LocalServerReceiver receiver = new LocalServerReceiver.Builder()
                .setPort(8888).build();
        return new AuthorizationCodeInstalledApp(flow, receiver).authorize("user");
    }

    private Calendar getCalendarService() throws Exception {
        final NetHttpTransport HTTP_TRANSPORT = GoogleNetHttpTransport.newTrustedTransport();
        return new Calendar.Builder(
                HTTP_TRANSPORT, JSON_FACTORY, getCredentials(HTTP_TRANSPORT))
                .setApplicationName(APPLICATION_NAME)
                .build();
    }

    // -----------------------------------------------------------------------
    // Main export — students only
    // -----------------------------------------------------------------------

    public Map<String, Object> exportSlotsToStudents(
            List<TimetableSlot> slots,
            Long establishmentId,
            String calendarId) throws Exception {

        Calendar service = getCalendarService();

        // Fetch all students in this establishment
        List<User> students = userRepository.findByEstablishmentIdAndRole(establishmentId, Role.ETUDIANT);

        // Separate valid vs invalid emails
        List<String> validEmails   = new ArrayList<>();
        List<String> invalidEmails = new ArrayList<>();

        for (User user : students) {
            String email = user.getEmail();
            if (email != null && !email.isBlank() && isValidEmail(email.trim())) {
                validEmails.add(email.trim());
            } else {
                invalidEmails.add(email != null ? email : "(null)");
            }
        }

        System.out.println("=== Google Calendar Export ===");
        System.out.println("Establishment ID: " + establishmentId);
        System.out.println("Total slots     : " + slots.size());
        System.out.println("Students found  : " + students.size());
        System.out.println("Valid emails    : " + validEmails);
        System.out.println("Invalid emails  : " + invalidEmails);

        // Build attendee list from VALID emails only
        List<EventAttendee> attendees = validEmails.stream()
                .map(email -> new EventAttendee().setEmail(email))
                .toList();

        int created = 0;
        int skipped = 0;

        for (TimetableSlot slot : slots) {
            if (slot.getSlotDate() == null) {
                skipped++;
                System.out.println("Skipped slot " + slot.getId() + " — no slotDate");
                continue;
            }

            Event event = buildEvent(slot);

            // Only add attendees if there are valid ones
            if (!attendees.isEmpty()) {
                event.setAttendees(attendees);
                event.setGuestsCanSeeOtherGuests(true);
            }

            // sendUpdates="all" → Google sends invitation email to every attendee
            service.events()
                    .insert(calendarId, event)
                    .setSendUpdates(attendees.isEmpty() ? "none" : "all")
                    .execute();
            created++;
        }

        System.out.println("Events created  : " + created);
        System.out.println("Slots skipped   : " + skipped);

        Map<String, Object> result = new LinkedHashMap<>();
        result.put("eventsCreated", created);
        result.put("slotsSkipped", skipped);
        result.put("studentsNotified", validEmails.size());
        result.put("studentsSkippedBadEmail", invalidEmails.size());
        result.put("validEmails", validEmails);
        result.put("invalidEmails", invalidEmails);
        return result;
    }

    // -----------------------------------------------------------------------
    // Legacy — kept for backward compatibility
    // -----------------------------------------------------------------------

    public List<String> exportSlotsToCalendar(
            List<TimetableSlot> slots, String calendarId) throws Exception {
        Calendar service = getCalendarService();
        List<String> ids = new ArrayList<>();
        for (TimetableSlot slot : slots) {
            if (slot.getSlotDate() == null) continue;
            Event created = service.events().insert(calendarId, buildEvent(slot)).execute();
            ids.add(created.getId());
        }
        return ids;
    }

    // -----------------------------------------------------------------------
    // Helpers
    // -----------------------------------------------------------------------

    private boolean isValidEmail(String email) {
        return EMAIL_PATTERN.matcher(email).matches();
    }

    private Event buildEvent(TimetableSlot slot) {
        Event event = new Event();

        String className = (slot.getTimetable() != null
                && slot.getTimetable().getSchoolClass() != null)
                ? slot.getTimetable().getSchoolClass().getName()
                : "Class";

        event.setSummary("[" + className + "] Course " + slot.getCourseId()
                + " — " + slot.getSessionType().name());

        String room = slot.getRoom() != null ? slot.getRoom().getName() : "TBD";
        String category = slot.getSessionCategory() != null
                ? slot.getSessionCategory().name() : "NORMAL";

        event.setDescription(
                "Course ID: " + slot.getCourseId()
                        + "\nRoom: " + room
                        + "\nSession type: " + slot.getSessionType().name()
                        + "\nCategory: " + category);

        if (slot.getRoom() != null)
            event.setLocation(slot.getRoom().getName());

        LocalDateTime startDt = LocalDateTime.of(slot.getSlotDate(), slot.getStartTime());
        event.setStart(new EventDateTime()
                .setDateTime(new DateTime(
                        startDt.atZone(ZoneId.of("Africa/Tunis")).toInstant().toEpochMilli()))
                .setTimeZone("Africa/Tunis"));

        LocalDateTime endDt = LocalDateTime.of(slot.getSlotDate(), slot.getEndTime());
        event.setEnd(new EventDateTime()
                .setDateTime(new DateTime(
                        endDt.atZone(ZoneId.of("Africa/Tunis")).toInstant().toEpochMilli()))
                .setTimeZone("Africa/Tunis"));

        return event;
    }

    public String getAuthUrl() throws Exception {
        final NetHttpTransport HTTP_TRANSPORT = GoogleNetHttpTransport.newTrustedTransport();
        InputStream in = resolveCredentialsStream();
        GoogleClientSecrets clientSecrets =
                GoogleClientSecrets.load(JSON_FACTORY, new InputStreamReader(in));

        GoogleAuthorizationCodeFlow flow = new GoogleAuthorizationCodeFlow.Builder(
                HTTP_TRANSPORT, JSON_FACTORY, clientSecrets, SCOPES)
                .setDataStoreFactory(new FileDataStoreFactory(new File(TOKENS_DIRECTORY_PATH)))
                .setAccessType("offline")
                .build();

        return flow.newAuthorizationUrl()
                .setRedirectUri("http://localhost:8888/Callback")
                .build();
    }

    private InputStream resolveCredentialsStream() throws IOException {
        if (credentialsPath != null && !credentialsPath.isBlank()) {
            Path externalPath = Path.of(credentialsPath).toAbsolutePath().normalize();
            if (Files.exists(externalPath)) {
                return Files.newInputStream(externalPath);
            }
            throw new FileNotFoundException("Google Calendar credentials file not found at: " + externalPath);
        }

        ClassPathResource resource = new ClassPathResource(CLASSPATH_CREDENTIALS_FILE);
        if (resource.exists()) {
            return resource.getInputStream();
        }

        throw new FileNotFoundException(
                "Google Calendar credentials are missing. Set google.calendar.credentials-path "
                        + "or add credentials.json locally."
        );
    }
}
