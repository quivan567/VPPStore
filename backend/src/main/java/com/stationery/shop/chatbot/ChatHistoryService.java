package com.stationery.shop.chatbot;

import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;

/** Luu lich su chat vao MariaDB de restart backend khong mat hoi thoai. */
@Service
public class ChatHistoryService {

    private final ChatConversationRepository conversations;
    private final ChatMessageRepository messages;

    public ChatHistoryService(ChatConversationRepository conversations, ChatMessageRepository messages) {
        this.conversations = conversations;
        this.messages = messages;
    }

    @Transactional(readOnly = true)
    public String history(String conversationId, int maxLines) {
        if (conversationId == null || conversationId.isBlank() || maxLines <= 0) {
            return "(chưa có)";
        }
        List<ChatMessageEntity> latest = messages.findByConversation_IdOrderByIdDesc(
                conversationId, PageRequest.of(0, maxLines));
        if (latest.isEmpty()) {
            return "(chưa có)";
        }
        List<String> lines = new ArrayList<>();
        for (int i = latest.size() - 1; i >= 0; i--) {
            ChatMessageEntity m = latest.get(i);
            String who = "assistant".equals(m.getRole()) ? "Trợ lý: " : "Khách: ";
            lines.add(who + m.getContent());
        }
        return String.join("\n", lines);
    }

    @Transactional
    public void remember(String conversationId, Long userId, String userMessage, String reply) {
        ChatConversation conversation = conversations.findById(conversationId).orElseGet(() -> {
            ChatConversation created = new ChatConversation();
            created.setId(conversationId);
            created.setUserId(userId);
            return conversations.save(created);
        });
        if (conversation.getUserId() == null && userId != null) {
            conversation.setUserId(userId);
        }
        conversation.setUpdatedAt(LocalDateTime.now());
        saveLine(conversation, "user", userMessage);
        saveLine(conversation, "assistant", reply == null ? "" : reply.replaceAll("\\s+", " "));
    }

    @Transactional
    public void reset(String conversationId) {
        if (conversationId == null || conversationId.isBlank()) {
            return;
        }
        messages.deleteByConversation_Id(conversationId);
        conversations.deleteById(conversationId);
    }

    private void saveLine(ChatConversation conversation, String role, String content) {
        String text = content == null ? "" : content.trim();
        if (text.length() > 4000) {
            text = text.substring(0, 4000);
        }
        ChatMessageEntity row = new ChatMessageEntity();
        row.setConversation(conversation);
        row.setRole(role);
        row.setContent(text);
        messages.save(row);
    }
}
