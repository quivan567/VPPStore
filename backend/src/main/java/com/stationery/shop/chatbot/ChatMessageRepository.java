package com.stationery.shop.chatbot;

import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface ChatMessageRepository extends JpaRepository<ChatMessageEntity, Long> {

    List<ChatMessageEntity> findByConversation_IdOrderByIdDesc(String conversationId, Pageable pageable);

    void deleteByConversation_Id(String conversationId);
}
