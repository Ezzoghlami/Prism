package tn.esprit.projet_pi.DTO.AdemDTO;

import lombok.*;

import java.util.List;

@Getter
@Setter
@ToString
@NoArgsConstructor
@AllArgsConstructor
public class SeriesElement {
    private String name;
    private List<Integer> data;
}
