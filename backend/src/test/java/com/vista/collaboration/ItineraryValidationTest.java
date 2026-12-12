package com.vista.collaboration;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.when;

import com.vista.budget.infrastructure.ExpenseRepository;
import com.vista.collaboration.itinerary.CreateItineraryDayRequest;
import com.vista.collaboration.itinerary.CreateItineraryItemRequest;
import com.vista.collaboration.itinerary.ItineraryController;
import com.vista.collaboration.itinerary.ItineraryDay;
import com.vista.collaboration.itinerary.ItineraryDayRepository;
import com.vista.collaboration.itinerary.ItineraryItem;
import com.vista.collaboration.itinerary.ItineraryItemRepository;
import com.vista.collaboration.itinerary.ItineraryService;
import com.vista.collaboration.itinerary.ItineraryValidationWarning;
import com.vista.collaboration.itinerary.UpdateItineraryItemRequest;
import com.vista.common.security.CurrentUserProvider;
import com.vista.common.web.GlobalExceptionHandler;
import com.vista.destination.domain.Destination;
import com.vista.destination.repository.DestinationRepository;
import com.vista.notification.application.NotificationService;
import com.vista.trip.application.TripAccessService;
import com.vista.trip.domain.TripEntity;
import com.vista.trip.domain.TripRepository;
import java.math.BigDecimal;
import java.time.Clock;
import java.time.Instant;
import java.time.LocalDate;
import java.time.LocalTime;
import java.time.ZoneId;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.Mockito;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.http.MediaType;
import org.springframework.test.util.ReflectionTestUtils;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.request.MockMvcRequestBuilders;
import org.springframework.test.web.servlet.result.MockMvcResultMatchers;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;

/**
 * W4-TV3-04 & W5-TV3-01: Test validate lịch trình nâng cao. Kiểm tra: ngày ngoài khoảng trip, trùng
 * giờ trong 1 ngày, giờ không hợp lệ, và cảnh báo vượt ngân sách.
 */
@ExtendWith(MockitoExtension.class)
class ItineraryValidationTest {

  @Mock private ItineraryDayRepository dayRepository;
  @Mock private ItineraryItemRepository itemRepository;
  @Mock private TripAccessService tripAccessService;
  @Mock private TripRepository tripRepository;
  @Mock private DestinationRepository destinationRepository;
  @Mock private ExpenseRepository expenseRepository;
  @Mock private NotificationService notificationService;

  @InjectMocks private ItineraryService itineraryService;

  private static final UUID TRIP_ID = UUID.randomUUID();
  private static final UUID USER_ID = UUID.randomUUID();

  /** Trip từ 10/11 đến 12/11/2026 (3 ngày). */
  private TripEntity trip;

  @BeforeEach
  void setUp() {
    itineraryService.setClock(
        Clock.fixed(Instant.parse("2026-11-09T00:00:00Z"), ZoneId.of("Asia/Ho_Chi_Minh")));
    trip =
        new TripEntity(
            UUID.randomUUID(), "Test Trip", LocalDate.of(2026, 11, 10), LocalDate.of(2026, 11, 12));
    ReflectionTestUtils.setField(trip, "id", TRIP_ID);
    ReflectionTestUtils.setField(trip, "createdAt", Instant.now());
    ReflectionTestUtils.setField(trip, "updatedAt", Instant.now());
    ReflectionTestUtils.setField(trip, "version", 0L);
    ReflectionTestUtils.setField(trip, "budgetTotal", new BigDecimal("10000000.00"));
    ReflectionTestUtils.setField(trip, "currency", "VND");
  }

  /** Helper tạo ItineraryDay mock với tripDate. */
  private ItineraryDay makeDay(UUID dayId, int dayNumber, LocalDate date) {
    ItineraryDay day = new ItineraryDay(TRIP_ID, dayNumber, date);
    ReflectionTestUtils.setField(day, "id", dayId);
    return day;
  }

  /** Helper tạo ItineraryItem mock với giờ. */
  private ItineraryItem makeItem(
      UUID itemId, ItineraryDay day, String name, LocalTime start, LocalTime end) {
    ItineraryItem item = new ItineraryItem(day, null, name, start, end, 0, null, USER_ID);
    ReflectionTestUtils.setField(item, "id", itemId);
    ReflectionTestUtils.setField(item, "updatedAt", Instant.now());
    return item;
  }

  // ── Hợp lệ ────────────────────────────────────────────────────────────────

  @Test
  @DisplayName("W4-04 Lịch trình hợp lệ → danh sách cảnh báo rỗng")
  void validate_noIssues_returnsEmptyWarnings() {
    UUID dayId = UUID.randomUUID();
    ItineraryDay day = makeDay(dayId, 1, LocalDate.of(2026, 11, 10));
    ItineraryItem item1 =
        makeItem(UUID.randomUUID(), day, "Bãi Mỹ Khê", LocalTime.of(8, 0), LocalTime.of(10, 0));
    ItineraryItem item2 =
        makeItem(UUID.randomUUID(), day, "Ngũ Hành Sơn", LocalTime.of(14, 0), LocalTime.of(16, 0));

    when(tripRepository.findById(TRIP_ID)).thenReturn(Optional.of(trip));
    when(dayRepository.findByTripIdOrderByDayNumberAsc(TRIP_ID)).thenReturn(List.of(day));
    when(itemRepository.findByDayIdOrderBySortOrderAsc(dayId)).thenReturn(List.of(item1, item2));

    List<ItineraryValidationWarning> warnings =
        itineraryService.validateItinerary(TRIP_ID, USER_ID);
    assertThat(warnings).isEmpty();
  }

  // ── OUT_OF_TRIP_DATE ───────────────────────────────────────────────────────

  @Test
  @DisplayName("W4-04 Ngày lịch trình trước startDate → OUT_OF_TRIP_DATE")
  void validate_dayBeforeStartDate_returnsOutOfRange() {
    UUID dayId = UUID.randomUUID();
    // 09/11 — trước trip startDate 10/11
    ItineraryDay day = makeDay(dayId, 1, LocalDate.of(2026, 11, 9));

    when(tripRepository.findById(TRIP_ID)).thenReturn(Optional.of(trip));
    when(dayRepository.findByTripIdOrderByDayNumberAsc(TRIP_ID)).thenReturn(List.of(day));
    when(itemRepository.findByDayIdOrderBySortOrderAsc(dayId)).thenReturn(List.of());

    List<ItineraryValidationWarning> warnings =
        itineraryService.validateItinerary(TRIP_ID, USER_ID);

    assertThat(warnings).hasSize(1);
    assertThat(warnings.get(0).code()).isEqualTo("OUT_OF_TRIP_DATE");
    assertThat(warnings.get(0).dayId()).isEqualTo(dayId);
    assertThat(warnings.get(0).message()).contains("2026-11-09");
  }

  @Test
  @DisplayName("W4-04 Ngày lịch trình sau endDate → OUT_OF_TRIP_DATE")
  void validate_dayAfterEndDate_returnsOutOfRange() {
    UUID dayId = UUID.randomUUID();
    // 15/11 — sau trip endDate 12/11
    ItineraryDay day = makeDay(dayId, 4, LocalDate.of(2026, 11, 15));

    when(tripRepository.findById(TRIP_ID)).thenReturn(Optional.of(trip));
    when(dayRepository.findByTripIdOrderByDayNumberAsc(TRIP_ID)).thenReturn(List.of(day));
    when(itemRepository.findByDayIdOrderBySortOrderAsc(dayId)).thenReturn(List.of());

    List<ItineraryValidationWarning> warnings =
        itineraryService.validateItinerary(TRIP_ID, USER_ID);

    assertThat(warnings).hasSize(1);
    assertThat(warnings.get(0).code()).isEqualTo("OUT_OF_TRIP_DATE");
  }

  // ── TIME_OVERLAP ───────────────────────────────────────────────────────────

  @Test
  @DisplayName("W4-04 2 điểm dừng chồng giờ trong cùng 1 ngày → TIME_OVERLAP")
  void validate_twoItemsOverlap_returnsTimeOverlap() {
    UUID dayId = UUID.randomUUID();
    ItineraryDay day = makeDay(dayId, 1, LocalDate.of(2026, 11, 10));
    // item1: 08:00–11:00, item2: 10:00–12:00 → chồng 10:00–11:00
    ItineraryItem item1 =
        makeItem(UUID.randomUUID(), day, "Điểm A", LocalTime.of(8, 0), LocalTime.of(11, 0));
    ItineraryItem item2 =
        makeItem(UUID.randomUUID(), day, "Điểm B", LocalTime.of(10, 0), LocalTime.of(12, 0));

    when(tripRepository.findById(TRIP_ID)).thenReturn(Optional.of(trip));
    when(dayRepository.findByTripIdOrderByDayNumberAsc(TRIP_ID)).thenReturn(List.of(day));
    when(itemRepository.findByDayIdOrderBySortOrderAsc(dayId)).thenReturn(List.of(item1, item2));

    List<ItineraryValidationWarning> warnings =
        itineraryService.validateItinerary(TRIP_ID, USER_ID);

    assertThat(warnings).hasSize(1);
    assertThat(warnings.get(0).code()).isEqualTo("TIME_OVERLAP");
    assertThat(warnings.get(0).dayId()).isEqualTo(dayId);
    assertThat(warnings.get(0).message()).contains("Điểm A");
    assertThat(warnings.get(0).message()).contains("Điểm B");
  }

  @Test
  @DisplayName("W4-04 Giờ kề nhau (item1 endTime = item2 startTime) → KHÔNG bị TIME_OVERLAP")
  void validate_adjacentItems_noOverlap() {
    UUID dayId = UUID.randomUUID();
    ItineraryDay day = makeDay(dayId, 1, LocalDate.of(2026, 11, 10));
    // item1: 08:00–10:00, item2: 10:00–12:00 → kề nhau, không chồng
    ItineraryItem item1 =
        makeItem(UUID.randomUUID(), day, "Điểm A", LocalTime.of(8, 0), LocalTime.of(10, 0));
    ItineraryItem item2 =
        makeItem(UUID.randomUUID(), day, "Điểm B", LocalTime.of(10, 0), LocalTime.of(12, 0));

    when(tripRepository.findById(TRIP_ID)).thenReturn(Optional.of(trip));
    when(dayRepository.findByTripIdOrderByDayNumberAsc(TRIP_ID)).thenReturn(List.of(day));
    when(itemRepository.findByDayIdOrderBySortOrderAsc(dayId)).thenReturn(List.of(item1, item2));

    List<ItineraryValidationWarning> warnings =
        itineraryService.validateItinerary(TRIP_ID, USER_ID);
    assertThat(warnings).isEmpty();
  }

  // ── INVALID_TIME_RANGE ─────────────────────────────────────────────────────

  @Test
  @DisplayName("W4-04 endTime trước startTime → INVALID_TIME_RANGE")
  void validate_endBeforeStart_returnsInvalidRange() {
    UUID dayId = UUID.randomUUID();
    UUID itemId = UUID.randomUUID();
    ItineraryDay day = makeDay(dayId, 1, LocalDate.of(2026, 11, 10));
    // startTime 14:00, endTime 08:00 — ngược chiều
    ItineraryItem item = makeItem(itemId, day, "Điểm lạ", LocalTime.of(14, 0), LocalTime.of(8, 0));

    when(tripRepository.findById(TRIP_ID)).thenReturn(Optional.of(trip));
    when(dayRepository.findByTripIdOrderByDayNumberAsc(TRIP_ID)).thenReturn(List.of(day));
    when(itemRepository.findByDayIdOrderBySortOrderAsc(dayId)).thenReturn(List.of(item));

    List<ItineraryValidationWarning> warnings =
        itineraryService.validateItinerary(TRIP_ID, USER_ID);

    assertThat(warnings).hasSize(1);
    assertThat(warnings.get(0).code()).isEqualTo("INVALID_TIME_RANGE");
    assertThat(warnings.get(0).itemId()).isEqualTo(itemId);
  }

  @Test
  @DisplayName("W4-04 endTime bằng startTime → INVALID_TIME_RANGE")
  void validate_endEqualsStart_returnsInvalidRange() {
    UUID dayId = UUID.randomUUID();
    ItineraryDay day = makeDay(dayId, 1, LocalDate.of(2026, 11, 10));
    ItineraryItem item =
        makeItem(UUID.randomUUID(), day, "Điểm X", LocalTime.of(9, 0), LocalTime.of(9, 0));

    when(tripRepository.findById(TRIP_ID)).thenReturn(Optional.of(trip));
    when(dayRepository.findByTripIdOrderByDayNumberAsc(TRIP_ID)).thenReturn(List.of(day));
    when(itemRepository.findByDayIdOrderBySortOrderAsc(dayId)).thenReturn(List.of(item));

    List<ItineraryValidationWarning> warnings =
        itineraryService.validateItinerary(TRIP_ID, USER_ID);

    assertThat(warnings).anyMatch(w -> "INVALID_TIME_RANGE".equals(w.code()));
  }

  // ── Kết hợp nhiều lỗi ─────────────────────────────────────────────────────

  @Test
  @DisplayName("W4-04 Lịch trình cố tình sai: ngày ngoài range + chồng giờ → nhận đủ cảnh báo")
  void validate_multipleIssues_returnsAllWarnings() {
    // Ngày 09/11 — ngoài trip (10/11–12/11)
    UUID dayId = UUID.randomUUID();
    ItineraryDay day = makeDay(dayId, 0, LocalDate.of(2026, 11, 9));
    // 2 điểm dừng chồng giờ
    ItineraryItem item1 =
        makeItem(UUID.randomUUID(), day, "Điểm sớm", LocalTime.of(8, 0), LocalTime.of(12, 0));
    ItineraryItem item2 =
        makeItem(UUID.randomUUID(), day, "Điểm giữa", LocalTime.of(10, 0), LocalTime.of(14, 0));

    when(tripRepository.findById(TRIP_ID)).thenReturn(Optional.of(trip));
    when(dayRepository.findByTripIdOrderByDayNumberAsc(TRIP_ID)).thenReturn(List.of(day));
    when(itemRepository.findByDayIdOrderBySortOrderAsc(dayId)).thenReturn(List.of(item1, item2));

    List<ItineraryValidationWarning> warnings =
        itineraryService.validateItinerary(TRIP_ID, USER_ID);

    assertThat(warnings.stream().map(ItineraryValidationWarning::code).toList())
        .containsExactlyInAnyOrder("OUT_OF_TRIP_DATE", "TIME_OVERLAP");
    assertThat(warnings).allSatisfy(w -> assertThat(w.message()).isNotBlank());
  }

  // ── W5-TV3-01: Cảnh báo ngân sách ──────────────────────────────────────────

  @Test
  @DisplayName(
      "W5-01 Chi phí dự kiến vượt ngân sách chuyến → trả cảnh báo BUDGET_EXCEEDED kèm chi tiết")
  void validate_budgetExceeded_returnsBudgetWarning() {
    UUID dayId = UUID.randomUUID();
    ItineraryDay day = makeDay(dayId, 1, LocalDate.of(2026, 11, 10));

    UUID destId1 = UUID.randomUUID();
    UUID destId2 = UUID.randomUUID();

    Destination dest1 = new Destination();
    ReflectionTestUtils.setField(dest1, "priceMax", new BigDecimal("6000000.00"));
    Destination dest2 = new Destination();
    ReflectionTestUtils.setField(dest2, "priceMax", new BigDecimal("7000000.00"));

    ItineraryItem item1 =
        new ItineraryItem(
            day, destId1, null, LocalTime.of(8, 0), LocalTime.of(10, 0), 0, null, USER_ID);
    ReflectionTestUtils.setField(item1, "id", UUID.randomUUID());
    ReflectionTestUtils.setField(item1, "updatedAt", Instant.now());

    UUID item2Id = UUID.randomUUID();
    ItineraryItem item2 =
        new ItineraryItem(
            day,
            destId2,
            "Bà Nà Hills",
            LocalTime.of(11, 0),
            LocalTime.of(15, 0),
            1,
            null,
            USER_ID);
    ReflectionTestUtils.setField(item2, "id", item2Id);
    ReflectionTestUtils.setField(item2, "updatedAt", Instant.now());

    // Ngân sách trip: 10,000,000 VND. Stop 1: 6,000,000. Stop 2: 7,000,000 -> Tổng: 13,000,000 ->
    // Vượt 3,000,000
    when(tripRepository.findById(TRIP_ID)).thenReturn(Optional.of(trip));
    when(dayRepository.findByTripIdOrderByDayNumberAsc(TRIP_ID)).thenReturn(List.of(day));
    when(itemRepository.findByDayIdOrderBySortOrderAsc(dayId)).thenReturn(List.of(item1, item2));
    when(destinationRepository.findById(destId1)).thenReturn(Optional.of(dest1));
    when(destinationRepository.findById(destId2)).thenReturn(Optional.of(dest2));

    List<ItineraryValidationWarning> warnings =
        itineraryService.validateItinerary(TRIP_ID, USER_ID);

    assertThat(warnings).hasSize(1);
    ItineraryValidationWarning warning = warnings.get(0);
    assertThat(warning.code()).isEqualTo("BUDGET_EXCEEDED");
    assertThat(warning.dayId()).isEqualTo(dayId);
    assertThat(warning.itemId()).isEqualTo(item2Id);
    assertThat(warning.message()).contains("Bà Nà Hills");
    assertThat(warning.message()).contains("vượt");
    assertThat(warning.message()).contains("3000000");
  }

  @Test
  @DisplayName("W5-01 Lịch trình sạch trong ngân sách → không có cảnh báo sai")
  void validate_cleanItineraryWithBudget_noWarnings() {
    UUID dayId = UUID.randomUUID();
    ItineraryDay day = makeDay(dayId, 1, LocalDate.of(2026, 11, 10));

    UUID destId = UUID.randomUUID();
    Destination dest = new Destination();
    ReflectionTestUtils.setField(dest, "priceMax", new BigDecimal("5000000.00"));

    ItineraryItem item =
        new ItineraryItem(
            day,
            destId,
            "Bán đảo Sơn Trà",
            LocalTime.of(8, 0),
            LocalTime.of(11, 0),
            0,
            null,
            USER_ID);
    ReflectionTestUtils.setField(item, "id", UUID.randomUUID());
    ReflectionTestUtils.setField(item, "updatedAt", Instant.now());

    when(tripRepository.findById(TRIP_ID)).thenReturn(Optional.of(trip));
    when(dayRepository.findByTripIdOrderByDayNumberAsc(TRIP_ID)).thenReturn(List.of(day));
    when(itemRepository.findByDayIdOrderBySortOrderAsc(dayId)).thenReturn(List.of(item));
    when(destinationRepository.findById(destId)).thenReturn(Optional.of(dest));

    List<ItineraryValidationWarning> warnings =
        itineraryService.validateItinerary(TRIP_ID, USER_ID);

    assertThat(warnings).isEmpty();
  }

  @Test
  @DisplayName("W5-01 Đủ 3 lỗi: sai ngày + trùng giờ + vượt ngân sách → trả đúng 3 loại cảnh báo")
  void validate_threeErrors_returnsAllThreeWarnings() {
    // 1. Ngày ngoài khoảng trip (15/11 sau 12/11)
    UUID dayId = UUID.randomUUID();
    ItineraryDay day = makeDay(dayId, 4, LocalDate.of(2026, 11, 15));

    UUID destId1 = UUID.randomUUID();
    Destination dest1 = new Destination();
    ReflectionTestUtils.setField(
        dest1, "priceMax", new BigDecimal("15000000.00")); // Vượt ngân sách 10 triệu

    // 2. Trùng giờ: 08:00–12:00 và 10:00–14:00
    ItineraryItem item1 =
        new ItineraryItem(
            day, destId1, "Cù Lao Chàm", LocalTime.of(8, 0), LocalTime.of(12, 0), 0, null, USER_ID);
    ReflectionTestUtils.setField(item1, "id", UUID.randomUUID());
    ReflectionTestUtils.setField(item1, "updatedAt", Instant.now());

    ItineraryItem item2 =
        new ItineraryItem(
            day,
            null,
            "Rừng dừa Bảy Mẫu",
            LocalTime.of(10, 0),
            LocalTime.of(14, 0),
            1,
            null,
            USER_ID);
    ReflectionTestUtils.setField(item2, "id", UUID.randomUUID());
    ReflectionTestUtils.setField(item2, "updatedAt", Instant.now());

    when(tripRepository.findById(TRIP_ID)).thenReturn(Optional.of(trip));
    when(dayRepository.findByTripIdOrderByDayNumberAsc(TRIP_ID)).thenReturn(List.of(day));
    when(itemRepository.findByDayIdOrderBySortOrderAsc(dayId)).thenReturn(List.of(item1, item2));
    when(destinationRepository.findById(destId1)).thenReturn(Optional.of(dest1));

    List<ItineraryValidationWarning> warnings =
        itineraryService.validateItinerary(TRIP_ID, USER_ID);

    assertThat(warnings.stream().map(ItineraryValidationWarning::code).toList())
        .containsExactlyInAnyOrder("OUT_OF_TRIP_DATE", "TIME_OVERLAP", "BUDGET_EXCEEDED");
  }

  // ── V-01 & V-02 BỔ SUNG ───────────────────────────────────────────────────

  @Test
  @DisplayName("V-01 createDay: ngày trước startDate → ném IllegalArgumentException bị chặn cứng")
  void createDay_dayBeforeStartDate_throwsException() {
    CreateItineraryDayRequest request = new CreateItineraryDayRequest(0, LocalDate.of(2026, 11, 8));
    when(tripRepository.findById(TRIP_ID)).thenReturn(Optional.of(trip));

    assertThatThrownBy(() -> itineraryService.createDay(TRIP_ID, USER_ID, request))
        .isInstanceOf(IllegalArgumentException.class)
        .hasMessage(
            "Ngày của điểm dừng phải nằm trong thời gian chuyến đi (10/11/2026 – 12/11/2026).");
  }

  @Test
  @DisplayName("V-01 createDay: ngày sau endDate → ném IllegalArgumentException bị chặn cứng")
  void createDay_dayAfterEndDate_throwsException() {
    CreateItineraryDayRequest request =
        new CreateItineraryDayRequest(4, LocalDate.of(2026, 11, 15));
    when(tripRepository.findById(TRIP_ID)).thenReturn(Optional.of(trip));

    assertThatThrownBy(() -> itineraryService.createDay(TRIP_ID, USER_ID, request))
        .isInstanceOf(IllegalArgumentException.class)
        .hasMessage(
            "Ngày của điểm dừng phải nằm trong thời gian chuyến đi (10/11/2026 – 12/11/2026).");
  }

  @Test
  @DisplayName(
      "V-01 createItem: stopDate ngoài khoảng chuyến đi → ném IllegalArgumentException 400")
  void createItem_stopDateOutOfTripRange_throwsException() {
    UUID dayId = UUID.randomUUID();
    ItineraryDay day = makeDay(dayId, 1, LocalDate.of(2026, 11, 10));
    CreateItineraryItemRequest reqBefore = new CreateItineraryItemRequest();
    reqBefore.setCustomStopName("Điểm trước chuyến đi");
    reqBefore.setStopDate(LocalDate.of(2026, 11, 9));

    when(dayRepository.findById(dayId)).thenReturn(Optional.of(day));
    when(tripRepository.findById(TRIP_ID)).thenReturn(Optional.of(trip));

    assertThatThrownBy(() -> itineraryService.createItem(dayId, USER_ID, reqBefore))
        .isInstanceOf(IllegalArgumentException.class)
        .hasMessage(
            "Ngày của điểm dừng phải nằm trong thời gian chuyến đi (10/11/2026 – 12/11/2026).");
  }

  @Test
  @DisplayName(
      "V-01 updateItem: đổi stopDate ra ngoài khoảng chuyến đi → ném IllegalArgumentException 400")
  void updateItem_stopDateOutOfTripRange_throwsException() {
    UUID dayId = UUID.randomUUID();
    UUID itemId = UUID.randomUUID();
    ItineraryDay day = makeDay(dayId, 1, LocalDate.of(2026, 11, 10));
    ItineraryItem item =
        makeItem(itemId, day, "Điểm hợp lệ", LocalTime.of(8, 0), LocalTime.of(10, 0));
    UpdateItineraryItemRequest reqAfter = new UpdateItineraryItemRequest();
    reqAfter.setStopDate(LocalDate.of(2026, 11, 13));

    when(itemRepository.findById(itemId)).thenReturn(Optional.of(item));
    when(tripRepository.findById(TRIP_ID)).thenReturn(Optional.of(trip));

    assertThatThrownBy(() -> itineraryService.updateItem(itemId, USER_ID, reqAfter))
        .isInstanceOf(IllegalArgumentException.class)
        .hasMessage(
            "Ngày của điểm dừng phải nằm trong thời gian chuyến đi (10/11/2026 – 12/11/2026).");
  }

  @Test
  @DisplayName(
      "V-01 createItem: thêm vào ngày trong khoảng và 2 ngày biên (10/11, 11/11, 12/11) → thành công")
  void createItem_boundaryAndMiddleDates_succeeds() {
    UUID dayStartId = UUID.randomUUID();
    UUID dayMidId = UUID.randomUUID();
    UUID dayEndId = UUID.randomUUID();
    ItineraryDay dayStart = makeDay(dayStartId, 1, LocalDate.of(2026, 11, 10));
    ItineraryDay dayMid = makeDay(dayMidId, 2, LocalDate.of(2026, 11, 11));
    ItineraryDay dayEnd = makeDay(dayEndId, 3, LocalDate.of(2026, 11, 12));

    when(tripRepository.findById(TRIP_ID)).thenReturn(Optional.of(trip));
    when(dayRepository.findById(dayStartId)).thenReturn(Optional.of(dayStart));
    when(dayRepository.findById(dayMidId)).thenReturn(Optional.of(dayMid));
    when(dayRepository.findById(dayEndId)).thenReturn(Optional.of(dayEnd));
    when(itemRepository.save(any(ItineraryItem.class)))
        .thenAnswer(
            inv -> {
              ItineraryItem saved = inv.getArgument(0, ItineraryItem.class);
              ReflectionTestUtils.setField(saved, "id", UUID.randomUUID());
              ReflectionTestUtils.setField(saved, "updatedAt", Instant.now());
              return saved;
            });

    CreateItineraryItemRequest reqStart = new CreateItineraryItemRequest();
    reqStart.setCustomStopName("Biên đầu");
    reqStart.setStopDate(LocalDate.of(2026, 11, 10));
    assertThat(itineraryService.createItem(dayStartId, USER_ID, reqStart)).isNotNull();

    CreateItineraryItemRequest reqMid = new CreateItineraryItemRequest();
    reqMid.setCustomStopName("Giữa chuyến");
    reqMid.setStopDate(LocalDate.of(2026, 11, 11));
    assertThat(itineraryService.createItem(dayMidId, USER_ID, reqMid)).isNotNull();

    CreateItineraryItemRequest reqEnd = new CreateItineraryItemRequest();
    reqEnd.setCustomStopName("Biên cuối");
    reqEnd.setStopDate(LocalDate.of(2026, 11, 12));
    assertThat(itineraryService.createItem(dayEndId, USER_ID, reqEnd)).isNotNull();
  }

  @Test
  @DisplayName("V-01 createDay: ngày đầu và ngày cuối của chuyến → hợp lệ lưu thành công")
  void createDay_startAndEndDates_succeeds() {
    CreateItineraryDayRequest reqStart =
        new CreateItineraryDayRequest(1, LocalDate.of(2026, 11, 10));
    when(tripRepository.findById(TRIP_ID)).thenReturn(Optional.of(trip));
    when(dayRepository.existsByTripIdAndDayNumber(TRIP_ID, 1)).thenReturn(false);
    when(dayRepository.save(any(ItineraryDay.class)))
        .thenAnswer(inv -> inv.getArgument(0, ItineraryDay.class));

    var res = itineraryService.createDay(TRIP_ID, USER_ID, reqStart);
    assertThat(res).isNotNull();
    assertThat(res.dayNumber()).isEqualTo(1);
  }

  @Test
  @DisplayName("V-02 validate: một điểm nằm trọn trong điểm khác → có cảnh báo TIME_OVERLAP")
  void validate_oneItemInsideAnother_returnsTimeOverlap() {
    UUID dayId = UUID.randomUUID();
    ItineraryDay day = makeDay(dayId, 1, LocalDate.of(2026, 11, 10));
    // Điểm A: 08:00 - 12:00, Điểm B: 09:00 - 11:00 (nằm trọn trong A)
    ItineraryItem itemA =
        makeItem(UUID.randomUUID(), day, "Tour Đảo", LocalTime.of(8, 0), LocalTime.of(12, 0));
    ItineraryItem itemB =
        makeItem(
            UUID.randomUUID(), day, "Lặn ngắm san hô", LocalTime.of(9, 0), LocalTime.of(11, 0));

    when(tripRepository.findById(TRIP_ID)).thenReturn(Optional.of(trip));
    when(dayRepository.findByTripIdOrderByDayNumberAsc(TRIP_ID)).thenReturn(List.of(day));
    when(itemRepository.findByDayIdOrderBySortOrderAsc(dayId)).thenReturn(List.of(itemA, itemB));

    List<ItineraryValidationWarning> warnings =
        itineraryService.validateItinerary(TRIP_ID, USER_ID);

    assertThat(warnings).hasSize(1);
    assertThat(warnings.get(0).code()).isEqualTo("TIME_OVERLAP");
    assertThat(warnings.get(0).message()).contains("chồng giờ");
  }

  @Test
  @DisplayName("V-02 validate: khác ngày dù cùng khung giờ → KHÔNG cảnh báo TIME_OVERLAP")
  void validate_differentDays_noOverlap() {
    UUID day1Id = UUID.randomUUID();
    UUID day2Id = UUID.randomUUID();
    ItineraryDay day1 = makeDay(day1Id, 1, LocalDate.of(2026, 11, 10));
    ItineraryDay day2 = makeDay(day2Id, 2, LocalDate.of(2026, 11, 11));

    // Cùng khung giờ 08:00 - 10:00 nhưng ở 2 ngày khác nhau
    ItineraryItem itemDay1 =
        makeItem(UUID.randomUUID(), day1, "Bảo tàng Chăm", LocalTime.of(8, 0), LocalTime.of(10, 0));
    ItineraryItem itemDay2 =
        makeItem(UUID.randomUUID(), day2, "Phố cổ Hội An", LocalTime.of(8, 0), LocalTime.of(10, 0));

    when(tripRepository.findById(TRIP_ID)).thenReturn(Optional.of(trip));
    when(dayRepository.findByTripIdOrderByDayNumberAsc(TRIP_ID)).thenReturn(List.of(day1, day2));
    when(itemRepository.findByDayIdOrderBySortOrderAsc(day1Id)).thenReturn(List.of(itemDay1));
    when(itemRepository.findByDayIdOrderBySortOrderAsc(day2Id)).thenReturn(List.of(itemDay2));

    List<ItineraryValidationWarning> warnings =
        itineraryService.validateItinerary(TRIP_ID, USER_ID);

    assertThat(warnings).isEmpty();
  }

  @Test
  @DisplayName(
      "V-01 Mục 3: Kiểm tra 5 case qua HTTP Controller + Service trên chuyến test 10/12 – 12/12/2026")
  void v01_fiveCases_httpControllerAndServiceEndToEnd() throws Exception {
    itineraryService.setClock(
        Clock.fixed(Instant.parse("2026-12-10T00:00:00Z"), ZoneId.of("Asia/Ho_Chi_Minh")));
    UUID decTripId = UUID.randomUUID();
    TripEntity decTrip =
        new TripEntity(
            USER_ID, "Chuyến Test V-01", LocalDate.of(2026, 12, 10), LocalDate.of(2026, 12, 12));
    ReflectionTestUtils.setField(decTrip, "id", decTripId);

    UUID d10Id = UUID.randomUUID();
    UUID d11Id = UUID.randomUUID();
    UUID d12Id = UUID.randomUUID();
    ItineraryDay d10 = new ItineraryDay(decTripId, 1, LocalDate.of(2026, 12, 10));
    ItineraryDay d11 = new ItineraryDay(decTripId, 2, LocalDate.of(2026, 12, 11));
    ItineraryDay d12 = new ItineraryDay(decTripId, 3, LocalDate.of(2026, 12, 12));
    ReflectionTestUtils.setField(d10, "id", d10Id);
    ReflectionTestUtils.setField(d11, "id", d11Id);
    ReflectionTestUtils.setField(d12, "id", d12Id);

    UUID validItemId = UUID.randomUUID();
    ItineraryItem existingItem =
        makeItem(validItemId, d11, "Điểm ban đầu", LocalTime.of(9, 0), LocalTime.of(11, 0));

    CurrentUserProvider userProvider = Mockito.mock(CurrentUserProvider.class);
    when(userProvider.getCurrentUserId()).thenReturn(USER_ID);
    when(tripRepository.findById(decTripId)).thenReturn(Optional.of(decTrip));
    when(dayRepository.findById(d10Id)).thenReturn(Optional.of(d10));
    when(dayRepository.findById(d11Id)).thenReturn(Optional.of(d11));
    when(dayRepository.findById(d12Id)).thenReturn(Optional.of(d12));
    when(itemRepository.findById(validItemId)).thenReturn(Optional.of(existingItem));
    when(itemRepository.save(any(ItineraryItem.class)))
        .thenAnswer(
            inv -> {
              ItineraryItem saved = inv.getArgument(0, ItineraryItem.class);
              if (saved.getId() == null) {
                ReflectionTestUtils.setField(saved, "id", UUID.randomUUID());
              }
              ReflectionTestUtils.setField(saved, "updatedAt", Instant.now());
              return saved;
            });

    MockMvc mvc =
        MockMvcBuilders.standaloneSetup(new ItineraryController(itineraryService, userProvider))
            .setControllerAdvice(new GlobalExceptionHandler())
            .build();

    String expected400Msg =
        "Ngày của điểm dừng phải nằm trong thời gian chuyến đi (10/12/2026 – 12/12/2026).";

    // Case 1: Thêm điểm dừng vào ngày 11/12 (trong khoảng) -> 201 Created
    mvc.perform(
            MockMvcRequestBuilders.post("/api/v1/itinerary/days/{dayId}/items", d11Id)
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"customStopName\":\"Case 1: 11/12\",\"stopDate\":\"2026-12-11\"}"))
        .andExpect(MockMvcResultMatchers.status().isCreated());

    // Case 2: Thêm điểm dừng với ngày 09/12 (trước ngày bắt đầu) -> 400 + message tiếng Việt
    mvc.perform(
            MockMvcRequestBuilders.post("/api/v1/itinerary/days/{dayId}/items", d10Id)
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"customStopName\":\"Case 2: 09/12\",\"stopDate\":\"2026-12-09\"}"))
        .andExpect(MockMvcResultMatchers.status().isBadRequest())
        .andExpect(MockMvcResultMatchers.jsonPath("$.detail").value(expected400Msg));

    // Case 3: Thêm điểm dừng với ngày 13/12 (sau ngày kết thúc) -> 400 + message tiếng Việt
    mvc.perform(
            MockMvcRequestBuilders.post("/api/v1/itinerary/days/{dayId}/items", d12Id)
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"customStopName\":\"Case 3: 13/12\",\"stopDate\":\"2026-12-13\"}"))
        .andExpect(MockMvcResultMatchers.status().isBadRequest())
        .andExpect(MockMvcResultMatchers.jsonPath("$.detail").value(expected400Msg));

    // Case 4: Sửa điểm dừng hợp lệ, đổi ngày ra 13/12 -> 400 + message tiếng Việt
    mvc.perform(
            MockMvcRequestBuilders.patch("/api/v1/itinerary/items/{itemId}", validItemId)
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"stopDate\":\"2026-12-13\"}"))
        .andExpect(MockMvcResultMatchers.status().isBadRequest())
        .andExpect(MockMvcResultMatchers.jsonPath("$.detail").value(expected400Msg));

    // Case 5: Thêm điểm dừng đúng 2 ngày biên 10/12 và 12/12 -> 201 Created
    mvc.perform(
            MockMvcRequestBuilders.post("/api/v1/itinerary/days/{dayId}/items", d10Id)
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"customStopName\":\"Case 5a: 10/12\",\"stopDate\":\"2026-12-10\"}"))
        .andExpect(MockMvcResultMatchers.status().isCreated());

    mvc.perform(
            MockMvcRequestBuilders.post("/api/v1/itinerary/days/{dayId}/items", d12Id)
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"customStopName\":\"Case 5b: 12/12\",\"stopDate\":\"2026-12-12\"}"))
        .andExpect(MockMvcResultMatchers.status().isCreated());
  }

  @Test
  @DisplayName(
      "Lỗi 1 (Asia/Ho_Chi_Minh): Tạo/sửa điểm dừng vào ngày đã qua → 400; hôm nay & tương lai → hợp lệ")
  void pastDateGuard_vietnamTimezone_blocksPastAndAllowsTodayAndFuture() throws Exception {
    // 2026-12-11T17:30:00Z = 2026-12-12 00:30:00 giờ Việt Nam (UTC+7)
    itineraryService.setClock(
        Clock.fixed(Instant.parse("2026-12-11T17:30:00Z"), ZoneId.of("Asia/Ho_Chi_Minh")));

    UUID testTripId = UUID.randomUUID();
    TripEntity testTrip =
        new TripEntity(
            USER_ID, "Chuyến 08/12 - 13/12", LocalDate.of(2026, 12, 8), LocalDate.of(2026, 12, 13));
    ReflectionTestUtils.setField(testTrip, "id", testTripId);

    UUID pastDayId = UUID.randomUUID();
    UUID todayDayId = UUID.randomUUID();
    UUID futureDayId = UUID.randomUUID();
    ItineraryDay pastDay = new ItineraryDay(testTripId, 1, LocalDate.of(2026, 12, 11));
    ItineraryDay todayDay = new ItineraryDay(testTripId, 5, LocalDate.of(2026, 12, 12));
    ItineraryDay futureDay = new ItineraryDay(testTripId, 6, LocalDate.of(2026, 12, 13));
    ReflectionTestUtils.setField(pastDay, "id", pastDayId);
    ReflectionTestUtils.setField(todayDay, "id", todayDayId);
    ReflectionTestUtils.setField(futureDay, "id", futureDayId);

    UUID existingItemId = UUID.randomUUID();
    ItineraryItem existingFutureItem =
        new ItineraryItem(
            futureDay,
            null,
            "Điểm tương lai",
            LocalTime.of(9, 0),
            LocalTime.of(10, 0),
            0,
            null,
            USER_ID);
    ReflectionTestUtils.setField(existingFutureItem, "id", existingItemId);
    ReflectionTestUtils.setField(existingFutureItem, "updatedAt", Instant.now());

    CurrentUserProvider userProvider = Mockito.mock(CurrentUserProvider.class);
    when(userProvider.getCurrentUserId()).thenReturn(USER_ID);
    when(tripRepository.findById(testTripId)).thenReturn(Optional.of(testTrip));
    when(dayRepository.findById(pastDayId)).thenReturn(Optional.of(pastDay));
    when(dayRepository.findById(todayDayId)).thenReturn(Optional.of(todayDay));
    when(dayRepository.findById(futureDayId)).thenReturn(Optional.of(futureDay));
    when(itemRepository.findById(existingItemId)).thenReturn(Optional.of(existingFutureItem));
    when(itemRepository.save(any(ItineraryItem.class)))
        .thenAnswer(
            inv -> {
              ItineraryItem saved = inv.getArgument(0, ItineraryItem.class);
              if (saved.getId() == null) {
                ReflectionTestUtils.setField(saved, "id", UUID.randomUUID());
              }
              return saved;
            });

    MockMvc mvc =
        MockMvcBuilders.standaloneSetup(new ItineraryController(itineraryService, userProvider))
            .setControllerAdvice(new GlobalExceptionHandler())
            .build();

    // Tạo điểm dừng ở ngày đã qua (11/12) -> 400
    mvc.perform(
            MockMvcRequestBuilders.post("/api/v1/itinerary/days/{dayId}/items", pastDayId)
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"customStopName\":\"Quá khứ\",\"stopDate\":\"2026-12-11\"}"))
        .andExpect(MockMvcResultMatchers.status().isBadRequest())
        .andExpect(
            MockMvcResultMatchers.jsonPath("$.detail")
                .value("Không thể thêm điểm dừng vào ngày đã qua"));

    // Chuyển/sửa điểm dừng về ngày đã qua (11/12) -> 400
    mvc.perform(
            MockMvcRequestBuilders.patch("/api/v1/itinerary/items/{itemId}", existingItemId)
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"dayId\":\"" + pastDayId + "\",\"stopDate\":\"2026-12-11\"}"))
        .andExpect(MockMvcResultMatchers.status().isBadRequest())
        .andExpect(
            MockMvcResultMatchers.jsonPath("$.detail")
                .value("Không thể thêm điểm dừng vào ngày đã qua"));

    // Tạo điểm dừng ở hôm nay (12/12) -> 201
    mvc.perform(
            MockMvcRequestBuilders.post("/api/v1/itinerary/days/{dayId}/items", todayDayId)
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"customStopName\":\"Hôm nay\",\"stopDate\":\"2026-12-12\"}"))
        .andExpect(MockMvcResultMatchers.status().isCreated());

    // Tạo điểm dừng ở tương lai (13/12) -> 201
    mvc.perform(
            MockMvcRequestBuilders.post("/api/v1/itinerary/days/{dayId}/items", futureDayId)
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"customStopName\":\"Tương lai\",\"stopDate\":\"2026-12-13\"}"))
        .andExpect(MockMvcResultMatchers.status().isCreated());
  }

  @Test
  @DisplayName(
      "Lỗi 2: Thêm điểm trùng tên (không phân biệt hoa thường/khoảng trắng) trong 10s → trả 200 bản đã có; sau 10s → tạo mới 201")
  void createItem_deduplicatesWithin10SecondsAndCreatesAfterWindow() throws Exception {
    Instant t0 = Instant.parse("2026-12-12T10:00:00Z");
    itineraryService.setClock(Clock.fixed(t0, ZoneId.of("Asia/Ho_Chi_Minh")));

    UUID testTripId = UUID.randomUUID();
    TripEntity testTrip =
        new TripEntity(
            USER_ID, "Chuyến Dedupe", LocalDate.of(2026, 12, 12), LocalDate.of(2026, 12, 14));
    ReflectionTestUtils.setField(testTrip, "id", testTripId);

    UUID dayId = UUID.randomUUID();
    ItineraryDay day = new ItineraryDay(testTripId, 1, LocalDate.of(2026, 12, 12));
    ReflectionTestUtils.setField(day, "id", dayId);

    List<ItineraryItem> stored = new java.util.ArrayList<>();
    when(tripRepository.findById(testTripId)).thenReturn(Optional.of(testTrip));
    when(dayRepository.findById(dayId)).thenReturn(Optional.of(day));
    when(itemRepository.findByDayIdOrderBySortOrderAsc(dayId))
        .thenAnswer(inv -> List.copyOf(stored));
    when(itemRepository.save(any(ItineraryItem.class)))
        .thenAnswer(
            inv -> {
              ItineraryItem saved = inv.getArgument(0, ItineraryItem.class);
              if (saved.getId() == null) {
                ReflectionTestUtils.setField(saved, "id", UUID.randomUUID());
              }
              stored.add(saved);
              return saved;
            });

    CurrentUserProvider userProvider = Mockito.mock(CurrentUserProvider.class);
    when(userProvider.getCurrentUserId()).thenReturn(USER_ID);
    MockMvc mvc =
        MockMvcBuilders.standaloneSetup(new ItineraryController(itineraryService, userProvider))
            .setControllerAdvice(new GlobalExceptionHandler())
            .build();

    // Lần 1 tại t0: tạo mới -> 201 Created
    mvc.perform(
            MockMvcRequestBuilders.post("/api/v1/itinerary/days/{dayId}/items", dayId)
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"customStopName\":\"  Chờ Đi  Chill Cafe  \"}"))
        .andExpect(MockMvcResultMatchers.status().isCreated());
    assertThat(stored).hasSize(1);
    UUID firstId = stored.get(0).getId();

    // Lần 2 tại t0 + 5s (trùng tên khác hoa thường & khoảng trắng) -> 200 OK trả đúng ID cũ, không
    // tạo thêm
    itineraryService.setClock(Clock.fixed(t0.plusSeconds(5), ZoneId.of("Asia/Ho_Chi_Minh")));
    mvc.perform(
            MockMvcRequestBuilders.post("/api/v1/itinerary/days/{dayId}/items", dayId)
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"customStopName\":\"chờ đi chill cafe\"}"))
        .andExpect(MockMvcResultMatchers.status().isOk())
        .andExpect(MockMvcResultMatchers.jsonPath("$.id").value(firstId.toString()));
    assertThat(stored).hasSize(1);

    // Lần 3 tại t0 + 11s (quá cửa sổ 10s) -> tạo mới 201 Created
    itineraryService.setClock(Clock.fixed(t0.plusSeconds(11), ZoneId.of("Asia/Ho_Chi_Minh")));
    mvc.perform(
            MockMvcRequestBuilders.post("/api/v1/itinerary/days/{dayId}/items", dayId)
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"customStopName\":\"chờ đi chill cafe\"}"))
        .andExpect(MockMvcResultMatchers.status().isCreated());
    assertThat(stored).hasSize(2);
  }
}
