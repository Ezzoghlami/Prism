package tn.esprit.projet_pi.Services.AdemServices.Implementations;

import jakarta.annotation.PostConstruct;
import lombok.AllArgsConstructor;
import org.springframework.stereotype.Service;
import tn.esprit.projet_pi.DTO.AdemDTO.AnalyticsDTO;
import tn.esprit.projet_pi.DTO.AdemDTO.ConnexionStats;
import tn.esprit.projet_pi.DTO.AdemDTO.SeriesElement;
import tn.esprit.projet_pi.DTO.AdemDTO.StatusStats;
import tn.esprit.projet_pi.Enums.AdemEnums.StatusS;
import tn.esprit.projet_pi.Repositories.AdemRepositories.CandidatureStageRepository;
import tn.esprit.projet_pi.Repositories.AdemRepositories.DemandeEncadrementRepository;
import tn.esprit.projet_pi.Repositories.AdemRepositories.LoginHistoryRepository;
import tn.esprit.projet_pi.Services.AdemServices.Interfaces.IAnalyticsService;


import java.time.LocalDateTime;
import java.time.YearMonth;
import java.util.*;

@AllArgsConstructor
@Service
public class AnalyticsServiceImpl implements IAnalyticsService {

    private final LoginHistoryRepository loginHistoryRepository;
    private final CandidatureStageRepository candidatureRepository;
    private final DemandeEncadrementRepository demandeRepository;

    @PostConstruct
    public void initData() {
        demandeRepository.findAll().forEach(demande -> {
            if (demande.getCreatedAt() == null) {
                demande.setCreatedAt(LocalDateTime.now());
                demandeRepository.save(demande);
            }
        });

        candidatureRepository.findAll().forEach(candidature -> {
            if (candidature.getDateCanS() == null) {
                candidature.setDateCanS(new java.util.Date());
                candidatureRepository.save(candidature);
            }
        });
    }

    @Override
    public AnalyticsDTO getAnalyticsForStudent(Long id, int year) {
        AnalyticsDTO dto = new AnalyticsDTO();
        int currentYear = year;

        List<String> months = Arrays.asList("Jan", "Fév", "Mar", "Avr", "Mai", "Jun", "Jul", "Aoû", "Sep", "Oct", "Nov",
                "Déc");

        // 1. Candidatures
        List<Integer> appliedData = new ArrayList<>();
        List<Integer> acceptedData = new ArrayList<>();
        List<Integer> refusedData = new ArrayList<>();

        int totalApplied = 0;
        int totalAccepted = 0;
        int totalRefused = 0;

        for (int m = 1; m <= 12; m++) {
            int app = candidatureRepository.countByEtudiantAndYearAndMonth(id, currentYear, m).intValue();
            int acc = candidatureRepository
                    .countByEtudiantAndYearAndMonthAndStatus(id, currentYear, m, StatusS.ACCEPTEE).intValue();
            int ref = candidatureRepository.countByEtudiantAndYearAndMonthAndStatus(id, currentYear, m, StatusS.REFUSEE)
                    .intValue();

            appliedData.add(app);
            acceptedData.add(acc);
            refusedData.add(ref);

            totalApplied += app;
            totalAccepted += acc;
            totalRefused += ref;
        }

        // 3. Daily Stats (Mon to Sun)
        List<Integer> dailyAppliedData = new ArrayList<>();
        // DAYOFWEEK in MySQL: 2=Mon, 3=Tue, 4=Wed, 5=Thu, 6=Fri, 7=Sat, 1=Sun
        int[] daysOrder = {2, 3, 4, 5, 6, 7, 1};
        for (int day : daysOrder) {
            dailyAppliedData.add(candidatureRepository.countByEtudiantAndYearAndDayOfWeek(id, currentYear, day).intValue());
        }
        dto.setDailyAppliedStats(dailyAppliedData);

        StatusStats statsApplied = new StatusStats(totalApplied, months,
                Arrays.asList(new SeriesElement("Postulations", appliedData)));
        StatusStats statsAccepted = new StatusStats(totalAccepted, months,
                Arrays.asList(new SeriesElement("Acceptées", acceptedData)));
        StatusStats statsRefused = new StatusStats(totalRefused, months,
                Arrays.asList(new SeriesElement("Refusées", refusedData)));

        dto.setCandidatures(statsApplied);
        dto.setAcceptees(statsAccepted);
        dto.setRefusees(statsRefused);

        Map<String, Integer> totals = new HashMap<>();
        totals.put("applied", totalApplied);
        totals.put("accepted", totalAccepted);
        totals.put("refused", totalRefused);
        totals.put("pending", Math.max(0, totalApplied - totalAccepted - totalRefused));
        dto.setTotals(totals);

        if (totalApplied > 0) {
            dto.setSuccessRate((double) totalAccepted / totalApplied * 100);
        } else {
            dto.setSuccessRate(0.0);
        }

        return dto;
    }

    @Override
    public AnalyticsDTO getAnalyticsForTeacher(Long id, int year) {
        AnalyticsDTO dto = new AnalyticsDTO();
        List<String> months = Arrays.asList("Jan", "Fév", "Mar", "Avr", "Mai", "Jun", "Jul", "Aoû", "Sep", "Oct", "Nov", "Déc");

        List<Integer> appliedData = new ArrayList<>();
        List<Integer> acceptedData = new ArrayList<>();
        List<Integer> refusedData = new ArrayList<>();

        int totalApplied = 0;
        int totalAccepted = 0;
        int totalRefused = 0;

        for (int m = 1; m <= 12; m++) {
            int app = demandeRepository.countByProfIdAndYearAndMonth(id, year, m).intValue();
            int acc = demandeRepository.countByProfIdAndYearAndMonthAndStatus(id, year, m, StatusS.ACCEPTEE).intValue();
            int ref = demandeRepository.countByProfIdAndYearAndMonthAndStatus(id, year, m, StatusS.REFUSEE).intValue();

            appliedData.add(app);
            acceptedData.add(acc);
            refusedData.add(ref);

            totalApplied += app;
            totalAccepted += acc;
            totalRefused += ref;
        }

        dto.setCandidatures(new StatusStats(totalApplied, months, Arrays.asList(new SeriesElement("Demandes", appliedData))));
        dto.setAcceptees(new StatusStats(totalAccepted, months, Arrays.asList(new SeriesElement("Acceptées", acceptedData))));
        dto.setRefusees(new StatusStats(totalRefused, months, Arrays.asList(new SeriesElement("Refusées", refusedData))));

        // Global "Real" Statistics synchronized with the selected year
        int realTotal = demandeRepository.countByProfIdAndYear(id, year).intValue();
        int realAccepted = demandeRepository.countByProfIdAndYearAndStatus(id, year, StatusS.ACCEPTEE).intValue();
        int realRefused = demandeRepository.countByProfIdAndYearAndStatus(id, year, StatusS.REFUSEE).intValue();
        int realPending = demandeRepository.countByProfIdAndYearAndStatus(id, year, StatusS.EN_ATTENTE).intValue();

        Map<String, Integer> totals = new HashMap<>();
        totals.put("applied", realTotal);
        totals.put("accepted", realAccepted);
        totals.put("refused", realRefused);
        totals.put("pending", realPending);
        dto.setTotals(totals);

        if (realTotal > 0) {
            dto.setSuccessRate((double) realAccepted / realTotal * 100);
        } else {
            dto.setSuccessRate(0.0);
        }

        return dto;
    }

    @Override
    public AnalyticsDTO getAnalyticsForEntreprise(Long id, int year, int month) {
        AnalyticsDTO dto = new AnalyticsDTO();
        YearMonth yearMonth = YearMonth.of(year, month);
        int daysInMonth = yearMonth.lengthOfMonth();

        List<String> days = new ArrayList<>();
        List<Integer> appliedData = new ArrayList<>();
        List<Integer> acceptedData = new ArrayList<>();
        List<Integer> refusedData = new ArrayList<>();

        int totalAppliedMonth = 0;
        int totalAcceptedMonth = 0;
        int totalRefusedMonth = 0;

        List<String> frMonths = Arrays.asList("Jan", "Fév", "Mar", "Avr", "Mai", "Jun", "Jul", "Aoû", "Sep", "Oct", "Nov", "Déc");
        String monthLabel = frMonths.get(month - 1);

        for (int d = 1; d <= daysInMonth; d++) {
            int countApplied = candidatureRepository.countByEntrepriseIdAndDate(id, year, month, d).intValue();
            // Optional: You could add specific daily counts for status, but daily activity usually focuses on 'applied'
            
            days.add(String.valueOf(d));
            appliedData.add(countApplied);
            totalAppliedMonth += countApplied;
        }

        dto.setCandidatures(new StatusStats(totalAppliedMonth, days, Arrays.asList(new SeriesElement("Postulations", appliedData))));

        // Filtered Totals for widgets (Synchronized with selected year and month)
        int realTotal = candidatureRepository.countByEntrepriseIdAndYearAndMonth(id, year, month).intValue();
        int realAccepted = candidatureRepository.countByEntrepriseIdAndYearAndMonthAndStatus(id, year, month, StatusS.ACCEPTEE).intValue();
        int realRefused = candidatureRepository.countByEntrepriseIdAndYearAndMonthAndStatus(id, year, month, StatusS.REFUSEE).intValue();
        int realPending = candidatureRepository.countByEntrepriseIdAndYearAndMonthAndStatus(id, year, month, StatusS.EN_ATTENTE).intValue();

        Map<String, Integer> totals = new HashMap<>();
        totals.put("applied", realTotal);
        totals.put("accepted", realAccepted);
        totals.put("refused", realRefused);
        totals.put("pending", realPending);
        dto.setTotals(totals);

        // Populate accepted/refused StatusStats for consistency (using month level totals)
        dto.setAcceptees(new StatusStats(realAccepted, days, Arrays.asList(new SeriesElement("Acceptées", new ArrayList<>(Collections.nCopies(days.size(), 0))))));
        dto.setRefusees(new StatusStats(realRefused, days, Arrays.asList(new SeriesElement("Refusées", new ArrayList<>(Collections.nCopies(days.size(), 0))))));

        if (realTotal > 0) {
            dto.setSuccessRate((double) realAccepted / realTotal * 100);
        } else {
            dto.setSuccessRate(0.0);
        }

        return dto;
    }
}
