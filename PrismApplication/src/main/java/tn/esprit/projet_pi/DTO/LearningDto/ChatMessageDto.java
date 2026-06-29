package tn.esprit.projet_pi.DTO.LearningDto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.time.LocalDateTime;

@Getter
@Setter
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class ChatMessageDto {
    private Long senderId;
    private String sender;
    private Long receiverId;
    private String receiver;
    private String courseId;
    private String content;
    private ChatMessageType type;
    private LocalDateTime timestamp;
}
