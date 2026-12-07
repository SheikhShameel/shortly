package com.shameel.shortly;

import com.shameel.shortly.entity.ShortUrl;
import com.shameel.shortly.repository.ApiKeyRepository;
import com.shameel.shortly.repository.ShortUrlRepository;
import com.shameel.shortly.service.ApiKeyService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.testcontainers.service.connection.ServiceConnection;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.RequestBuilder;
import org.testcontainers.containers.GenericContainer;
import org.testcontainers.junit.jupiter.Container;
import org.testcontainers.junit.jupiter.Testcontainers;
import org.testcontainers.postgresql.PostgreSQLContainer;

import java.time.Instant;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
@Testcontainers
class ShortUrlIntegrationTest {

    @Container
    @ServiceConnection
    static PostgreSQLContainer postgres = new PostgreSQLContainer("postgres:16-alpine");

    @Container
    @ServiceConnection(name = "redis")
    static GenericContainer<?> redis = new GenericContainer<>("redis:7-alpine").withExposedPorts(6379);

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ShortUrlRepository shortUrlRepository;

    @Autowired
    private ApiKeyRepository apiKeyRepository;

    @Autowired
    private ApiKeyService apiKeyService;

    private String apiKey;

    @BeforeEach
    void setUp() {
        shortUrlRepository.deleteAll();
        apiKeyRepository.deleteAll();
        apiKey = apiKeyService.createApiKey("test-user");
    }

    private RequestBuilder createRequest(String json) {
        return post("/api/v1/urls")
                .header("X-API-Key", apiKey)
                .contentType(MediaType.APPLICATION_JSON)
                .content(json);
    }

    @Test
    void shouldCreateShortUrl() throws Exception {
        mockMvc.perform(createRequest("{\"longUrl\":\"https://github.com\"}"))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.shortCode").isNotEmpty())
                .andExpect(jsonPath("$.longUrl").value("https://github.com"));
    }

    @Test
    void shouldRedirectToLongUrl() throws Exception {
        ShortUrl saved = new ShortUrl("https://github.com", null, true);
        saved.setShortCode("gh");
        shortUrlRepository.saveAndFlush(saved);

        mockMvc.perform(get("/gh"))
                .andExpect(status().isFound())
                .andExpect(header().string("Location", "https://github.com"));
    }

    @Test
    void shouldReturn404ForUnknownCode() throws Exception {
        mockMvc.perform(get("/doesnotexist"))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.status").value(404));
    }

    @Test
    void shouldReturn400ForInvalidUrl() throws Exception {
        mockMvc.perform(createRequest("{\"longUrl\":\"hello\"}"))
                .andExpect(status().isBadRequest());
    }

    @Test
    void shouldReturn400ForEmptyUrl() throws Exception {
        mockMvc.perform(createRequest("{\"longUrl\":\"\"}"))
                .andExpect(status().isBadRequest());
    }

    @Test
    void shouldUseCustomAlias() throws Exception {
        mockMvc.perform(createRequest(
                "{\"longUrl\":\"https://github.com\",\"customAlias\":\"my-repo\"}"))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.shortCode").value("my-repo"));
    }

    @Test
    void shouldReturn409ForDuplicateAlias() throws Exception {
        String body = "{\"longUrl\":\"https://github.com\",\"customAlias\":\"taken\"}";

        mockMvc.perform(createRequest(body))
                .andExpect(status().isCreated());

        mockMvc.perform(createRequest(body))
                .andExpect(status().isConflict());
    }

    @Test
    void shouldReturn400ForReservedAlias() throws Exception {
        mockMvc.perform(createRequest(
                "{\"longUrl\":\"https://github.com\",\"customAlias\":\"api\"}"))
                .andExpect(status().isBadRequest());
    }

    @Test
    void shouldReturn404ForExpiredLink() throws Exception {
        ShortUrl expired = new ShortUrl(
                "https://github.com",
                Instant.now().minusSeconds(60),
                true);
        expired.setShortCode("old");
        shortUrlRepository.saveAndFlush(expired);

        mockMvc.perform(get("/old"))
                .andExpect(status().isNotFound());
    }

    @Test
    void shouldReturn401WithoutApiKey() throws Exception {
        mockMvc.perform(post("/api/v1/urls")
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"longUrl\":\"https://github.com\"}"))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void shouldReturn429WhenRateLimitExceeded() throws Exception {
        String body = "{\"longUrl\":\"https://github.com\"}";

        for (int i = 0; i < 10; i++) {
            mockMvc.perform(createRequest(body))
                    .andExpect(status().isCreated());
        }

        mockMvc.perform(createRequest(body))
                .andExpect(status().isTooManyRequests());
    }
}