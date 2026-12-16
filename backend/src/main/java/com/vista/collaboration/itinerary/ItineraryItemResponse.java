package com.vista.collaboration.itinerary;

import com.vista.destination.domain.Destination;
import com.vista.destination.domain.DestinationImage;
import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalTime;
import java.util.Comparator;
import java.util.UUID;

public record ItineraryItemResponse(
    UUID id,
    UUID dayId,
    UUID destinationId,
    String customStopName,
    LocalTime startTime,
    LocalTime endTime,
    Integer sortOrder,
    String note,
    String source,
    UUID updatedBy,
    Instant updatedAt,
    Long version,
    String destinationName,
    Long costVnd,
    String photoUrl,
    String category,
    String destinationImageUrl,
    BigDecimal destinationPriceMin,
    BigDecimal destinationPriceMax,
    String destinationCategory,
    Double latitude,
    Double longitude) {

  public ItineraryItemResponse(
      UUID id,
      UUID dayId,
      UUID destinationId,
      String customStopName,
      LocalTime startTime,
      LocalTime endTime,
      Integer sortOrder,
      String note,
      String source,
      UUID updatedBy,
      Instant updatedAt,
      Long version) {
    this(
        id,
        dayId,
        destinationId,
        customStopName,
        startTime,
        endTime,
        sortOrder,
        note,
        source,
        updatedBy,
        updatedAt,
        version,
        null,
        null,
        null,
        null,
        null,
        null,
        null,
        null,
        null,
        null);
  }

  public static ItineraryItemResponse from(ItineraryItem item) {
    return from(item, null);
  }

  public static ItineraryItemResponse from(ItineraryItem item, Destination dest) {
    String destName = dest != null ? dest.getName() : null;
    String destImageUrl = null;
    if (dest != null && dest.getImages() != null && !dest.getImages().isEmpty()) {
      destImageUrl =
          dest.getImages().stream()
              .min(Comparator.comparingInt(DestinationImage::getSortOrder))
              .map(DestinationImage::getStoragePath)
              .orElse(null);
    }
    String destCategory =
        dest != null && dest.getCategory() != null ? dest.getCategory().getName() : null;
    Double lat =
        dest != null && dest.getLatitude() != null ? dest.getLatitude().doubleValue() : null;
    Double lon =
        dest != null && dest.getLongitude() != null ? dest.getLongitude().doubleValue() : null;
    return new ItineraryItemResponse(
        item.getId(),
        item.getDay() != null ? item.getDay().getId() : null,
        item.getDestinationId(),
        item.getCustomStopName(),
        item.getStartTime(),
        item.getEndTime(),
        item.getSortOrder(),
        item.getNote(),
        item.getSource(),
        item.getUpdatedBy(),
        item.getUpdatedAt(),
        item.getVersion(),
        destName,
        item.getCostVnd(),
        item.getPhotoUrl(),
        item.getCategory(),
        destImageUrl,
        dest != null ? dest.getPriceMin() : null,
        dest != null ? dest.getPriceMax() : null,
        destCategory,
        lat,
        lon);
  }
}
