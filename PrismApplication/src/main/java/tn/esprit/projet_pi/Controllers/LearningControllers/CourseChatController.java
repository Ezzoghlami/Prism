package tn.esprit.projet_pi.Controllers.LearningControllers;

import lombok.RequiredArgsConstructor;
import org.springframework.messaging.handler.annotation.MessageMapping;
import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.stereotype.Controller;
import tn.esprit.projet_pi.DTO.LearningDto.ChatMessageDto;
import tn.esprit.projet_pi.DTO.LearningDto.ChatMessageType;

import java.time.LocalDateTime;

@Controller
@RequiredArgsConstructor
public class CourseChatController {

    private final SimpMessagingTemplate messagingTemplate;

    @MessageMapping("/chat.sendMessage")
    public void sendCourseMessage(ChatMessageDto message) {
        if (message.getCourseId() == null || message.getCourseId().isBlank()) {
            return;
        }
        message.setType(ChatMessageType.CHAT);
        message.setTimestamp(LocalDateTime.now());
        messagingTemplate.convertAndSend(topicForCourse(message.getCourseId()), message);
    }

    @MessageMapping("/chat.join")
    public void joinCourse(ChatMessageDto message) {
        if (message.getCourseId() == null || message.getCourseId().isBlank()) {
            return;
        }
        message.setType(ChatMessageType.JOIN);
        message.setTimestamp(LocalDateTime.now());
        if (message.getContent() == null || message.getContent().isBlank()) {
            String name = message.getSender() != null ? message.getSender() : "Un utilisateur";
            message.setContent(name + " a rejoint le chat du cours.");
        }
        messagingTemplate.convertAndSend(topicForCourse(message.getCourseId()), message);
    }

    @MessageMapping("/chat.leave")
    public void leaveCourse(ChatMessageDto message) {
        if (message.getCourseId() == null || message.getCourseId().isBlank()) {
            return;
        }
        message.setType(ChatMessageType.LEAVE);
        message.setTimestamp(LocalDateTime.now());
        if (message.getContent() == null || message.getContent().isBlank()) {
            String name = message.getSender() != null ? message.getSender() : "Un utilisateur";
            message.setContent(name + " a quitté le chat du cours.");
        }
        messagingTemplate.convertAndSend(topicForCourse(message.getCourseId()), message);
    }

    @MessageMapping("/chat.private")
    public void sendPrivateMessage(ChatMessageDto message) {
        message.setType(ChatMessageType.CHAT);
        message.setTimestamp(LocalDateTime.now());

        if (message.getReceiverId() != null) {
            messagingTemplate.convertAndSend(topicForPrivate(message.getReceiverId()), message);
        }
        if (message.getSenderId() != null
                && message.getReceiverId() != null
                && !message.getSenderId().equals(message.getReceiverId())) {
            messagingTemplate.convertAndSend(topicForPrivate(message.getSenderId()), message);
        }
    }

    @MessageMapping("/chat.notification")
    public void sendNotification(ChatMessageDto notification) {
        if (notification.getReceiverId() == null) {
            return;
        }
        notification.setType(ChatMessageType.NOTIFICATION);
        notification.setTimestamp(LocalDateTime.now());
        messagingTemplate.convertAndSend(topicForNotifications(notification.getReceiverId()), notification);
    }

    private String topicForCourse(String courseId) {
        return "/topic/course." + courseId;
    }

    private String topicForPrivate(Long userId) {
        return "/topic/private." + userId;
    }

    private String topicForNotifications(Long userId) {
        return "/topic/notifications." + userId;
    }
}
