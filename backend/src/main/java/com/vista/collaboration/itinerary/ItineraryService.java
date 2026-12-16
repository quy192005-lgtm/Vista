package com.vista.collaboration.itinerary;

import com.vista.budget.infrastructure.ExpenseRepository;
import com.vista.collaboration.exception.ConflictException;
import com.vista.collaboration.exception.ResourceNotFoundException;
import com.vista.destination.domain.Destination;
import com.vista.destination.repository.DestinationRepository;
import com.vista.notification.application.NotificationService;
import com.vista.notification.domain.NotificationType;
import com.vista.trip.application.TripAccessService;
import com.vista.trip.domain.TripEntity;
import com.vista.trip.domain.TripRepository;
import java.math.BigDecimal;
import java.time.Clock;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneId;
import java.time.format.DateTimeFormatter;
import java.time.temporal.ChronoUnit;
import java.util.ArrayList;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Objects;
import java.util.Set;
import java.util.UUID;
import java.util.function.Function;
import java.util.stream.Collectors;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@Transactional
public class ItineraryService {

  private final ItineraryDayRepository dayRepository;
  private final ItineraryItemRepository itemRepository;
  private final TripAccessService tripAccessService;
  private final TripRepository tripRepository;
  private final NotificationService notificationService;
  private final DestinationRepository destinationRepository;
  private final ExpenseRepository expenseRepository;

  @Autowired
  public ItineraryService(
      ItineraryDayRepository dayRepository,
      ItineraryItemRepository itemRepository,
      TripAccessService tripAccessService,
      TripRepository tripRepository,
      @Autowired(required = false) NotificationService notificationService,
      @Autowired(required = false) DestinationRepository destinationRepository,
      @Autowired(required = false) ExpenseRepository expenseRepository) {
    this.dayRepository = dayRepository;
    this.itemRepository = itemRepository;
    this.tripAccessService = tripAccessService;
    this.tripRepository = tripRepository;
    this.notificationService = notificationService;
    this.destinationRepository = destinationRepository;
    this.expenseRepository = expenseRepository;
  }

  public ItineraryService(
      ItineraryDayRepository dayRepository,
      ItineraryItemRepository itemRepository,
      TripAccessService tripAccessService,
      TripRepository tripRepository) {
    this(dayRepository, itemRepository, tripAccessService, tripRepository, null, null, null);
  }

  private static final DateTimeFormatter VI_DATE_FORMAT = DateTimeFormatter.ofPattern("dd/MM/yyyy");
  private static final ZoneId VIETNAM_ZONE = ZoneId.of("Asia/Ho_Chi_Minh");
  private static final long DEDUPE_WINDOW_SECONDS = 10L;

  private Clock clock = Clock.system(VIETNAM_ZONE);

  public void setClock(Clock clock) {
    this.clock = clock != null ? clock : Clock.system(VIETNAM_ZONE);
  }

  public record CreateItemResult(ItineraryItemResponse item, boolean deduplicated) {}

  // -- Itinerary Days ----------------------------------------------------

  public ItineraryDayResponse createDay(
      UUID tripId, UUID userId, CreateItineraryDayRequest request) {
    tripAccessService.requireMember(tripId, userId);

    if (request.getTripDate() != null && tripRepository != null) {
      tripRepository
          .findById(tripId)
          .ifPresent(trip -> validateDateWithinTrip(trip, request.getTripDate()));
    }

    if (dayRepository.existsByTripIdAndDayNumber(tripId, request.getDayNumber())) {
      throw new ConflictException(
          "Ngày số " + request.getDayNumber() + " đã tồn tại trong lịch trình chuyến đi");
    }

    ItineraryDay day = new ItineraryDay(tripId, request.getDayNumber(), request.getTripDate());
    ItineraryDay saved = dayRepository.save(day);

    notifyTripMembers(
        tripId, "Lịch trình đã thay đổi", "Một ngày mới đã được thêm vào lịch trình", userId);
    return ItineraryDayResponse.from(saved);
  }

  @Transactional(readOnly = true)
  public List<ItineraryDayResponse> getDays(UUID tripId, UUID userId) {
    tripAccessService.requireMember(tripId, userId);
    List<ItineraryDay> days = dayRepository.findByTripIdOrderByDayNumberAsc(tripId);
    Map<UUID, Destination> destinationsById = Map.of();
    if (destinationRepository != null && !days.isEmpty()) {
      Set<UUID> destIds =
          days.stream()
              .flatMap(d -> d.getItems().stream())
              .map(ItineraryItem::getDestinationId)
              .filter(Objects::nonNull)
              .collect(Collectors.toSet());
      if (!destIds.isEmpty()) {
        destinationsById =
            destinationRepository.findAllById(destIds).stream()
                .collect(Collectors.toMap(Destination::getId, Function.identity(), (a, b) -> a));
      }
    }
    Map<UUID, Destination> finalMap = destinationsById;
    return days.stream().map(d -> ItineraryDayResponse.from(d, finalMap)).toList();
  }

  // -- Itinerary Items ---------------------------------------------------

  public ItineraryItemResponse createItem(
      UUID dayId, UUID userId, CreateItineraryItemRequest request) {
    return createItemWithStatus(dayId, userId, request).item();
  }

  public CreateItemResult createItemWithStatus(
      UUID dayId, UUID userId, CreateItineraryItemRequest request) {
    ItineraryDay day = findDayOrThrow(dayId);
    tripAccessService.requireMember(day.getTripId(), userId);

    if (tripRepository != null) {
      tripRepository
          .findById(day.getTripId())
          .ifPresent(
              trip -> {
                if (request.getStopDate() != null) {
                  validateDateWithinTrip(trip, request.getStopDate());
                  if (day.getTripDate() != null
                      && !request.getStopDate().equals(day.getTripDate())) {
                    throw new IllegalArgumentException(
                        "Ngày của điểm dừng ("
                            + request.getStopDate().format(VI_DATE_FORMAT)
                            + ") không khớp với ngày lộ trình đã chọn ("
                            + day.getTripDate().format(VI_DATE_FORMAT)
                            + ").");
                  }
                }
                if (day.getTripDate() != null) {
                  validateDateWithinTrip(trip, day.getTripDate());
                }
              });
    }

    LocalDate effectiveDate =
        request.getStopDate() != null ? request.getStopDate() : day.getTripDate();
    validateDateNotInPast(effectiveDate);

    if (request.getStartTime() != null
        && request.getEndTime() != null
        && !request.getEndTime().isAfter(request.getStartTime())) {
      throw new IllegalArgumentException("Giờ kết thúc phải sau giờ bắt đầu");
    }

    ItineraryItem duplicate = findRecentDuplicateItem(day, request);
    if (duplicate != null) {
      return new CreateItemResult(ItineraryItemResponse.from(duplicate), true);
    }

    String cleanName =
        request.getCustomStopName() != null ? request.getCustomStopName().trim() : null;
    ItineraryItem item =
        new ItineraryItem(
            day,
            request.getDestinationId(),
            cleanName,
            request.getStartTime(),
            request.getEndTime(),
            request.getSortOrder(),
            request.getNote(),
            userId);
    item.setUpdatedAt(clock.instant());

    ItineraryItem saved = itemRepository.save(item);
    notifyTripMembers(
        day.getTripId(),
        "Lịch trình đã thay đổi",
        "Điểm dừng \"" + stopLabel(saved) + "\" đã được thêm vào lịch trình",
        userId);
    return new CreateItemResult(ItineraryItemResponse.from(saved), false);
  }

  public ItineraryItemResponse updateItem(
      UUID itemId, UUID userId, UpdateItineraryItemRequest request) {
    ItineraryItem item = findItemOrThrow(itemId);
    UUID tripId = item.getDay().getTripId();
    tripAccessService.requireMember(tripId, userId);

    // Optimistic concurrency check
    if (request.getExpectedUpdatedAt() != null) {
      long actual = item.getUpdatedAt().toEpochMilli();
      long expected = request.getExpectedUpdatedAt().toEpochMilli();
      if (actual != expected) {
        throw new ConflictException(
            "Dữ liệu lịch trình đã bị cập nhật bởi người khác (xung đột phiên bản)");
      }
    }

    TripEntity trip = tripRepository != null ? tripRepository.findById(tripId).orElse(null) : null;
    if (trip != null && request.getStopDate() != null) {
      validateDateWithinTrip(trip, request.getStopDate());
    }

    if (request.getDayId() != null && !request.getDayId().equals(item.getDay().getId())) {
      ItineraryDay targetDay = findDayOrThrow(request.getDayId());
      if (!tripId.equals(targetDay.getTripId())) {
        throw new IllegalArgumentException("Ngày lộ trình không thuộc chuyến đi hiện tại.");
      }
      if (trip != null && targetDay.getTripDate() != null) {
        validateDateWithinTrip(trip, targetDay.getTripDate());
      }
      if (request.getStopDate() != null
          && targetDay.getTripDate() != null
          && !request.getStopDate().equals(targetDay.getTripDate())) {
        throw new IllegalArgumentException(
            "Ngày của điểm dừng ("
                + request.getStopDate().format(VI_DATE_FORMAT)
                + ") không khớp với ngày lộ trình đã chọn ("
                + targetDay.getTripDate().format(VI_DATE_FORMAT)
                + ").");
      }
      item.setDay(targetDay);
    } else if (request.getStopDate() != null
        && (item.getDay().getTripDate() == null
            || !request.getStopDate().equals(item.getDay().getTripDate()))) {
      ItineraryDay targetDay = findOrCreateDayForDate(tripId, trip, request.getStopDate());
      item.setDay(targetDay);
    }

    if (trip != null && item.getDay().getTripDate() != null) {
      validateDateWithinTrip(trip, item.getDay().getTripDate());
    }

    LocalDate effectiveTargetDate =
        request.getStopDate() != null ? request.getStopDate() : item.getDay().getTripDate();
    validateDateNotInPast(effectiveTargetDate);

    var effectiveStart =
        request.getStartTime() != null ? request.getStartTime() : item.getStartTime();
    var effectiveEnd = request.getEndTime() != null ? request.getEndTime() : item.getEndTime();
    if (effectiveStart != null && effectiveEnd != null && !effectiveEnd.isAfter(effectiveStart)) {
      throw new IllegalArgumentException("Giờ kết thúc phải sau giờ bắt đầu");
    }

    if (request.getDestinationId() != null) item.setDestinationId(request.getDestinationId());
    if (request.getCustomStopName() != null) item.setCustomStopName(request.getCustomStopName());
    if (request.getStartTime() != null) item.setStartTime(request.getStartTime());
    if (request.getEndTime() != null) item.setEndTime(request.getEndTime());
    if (request.getSortOrder() != null) item.setSortOrder(request.getSortOrder());
    if (request.getNote() != null) item.setNote(request.getNote());
    item.setUpdatedBy(userId);
    item.setUpdatedAt(clock.instant());

    ItineraryItem saved = itemRepository.save(item);
    notifyTripMembers(
        tripId,
        "Lịch trình đã thay đổi",
        "Điểm dừng \"" + stopLabel(saved) + "\" đã được cập nhật",
        userId);
    return ItineraryItemResponse.from(saved);
  }

  public void deleteItem(UUID itemId, UUID userId) {
    ItineraryItem item = findItemOrThrow(itemId);
    UUID tripId = item.getDay().getTripId();
    tripAccessService.requireMember(tripId, userId);
    String label = stopLabel(item);
    itemRepository.delete(item);

    notifyTripMembers(
        tripId,
        "Lịch trình đã thay đổi",
        "Điểm dừng \"" + label + "\" đã được xóa khỏi lịch trình",
        userId);
  }

  // -- W3-TV3-03: Sap xep lai thu tu diem dung trong 1 ngay ----------------

  public List<ItineraryItemResponse> reorderItems(
      UUID dayId, UUID userId, ReorderItemsRequest request) {
    ItineraryDay day = findDayOrThrow(dayId);
    tripAccessService.requireMember(day.getTripId(), userId);

    List<UUID> orderedIds = request.orderedItemIds();
    if (orderedIds == null || orderedIds.isEmpty()) {
      throw new ConflictException("Danh sách thứ tự không được rỗng");
    }

    for (int i = 0; i < orderedIds.size(); i++) {
      UUID itemId = orderedIds.get(i);
      ItineraryItem item =
          itemRepository
              .findById(itemId)
              .orElseThrow(
                  () -> new ResourceNotFoundException("Không tìm thấy điểm dừng: " + itemId));
      if (!item.getDay().getId().equals(dayId)) {
        throw new ConflictException("Điểm dừng " + itemId + " không thuộc ngày " + dayId);
      }
      item.setSortOrder(i);
      item.setUpdatedBy(userId);
      item.setUpdatedAt(Instant.now());
      itemRepository.save(item);
    }

    notifyTripMembers(
        day.getTripId(),
        "Lịch trình đã thay đổi",
        "Thứ tự các điểm dừng trong ngày đã được sắp xếp lại",
        userId);

    return itemRepository.findByDayIdOrderBySortOrderAsc(dayId).stream()
        .map(ItineraryItemResponse::from)
        .toList();
  }

  // -- W5-TV3-04: Luu goi y AI vao lich trinh (Diem tich hop TV4) -----------

  public ItineraryItemResponse createAiItem(
      UUID tripId, UUID userId, CreateAiItineraryItemRequest request, boolean confirmedParam) {
    boolean isConfirmed =
        confirmedParam || (request.getConfirmed() != null && request.getConfirmed());
    if (!isConfirmed) {
      throw new IllegalArgumentException(
          "Chưa xác nhận gợi ý AI - yêu cầu confirmed = true để lưu vào lịch trình");
    }

    tripAccessService.requireMember(tripId, userId);
    ItineraryDay day = findDayOrThrow(request.getDayId());
    if (!day.getTripId().equals(tripId)) {
      throw new ConflictException(
          "Ngày lịch trình " + request.getDayId() + " không thuộc chuyến đi " + tripId);
    }
    if (day.getTripDate() != null && tripRepository != null) {
      tripRepository
          .findById(tripId)
          .ifPresent(trip -> validateDateWithinTrip(trip, day.getTripDate()));
    }
    validateDateNotInPast(day.getTripDate());

    if (request.getStartTime() != null
        && request.getEndTime() != null
        && !request.getEndTime().isAfter(request.getStartTime())) {
      throw new IllegalArgumentException("Giờ kết thúc phải sau giờ bắt đầu");
    }

    ItineraryItem item =
        new ItineraryItem(
            day,
            request.getDestinationId(),
            request.getCustomStopName(),
            request.getStartTime(),
            request.getEndTime(),
            request.getSortOrder(),
            request.getNote(),
            userId);
    item.setSource("AI_SUGGESTED");

    ItineraryItem saved = itemRepository.save(item);

    notifyTripMembers(
        tripId,
        "Lịch trình đã thay đổi",
        "Gợi ý AI \"" + stopLabel(saved) + "\" đã được thêm vào lịch trình",
        userId);

    return ItineraryItemResponse.from(saved);
  }

  // -- W4-TV3-04 & W5-TV3-01: Validate lich trinh + canh bao ngan sach ------

  @Transactional(readOnly = true)
  public List<ItineraryValidationWarning> validateItinerary(UUID tripId, UUID userId) {
    tripAccessService.requireMember(tripId, userId);

    TripEntity trip =
        tripRepository
            .findById(tripId)
            .orElseThrow(
                () -> new ResourceNotFoundException("Không tìm thấy chuyến đi: " + tripId));

    List<ItineraryDay> days = dayRepository.findByTripIdOrderByDayNumberAsc(tripId);
    List<ItineraryValidationWarning> warnings = new ArrayList<>();

    // 1. Kiểm tra ngày ngoài khoảng chuyến đi và trùng giờ
    for (ItineraryDay day : days) {
      if (day.getTripDate() != null) {
        if (day.getTripDate().isBefore(trip.getStartDate())
            || day.getTripDate().isAfter(trip.getEndDate())) {
          warnings.add(
              new ItineraryValidationWarning(
                  "OUT_OF_TRIP_DATE",
                  day.getId(),
                  null,
                  "Ngày "
                      + day.getTripDate()
                      + " (ngày "
                      + day.getDayNumber()
                      + ") nằm ngoài khoảng chuyến đi "
                      + trip.getStartDate()
                      + " - "
                      + trip.getEndDate()));
        }
      }

      List<ItineraryItem> items = itemRepository.findByDayIdOrderBySortOrderAsc(day.getId());

      List<ItineraryItem> timedItems =
          items.stream()
              .filter(it -> it.getStartTime() != null && it.getEndTime() != null)
              .toList();

      for (ItineraryItem item : items) {
        if (item.getStartTime() != null
            && item.getEndTime() != null
            && !item.getEndTime().isAfter(item.getStartTime())) {
          warnings.add(
              new ItineraryValidationWarning(
                  "INVALID_TIME_RANGE",
                  day.getId(),
                  item.getId(),
                  "Điểm dừng \""
                      + stopLabel(item)
                      + "\" có giờ kết thúc ("
                      + item.getEndTime()
                      + ") không sau giờ bắt đầu ("
                      + item.getStartTime()
                      + ")"));
        }
      }

      for (int i = 0; i < timedItems.size(); i++) {
        ItineraryItem a = timedItems.get(i);
        if (!a.getEndTime().isAfter(a.getStartTime())) continue;

        for (int j = i + 1; j < timedItems.size(); j++) {
          ItineraryItem b = timedItems.get(j);
          if (!b.getEndTime().isAfter(b.getStartTime())) continue;

          if (a.getStartTime().isBefore(b.getEndTime())
              && b.getStartTime().isBefore(a.getEndTime())) {
            warnings.add(
                new ItineraryValidationWarning(
                    "TIME_OVERLAP",
                    day.getId(),
                    a.getId(),
                    "Điểm dừng \""
                        + stopLabel(a)
                        + "\" ("
                        + a.getStartTime()
                        + "-"
                        + a.getEndTime()
                        + ") chồng giờ với \""
                        + stopLabel(b)
                        + "\" ("
                        + b.getStartTime()
                        + "-"
                        + b.getEndTime()
                        + ")"));
          }
        }
      }
    }

    // 2. W5-TV3-01: Kiểm tra cảnh báo ngân sách
    if (trip.getBudgetTotal() != null && trip.getBudgetTotal().compareTo(BigDecimal.ZERO) > 0) {
      BigDecimal totalExpenses =
          expenseRepository != null ? expenseRepository.sumAmountByTripId(tripId) : BigDecimal.ZERO;
      if (totalExpenses == null) totalExpenses = BigDecimal.ZERO;

      BigDecimal runningTotal = totalExpenses;
      boolean budgetWarningEmitted = false;

      if (runningTotal.compareTo(trip.getBudgetTotal()) > 0) {
        BigDecimal excess = runningTotal.subtract(trip.getBudgetTotal());
        warnings.add(
            new ItineraryValidationWarning(
                "BUDGET_EXCEEDED",
                null,
                null,
                "Tổng chi phí phát sinh thực tế ("
                    + runningTotal
                    + " "
                    + trip.getCurrency()
                    + ") đã vượt ngân sách chuyến ("
                    + trip.getBudgetTotal()
                    + " "
                    + trip.getCurrency()
                    + "), vượt "
                    + excess
                    + " "
                    + trip.getCurrency()));
        budgetWarningEmitted = true;
      }

      for (ItineraryDay day : days) {
        List<ItineraryItem> items = itemRepository.findByDayIdOrderBySortOrderAsc(day.getId());
        for (ItineraryItem item : items) {
          BigDecimal stopCost = BigDecimal.ZERO;
          if (item.getDestinationId() != null && destinationRepository != null) {
            var destOpt = destinationRepository.findById(item.getDestinationId());
            if (destOpt.isPresent()) {
              Destination d = destOpt.get();
              if (d.getPriceMax() != null) {
                stopCost = d.getPriceMax();
              } else if (d.getPriceMin() != null) {
                stopCost = d.getPriceMin();
              }
            }
          }
          runningTotal = runningTotal.add(stopCost);
          if (!budgetWarningEmitted && runningTotal.compareTo(trip.getBudgetTotal()) > 0) {
            BigDecimal excess = runningTotal.subtract(trip.getBudgetTotal());
            warnings.add(
                new ItineraryValidationWarning(
                    "BUDGET_EXCEEDED",
                    day.getId(),
                    item.getId(),
                    "Tổng chi phí dự kiến lịch trình ("
                        + runningTotal
                        + " "
                        + trip.getCurrency()
                        + ") vượt ngân sách chuyến ("
                        + trip.getBudgetTotal()
                        + " "
                        + trip.getCurrency()
                        + ") tại điểm dừng \""
                        + stopLabel(item)
                        + "\", vượt "
                        + excess
                        + " "
                        + trip.getCurrency()));
            budgetWarningEmitted = true;
          }
        }
      }
    }

    return warnings;
  }

  private void notifyTripMembers(UUID tripId, String title, String body, UUID excludeUserId) {
    if (notificationService != null && tripId != null) {
      try {
        notificationService.notifyTripMembers(
            tripId, title, body, NotificationType.ITINERARY_CHANGED.name(), excludeUserId);
      } catch (Exception e) {
        // Log và không chặn luồng chính nếu notification gặp lỗi
      }
    }
  }

  private static String stopLabel(ItineraryItem item) {
    if (item.getCustomStopName() != null) return item.getCustomStopName();
    if (item.getDestinationId() != null) return item.getDestinationId().toString();
    return item.getId().toString();
  }

  // -- Private helpers ---------------------------------------------------

  private LocalDate todayVietnam() {
    return LocalDate.now(clock.withZone(VIETNAM_ZONE));
  }

  private void validateDateNotInPast(LocalDate targetDate) {
    if (targetDate != null && targetDate.isBefore(todayVietnam())) {
      throw new IllegalArgumentException("Không thể thêm điểm dừng vào ngày đã qua");
    }
  }

  private static String normalizeStopName(String name) {
    if (name == null) return "";
    return name.trim().replaceAll("\\s+", " ").toLowerCase(Locale.ROOT);
  }

  private ItineraryItem findRecentDuplicateItem(
      ItineraryDay day, CreateItineraryItemRequest request) {
    String incomingName = normalizeStopName(request.getCustomStopName());
    UUID incomingDestId = request.getDestinationId();
    if (incomingName.isEmpty() && incomingDestId == null) {
      return null;
    }

    Instant cutoff = clock.instant().minusSeconds(DEDUPE_WINDOW_SECONDS);
    List<ItineraryDay> candidateDays = new ArrayList<>();
    candidateDays.add(day);
    if (day.getTripDate() != null && dayRepository != null) {
      List<ItineraryDay> tripDays = dayRepository.findByTripIdOrderByDayNumberAsc(day.getTripId());
      if (tripDays != null) {
        for (ItineraryDay d : tripDays) {
          if (d != null
              && d.getId() != null
              && !d.getId().equals(day.getId())
              && day.getTripDate().equals(d.getTripDate())) {
            candidateDays.add(d);
          }
        }
      }
    }

    for (ItineraryDay candidateDay : candidateDays) {
      List<ItineraryItem> existingItems =
          itemRepository.findByDayIdOrderBySortOrderAsc(candidateDay.getId());
      if (existingItems == null) continue;
      for (ItineraryItem existing : existingItems) {
        Instant existingTime = existing.getUpdatedAt();
        if (existingTime == null || existingTime.isBefore(cutoff)) {
          continue;
        }
        if (!incomingName.isEmpty()) {
          if (incomingName.equals(normalizeStopName(existing.getCustomStopName()))) {
            return existing;
          }
        } else if (incomingDestId != null && incomingDestId.equals(existing.getDestinationId())) {
          return existing;
        }
      }
    }
    return null;
  }

  private void validateDateWithinTrip(TripEntity trip, LocalDate targetDate) {
    if (trip == null || targetDate == null) return;
    LocalDate start = trip.getStartDate();
    LocalDate end = trip.getEndDate();
    boolean beforeStart = start != null && targetDate.isBefore(start);
    boolean afterEnd = end != null && targetDate.isAfter(end);
    if (beforeStart || afterEnd) {
      String startStr = start != null ? start.format(VI_DATE_FORMAT) : "?";
      String endStr = end != null ? end.format(VI_DATE_FORMAT) : "?";
      throw new IllegalArgumentException(
          "Ngày của điểm dừng phải nằm trong thời gian chuyến đi ("
              + startStr
              + " – "
              + endStr
              + ").");
    }
  }

  private ItineraryDay findOrCreateDayForDate(UUID tripId, TripEntity trip, LocalDate targetDate) {
    List<ItineraryDay> existingDays = dayRepository.findByTripIdOrderByDayNumberAsc(tripId);
    for (ItineraryDay existing : existingDays) {
      if (targetDate.equals(existing.getTripDate())) {
        return existing;
      }
    }
    int dayNumber =
        (trip != null && trip.getStartDate() != null)
            ? (int) ChronoUnit.DAYS.between(trip.getStartDate(), targetDate) + 1
            : existingDays.size() + 1;
    if (dayNumber < 1) dayNumber = 1;
    return dayRepository.save(new ItineraryDay(tripId, dayNumber, targetDate));
  }

  private ItineraryDay findDayOrThrow(UUID dayId) {
    return dayRepository
        .findById(dayId)
        .orElseThrow(
            () -> new ResourceNotFoundException("Không tìm thấy ngày lịch trình với ID: " + dayId));
  }

  private ItineraryItem findItemOrThrow(UUID itemId) {
    return itemRepository
        .findById(itemId)
        .orElseThrow(
            () -> new ResourceNotFoundException("Không tìm thấy mục lịch trình với ID: " + itemId));
  }
}
