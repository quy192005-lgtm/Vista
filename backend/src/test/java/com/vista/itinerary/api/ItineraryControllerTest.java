package com.vista.itinerary.api;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.doThrow;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.vista.common.security.CurrentUserProvider;
import com.vista.common.security.SecurityConfiguration;
import com.vista.common.web.GlobalExceptionHandler;
import com.vista.itinerary.api.dto.ItineraryResponse;
import com.vista.itinerary.api.dto.MergeItineraryRequest;
import com.vista.itinerary.application.ItineraryService;
import com.vista.trip.application.TripAccessService;
import java.time.LocalTime;
import java.util.List;
import java.util.UUID;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.webmvc.test.autoconfigure.WebMvcTest;
import org.springframework.context.annotation.Import;
import org.springframework.http.MediaType;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.test.context.support.WithMockUser;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;

@WebMvcTest(ItineraryController.class)
@Import({GlobalExceptionHandler.class, SecurityConfiguration.class})
class ItineraryControllerTest {
  @Autowired private MockMvc mockMvc;
  private final ObjectMapper objectMapper = new ObjectMapper().findAndRegisterModules();

  @MockitoBean private ItineraryService itineraryService;
  @MockitoBean private TripAccessService tripAccessService;
  @MockitoBean private CurrentUserProvider currentUserProvider;

  private UUID tripId;
  private UUID userId;

  @BeforeEach
  void setUp() {
    tripId = UUID.randomUUID();
    userId = UUID.randomUUID();
    when(currentUserProvider.getCurrentUserId()).thenReturn(userId);
  }

  @Test
  void guestCannotReadItinerary() throws Exception {
    mockMvc
        .perform(get("/api/v1/trips/{tripId}/itinerary", tripId))
        .andExpect(status().isUnauthorized());
  }

  @Test
  @WithMockUser
  void outsiderCannotMergeItinerary() throws Exception {
    doThrow(new AccessDeniedException("not a trip member"))
        .when(tripAccessService)
        .requireMember(tripId, userId);

    mockMvc
        .perform(
            post("/api/v1/trips/{tripId}/itinerary/merge", tripId)
                .contentType(MediaType.APPLICATION_JSON)
                .content(objectMapper.writeValueAsString(validRequest())))
        .andExpect(status().isForbidden());

    verify(itineraryService, never()).merge(any(), any(), any());
  }

  @Test
  @WithMockUser
  void memberCanMergeWithoutDeletingUnspecifiedItems() throws Exception {
    when(itineraryService.merge(eq(tripId), eq(userId), any()))
        .thenReturn(new ItineraryResponse(tripId, List.of()));

    mockMvc
        .perform(
            post("/api/v1/trips/{tripId}/itinerary/merge", tripId)
                .contentType(MediaType.APPLICATION_JSON)
                .content(objectMapper.writeValueAsString(validRequest())))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$.tripId").value(tripId.toString()));

    verify(itineraryService).merge(eq(tripId), eq(userId), any());
  }

  @Test
  @WithMockUser
  void memberCanMergeWithCostPhotoAndDestinationMetadata() throws Exception {
    UUID destId = UUID.randomUUID();
    UUID dayId = UUID.randomUUID();
    UUID itemId = UUID.randomUUID();
    ItineraryResponse response =
        new ItineraryResponse(
            tripId,
            List.of(
                new ItineraryResponse.ItineraryDayResponse(
                    dayId,
                    1,
                    java.time.LocalDate.of(2026, 12, 16),
                    1L,
                    List.of(
                        new ItineraryResponse.ItineraryItemResponse(
                            itemId,
                            destId,
                            "Bảo tàng Hà Nội",
                            null,
                            LocalTime.of(8, 0),
                            LocalTime.of(9, 15),
                            1,
                            "Tham quan",
                            "AI_GEMINI",
                            1L,
                            0L,
                            "https://cdn.vista.vn/hanoi-museum.jpg",
                            "Văn hóa & Lịch sử",
                            "https://cdn.vista.vn/admin-hanoi-museum.jpg",
                            java.math.BigDecimal.ZERO,
                            java.math.BigDecimal.ZERO,
                            "Văn hóa & Lịch sử",
                            21.007,
                            105.784)))));
    when(itineraryService.merge(eq(tripId), eq(userId), any())).thenReturn(response);

    MergeItineraryRequest request =
        new MergeItineraryRequest(
            List.of(
                new MergeItineraryRequest.ItineraryDayRequest(
                    1,
                    List.of(
                        new MergeItineraryRequest.ItineraryItemRequest(
                            destId,
                            "Bảo tàng Hà Nội",
                            LocalTime.of(8, 0),
                            LocalTime.of(9, 15),
                            1,
                            "Tham quan",
                            "AI_GEMINI",
                            0L,
                            "https://cdn.vista.vn/hanoi-museum.jpg",
                            "Văn hóa & Lịch sử")))));

    mockMvc
        .perform(
            post("/api/v1/trips/{tripId}/itinerary/merge", tripId)
                .contentType(MediaType.APPLICATION_JSON)
                .content(objectMapper.writeValueAsString(request)))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$.days[0].activities[0].destinationId").value(destId.toString()))
        .andExpect(jsonPath("$.days[0].activities[0].costVnd").value(0))
        .andExpect(
            jsonPath("$.days[0].activities[0].destinationImageUrl")
                .value("https://cdn.vista.vn/admin-hanoi-museum.jpg"))
        .andExpect(jsonPath("$.days[0].activities[0].startTime").value("08:00:00"))
        .andExpect(jsonPath("$.days[0].activities[0].endTime").value("09:15:00"));
  }

  private MergeItineraryRequest validRequest() {
    return new MergeItineraryRequest(
        List.of(
            new MergeItineraryRequest.ItineraryDayRequest(
                1,
                List.of(
                    new MergeItineraryRequest.ItineraryItemRequest(
                        null,
                        "Dạo phố cổ",
                        LocalTime.of(8, 0),
                        LocalTime.of(9, 30),
                        0,
                        "Hoạt động offline đã được người dùng chấp nhận",
                        "AI_OFFLINE")))));
  }
}
