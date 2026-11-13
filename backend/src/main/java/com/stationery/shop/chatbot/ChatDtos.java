package com.stationery.shop.chatbot;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

import java.math.BigDecimal;
import java.util.List;

public final class ChatDtos {

    private ChatDtos() {
    }

    public record ChatRequest(@NotBlank(message = "Vui lòng nhập câu hỏi")
                              @Size(max = 500, message = "Câu hỏi tối đa 500 ký tự")
                              String message,
                              String conversationId) {
    }

    /** the san pham goi y hien thi trong khung chat. */
    public record ProductCard(Long id, String name, BigDecimal price, String imageUrl, String categoryName) {
    }

    /**
     * mode: "ai" (Gemini + RAG) | "fallback" (tim kiem tu khoa khi AI chua cau hinh hoac loi).
     */
    public record ChatReply(String conversationId, String reply, List<ProductCard> products, String mode) {
    }

    public record ChatStatus(boolean aiConfigured, boolean ready, int indexedProducts, String lastError) {
    }
}
