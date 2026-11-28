package com.stationery.shop.chatbot;

import com.stationery.shop.chatbot.ChatDtos.ChatReply;
import com.stationery.shop.chatbot.ChatDtos.ChatRequest;
import com.stationery.shop.chatbot.ChatDtos.ChatStatus;
import com.stationery.shop.chatbot.ChatDtos.ProductCard;
import com.stationery.shop.entity.Product;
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

import java.text.NumberFormat;
import java.util.ArrayDeque;
import java.util.ArrayList;
import java.util.Collections;
import java.util.Deque;
import java.util.LinkedHashMap;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Set;
import java.util.UUID;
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
    private static final int MAX_CONVERSATIONS = 200;

    private static final String SYSTEM_PROMPT = """
            Bạn là trợ lý tư vấn bán hàng của một cửa hàng văn phòng phẩm trực tuyến.
            Quy tắc bắt buộc:
            1. Chỉ tư vấn dựa trên mục "SẢN PHẨM LIÊN QUAN" được cung cấp. Tuyệt đối không bịa sản phẩm, giá hay số lượng tồn kho.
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

    /**
     * Loi goi Gemini gan nhat (null khi lan goi gan nhat thanh cong) - hien o
     * /api/chat/status.
     */
    private volatile String lastChatError;

    /** conversationId -> lich su (LRU, gioi han so cuoc hoi thoai). */
    private final Map<String, Deque<String>> conversations = Collections.synchronizedMap(
            new LinkedHashMap<>(16, 0.75f, true) {
                @Override
                protected boolean removeEldestEntry(Map.Entry<String, Deque<String>> eldest) {
                    return size() > MAX_CONVERSATIONS;
                }
            });

    public ChatService(ChatClient.Builder chatClientBuilder,
            VectorStore vectorStore,
            ProductIndexer indexer,
            ProductRepository productRepository,
            @Value("${app.chatbot.top-k:5}") int topK,
            @Value("${app.chatbot.max-history:6}") int maxHistory,
            @Value("${app.chatbot.enabled:true}") boolean enabled,
            @Value("${app.chatbot.timeout-seconds:25}") int timeoutSeconds) {
        this.chatClient = chatClientBuilder.build();
        this.vectorStore = vectorStore;
        this.indexer = indexer;
        this.productRepository = productRepository;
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
        conversations.remove(conversationId);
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
        remember(conversationId, message, reply.reply());
        return reply;
    }

    // ------------------------------------------------------------------ RAG
    private ChatReply answerWithRag(String conversationId, String message) {
        // 1. RETRIEVAL: tim san pham tuong dong ngu nghia
        List<Document> docs = vectorStore.similaritySearch(
                SearchRequest.builder().query(message).topK(topK).build());

        // Phong thu: Vector Store cu co the con san pham da an -> chi dua san pham dang
        // ban vao prompt
        Set<Long> activeIds = productRepository.findAllActive().stream()
                .map(Product::getId).collect(Collectors.toSet());

        Set<Long> candidateIds = new LinkedHashSet<>(); // gợi ý
        StringBuilder context = new StringBuilder(); // san pham lien quan hien thi trong prompt
        for (Document d : docs) {
            Object pid = d.getMetadata().get("productId");
            if (pid instanceof Number n && activeIds.contains(n.longValue())) {
                candidateIds.add(n.longValue());
                context.append("[Mã ").append(n.longValue()).append("] ").append(d.getText()).append('\n');
            }
        }

        // 2. AUGMENTATION: ghep ngu canh + lich su + cau hoi thanh prompt
        String userPrompt = """
                SẢN PHẨM LIÊN QUAN:
                %s
                LỊCH SỬ HỘI THOẠI GẦN ĐÂY:
                %s
                CÂU HỎI CỦA KHÁCH: %s
                """.formatted(context.isEmpty() ? "(không có sản phẩm nào khớp)\n" : context, history(conversationId),
                message);

        // 3. GENERATION: Gemini sinh cau tra loi
        String raw = chatClient.prompt().system(SYSTEM_PROMPT).user(userPrompt).call().content();
        if (raw == null || raw.isBlank()) {
            throw new IllegalStateException("Gemini tra ve noi dung rong");
        }

        List<Long> suggested = parseIds(raw, candidateIds);
        String text = IDS_LINE.matcher(raw).replaceAll("").trim();
        return new ChatReply(conversationId, text, toCards(suggested), "ai");
    }

    private static List<Long> parseIds(String raw, Set<Long> allowed) {
        Matcher m = IDS_LINE.matcher(raw);
        List<Long> ids = new ArrayList<>();
        while (m.find()) {
            for (String part : m.group(1).split("[,\\s]+")) {
                if (!part.isBlank()) {
                    try {
                        long id = Long.parseLong(part.trim());
                        // chi nhan ma nam trong tap san pham da truy xuat -> chan model "bia" ma san
                        // pham
                        if (allowed.contains(id) && !ids.contains(id)) {
                            ids.add(id);
                        }
                    } catch (NumberFormatException ignored) {
                        // bo qua
                    }
                }
            }
        }
        return ids.size() > MAX_CARDS ? ids.subList(0, MAX_CARDS) : ids;
    }

    private List<ProductCard> toCards(List<Long> ids) {
        if (ids.isEmpty()) {
            return List.of();
        }
        Map<Long, Product> byId = new LinkedHashMap<>();
        productRepository.findAllActive().stream().filter(p -> ids.contains(p.getId()))
                .forEach(p -> byId.put(p.getId(), p));
        return ids.stream().map(byId::get).filter(p -> p != null).map(ChatService::card).toList();
    }

    private static ProductCard card(Product p) {
        return new ProductCard(p.getId(), p.getName(), p.getPrice(), p.getImageUrl(), p.getCategory().getName());
    }

    // ------------------------------------------------------------ Fallback
    private ChatReply answerWithKeywords(String conversationId, String message) {
        var result = KeywordSearch.search(message, productRepository.findAllActive(), MAX_CARDS);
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
                sb.append("• ").append(p.getName()).append(" - ").append(money.format(p.getPrice())).append("đ\n");
            }
            text = sb.toString().trim();
        }
        return new ChatReply(conversationId, text, result.products().stream().map(ChatService::card).toList(),
                "fallback");
    }

    // ------------------------------------------------------------- History
    private String history(String conversationId) {
        Deque<String> h = conversations.get(conversationId);
        if (h == null) {
            return "(chưa có)";
        }
        synchronized (h) {
            return h.isEmpty() ? "(chưa có)" : String.join("\n", h);
        }
    }

    private void remember(String conversationId, String userMessage, String reply) {
        Deque<String> h = conversations.computeIfAbsent(conversationId, k -> new ArrayDeque<>());
        synchronized (h) {
            h.addLast("Khách: " + userMessage);
            h.addLast("Trợ lý: " + reply.replaceAll("\\s+", " "));
            while (h.size() > maxHistory) {
                h.removeFirst();
            }
        }
    }
}
