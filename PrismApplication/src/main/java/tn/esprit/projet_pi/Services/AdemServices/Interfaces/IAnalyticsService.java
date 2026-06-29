package tn.esprit.projet_pi.Services.AdemServices.Interfaces;


import tn.esprit.projet_pi.DTO.AdemDTO.AnalyticsDTO;

public interface IAnalyticsService {
    AnalyticsDTO getAnalyticsForStudent(Long id, int year);
    AnalyticsDTO getAnalyticsForTeacher(Long id, int year);
    AnalyticsDTO getAnalyticsForEntreprise(Long id, int year, int month);
}
