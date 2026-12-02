package com.stationery.shop.chatbot;

import com.stationery.shop.chatbot.ChatDtos.ChatReply;
import com.stationery.shop.chatbot.ChatDtos.ChatRequest;
import com.stationery.shop.chatbot.ChatDtos.ChatStatus;
import com.stationery.shop.chatbot.ChatDtos.ProductCard;
import com.stationery.shop.auth.CurrentUser;
import com.stationery.shop.entity.Product;
import com.stationery.shop.promotion.EffectivePrices;
import com.stationery.shop.repository.ProductRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.ai.chat.client.ChatClient;
import org.springframework.ai.document.Document;
import org.springframework.ai.vectorstore.SearchRequest;
import org.springframework.ai.vectorstore.VectorStore;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.NestedExceptionUtils;
import org.springframework.stereotype.Service;

import java.math.BigDecimal;
import java.text.NumberFormat;
import java.util.*;
import java.util.concurrent.CompletableFuture;
import java.util.concurrent.TimeUnit;
import java.util.concurrent.TimeoutException;
import java.util.regex.Matcher;
import java.util.regex.Pattern;
import java.util.stream.Collectors;

/**
 * Chatbot tu van san pham theo RAG (Retrieval-Augmented Generation) voi Spring
 * AI + Google Gemini.
 *
 * <pre>
 *  cau hoi --embedding--> VectorStore.similaritySearch (Retrieval)
 *         --> ghep san pham lien quan vao Prompt           (Augmentation)
 *         --> ChatClient (Gemini) sinh cau tra loi         (Generation)
 * </pre>
 */
@Service
public class ChatService {

    private static final Logger log = LoggerFactory.getLogger(ChatService.class);
    private static final Pattern IDS_LINE = Pattern.compile("(?im)^\\s*IDS\\s*:\\s*([0-9,\\s]*)\\s*$");
    private static final int MAX_CARDS = 4;

    private static final String SYSTEM_PROMPT = """
            Bạn là trợ lý tư vấn bán hàng của một cửa hàng văn phòng phẩm trực tuyến.
            Quy tắc bắt buộc:
            1. Chỉ giới thiệu sản phẩm còn hàng trong mục "SẢN PHẨM LIÊN QUAN". Không dùng giá hoặc tồn kho từ lịch sử hội thoại. Tuyệt đối không bịa sản phẩm, giá hay số lượng tồn kho.
            2. Nếu không có sản phẩm phù hợp, hãy nói rõ là cửa hàng chưa có và gợi ý khách mô tả cụ thể hơn.
            3. Trả lời bằng tiếng Việt, thân thiện, ngắn gọn (tối đa khoảng 120 từ). Viết giá dạng 12.000đ.
            4. Khi gợi ý, nêu tên sản phẩm và lý do phù hợp với nhu cầu của khách.
            5. Chỉ trả lời các câu hỏi liên quan đến cửa hàng và sản phẩm văn phòng phẩm; câu hỏi khác thì lịch sự từ chối.
            6. Ở cuối câu trả lời, thêm đúng MỘT dòng riêng có dạng: IDS: <mã các sản phẩm bạn gợi ý, cách nhau bởi dấu phẩy>
               (để trống sau "IDS:" nếu không gợi ý sản phẩm nào). Không giải thích gì về dòng này.
            """;

    private final ChatClient chatClient;
    private final VectorStore vectorStore;
    private final ProductIndexer indexer;
    private final ProductRepository productRepository;
    private final int topK;
    private final int maxHistory;
    private final boolean enabled;
    private final int timeoutSeconds;
    private final ChatHistoryService historyStore;
    private final CurrentUser currentUser;

    /**
     * Loi goi Gemini gan nhat (null khi lan goi gan nhat thanh cong) - hien o
     * /api/chat/status.
     */
    private volatile String lastChatError;

    public ChatService(ChatClient.Builder chatClientBuilder,
            VectorStore vectorStore,
            ProductIndexer indexer,
            ProductRepository productRepository,
            ChatHistoryService historyStore,
            CurrentUser currentUser,
            @Value("${app.chatbot.top-k:5}") int topK,
            @Value("${app.chatbot.max-history:6}") int maxHistory,
            @Value("${app.chatbot.enabled:true}") boolean enabled,
            @Value("${app.chatbot.timeout-seconds:25}") int timeoutSeconds) {
        this.chatClient = chatClientBuilder.build();
        this.vectorStore = vectorStore;
        this.indexer = indexer;
        this.productRepository = productRepository;
        this.historyStore = historyStore;
        this.currentUser = currentUser;
        this.topK = topK;
        this.maxHistory = maxHistory;
        this.enabled = enabled;
        this.timeoutSeconds = timeoutSeconds;
    }

    public ChatStatus status() {
        String error = indexer.getLastError() != null ? indexer.getLastError() : lastChatError;
        return new ChatStatus(indexer.isAiConfigured(), indexer.isReady(), indexer.getIndexedCount(), error);
    }

    public void reset(String conversationId) {
        historyStore.reset(conversationId);
    }

    public ChatReply chat(ChatRequest request) {
        String conversationId = request.conversationId() == null || request.conversationId().isBlank()
                ? UUID.randomUUID().toString()
                : request.conversationId();
        String message = request.message().trim();

        ChatReply reply = null;
        if (enabled && indexer.isAiConfigured() && indexer.isReady()) {
            try {
                reply = CompletableFuture.supplyAsync(() -> answerWithRag(conversationId, message))
                        .get(timeoutSeconds, TimeUnit.SECONDS);
                lastChatError = null; // status
            } catch (TimeoutException e) {
                lastChatError = "Gemini khong tra loi trong " + timeoutSeconds + " giay";
                log.warn("{} - chuyen sang che do fallback", lastChatError);
            } catch (Exception e) {
                // Loi that (sai model 404, het quota 429, qua tai 503...) nam o nguyen nhan
                // goc, khong phai lop boc ngoai
                lastChatError = NestedExceptionUtils.getMostSpecificCause(e).getMessage();
                log.warn("Gemini loi, chuyen sang che do fallback: {}", lastChatError);
            }
        }
        if (reply == null) {
            reply = answerWithKeywords(conversationId, message);
        }
        historyStore.remember(conversationId, currentUser.id().orElse(null), message, reply.reply());
        return reply;
    }

    // ------------------------------------------------------------------ RAG
    private ChatReply answerWithRag(String conversationId, String message) {
        // 1. RETRIEVAL: tim san pham tuong dong ngu nghia
        List<Document> docs = vectorStore.similaritySearch(
                SearchRequest.builder().query(message).topK(topK).build());

        List<Long> retrievedIds = docs.stream()
                .map(d -> d.getMetadata().get("productId"))
                .filter(Number.class::isInstance)
                .map(id -> ((Number) id).longValue())
                .distinct()
                .toList();
        if (retrievedIds.isEmpty()) {
            return null;
        }

        // Dùng thông tin đang bán và tồn kho hiện tại thay cho dữ liệu cũ trong vector.
        Map<Long, Product> available = productRepository.findActiveInStockByIds(retrievedIds).stream()
                .collect(Collectors.toMap(Product::getId, p -> p));
        if (available.isEmpty()) {
            return null;
        }

        var prices = EffectivePrices.load(productRepository, available.keySet());
        Set<Long> candidateIds = new LinkedHashSet<>(); // gợi ý
        StringBuilder context = new StringBuilder(); // san pham lien quan hien thi trong prompt
        for (Long id : retrievedIds) {
            Product product = available.get(id);
            if (product != null) {
                candidateIds.add(id);
                context.append("[Mã ").append(id).append("] ").append(ProductIndexer.productText(product, prices.getOrDefault(id, product.getPrice()))).append('\n');
            }
        }

        // 2. AUGMENTATION: ghep ngu canh + lich su + cau hoi thanh prompt
        String userPrompt = """
                SẢN PHẨM LIÊN QUAN:
                %s
                LỊCH SỬ HỘI THOẠI GẦN ĐÂY:
                %s
                CÂU HỎI CỦA KHÁCH: %s
                """.formatted(context, history(conversationId),
                message);

        // 3. GENERATION: Gemini sinh cau tra loi
        String raw = chatClient.prompt().system(SYSTEM_PROMPT).user(userPrompt).call().content();
        if (raw == null || raw.isBlank()) {
            throw new IllegalStateException("Gemini tra ve noi dung rong");
        }

        if (!IDS_LINE.matcher(raw).find()) {
            return null;
        }
        List<Long> suggested = parseIds(raw);
        if (!candidateIds.containsAll(suggested)) {
            return null;
        }
        suggested = suggested.stream().limit(MAX_CARDS).toList();
        List<ProductCard> cards = toCards(suggested, prices);
        if (cards.size() != suggested.size()) {
            return null;
        }
        String text = IDS_LINE.matcher(raw).replaceAll("").trim();
        return new ChatReply(conversationId, text, cards, "ai");
    }

    private static List<Long> parseIds(String raw) {
        Matcher m = IDS_LINE.matcher(raw);
        List<Long> ids = new ArrayList<>();
        while (m.find()) {
            for (String part : m.group(1).split("[,\\s]+")) {
                if (!part.isBlank()) {
                    try {
                        long id = Long.parseLong(part.trim());
                        if (!ids.contains(id)) {
                            ids.add(id);
                        }
                    } catch (NumberFormatException ignored) {
                        // bo qua
                    }
                }
            }
        }
        return ids;
    }

    private List<ProductCard> toCards(List<Long> ids, Map<Long, BigDecimal> prices) {
        if (ids.isEmpty()) {
            return List.of();
        }
        Map<Long, Product> byId = productRepository.findActiveInStockByIds(ids).stream()
                .collect(Collectors.toMap(Product::getId, p -> p));
        return ids.stream().map(byId::get).filter(Objects::nonNull).map(product -> card(product, prices)).toList();
    }

    private static ProductCard card(Product p, Map<Long, BigDecimal> prices) {
        return new ProductCard(p.getId(), p.getName(), prices.getOrDefault(p.getId(), p.getPrice()), p.getImageUrl(), p.getCategory().getName());
    }

    // ------------------------------------------------------------ Fallback
    private ChatReply answerWithKeywords(String conversationId, String message) {
        var available = productRepository.findAllActiveInStock();
        var prices = EffectivePrices.load(productRepository, available.stream().map(Product::getId).toList());
        var result = KeywordSearch.search(message, available, MAX_CARDS,
                product -> prices.getOrDefault(product.getId(), product.getPrice()));
        String text;
        if (result.greeting()) {
            text = "Xin chào! Mình là trợ lý của cửa hàng văn phòng phẩm. Bạn đang cần tìm bút, vở, giấy hay dụng cụ văn phòng? "
                    + "Cứ mô tả nhu cầu, mình sẽ gợi ý sản phẩm phù hợp nhé.";
        } else if (result.products().isEmpty()) {
            text = "Mình chưa tìm thấy sản phẩm phù hợp với yêu cầu này. Bạn thử mô tả cụ thể hơn, ví dụ: "
                    + "\"bút bi xanh\", \"vở 200 trang\" hoặc \"giấy A4\" nhé.";
        } else {
            NumberFormat money = NumberFormat.getIntegerInstance(Locale.GERMANY);
            StringBuilder sb = new StringBuilder("Mình tìm được " + result.products().size()
                    + " sản phẩm có thể phù hợp với bạn:\n");
            for (Product p : result.products()) {
                sb.append("• ").append(p.getName()).append(" - ").append(money.format(prices.getOrDefault(p.getId(), p.getPrice()))).append("đ\n");
            }
            text = sb.toString().trim();
        }
        return new ChatReply(conversationId, text, result.products().stream().map(product -> card(product, prices)).toList(),
                "fallback");
    }

    // ------------------------------------------------------------- History
    private String history(String conversationId) {
        return historyStore.history(conversationId, maxHistory);
    }
}
