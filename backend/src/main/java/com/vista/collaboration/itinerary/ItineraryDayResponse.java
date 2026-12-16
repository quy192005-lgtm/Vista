package com.vista.collaboration.itinerary;

import com.vista.destination.domain.Destination;
import java.time.Instant;
import java.time.LocalDate;
import java.util.List;
import java.util.Map;
import java.util.UUID;

public record ItineraryDayResponse(
    UUID id,
    UUID tripId,
    Integer dayNumber,
    LocalDate tripDate,
    List<ItineraryItemResponse> items,
    Instant createdAt,
    Instant updatedAt,
    Long version) {

  public static ItineraryDayResponse from(ItineraryDay day) {
    return from(day, Map.of());
  }

  public static ItineraryDayResponse from(ItineraryDay day, Map<UUID, Destination> destinationsById) {
    List<ItineraryItemResponse> itemResponses =
        day.getItems().stream()
            .map(
                item -> {
                  Destination dest =
                      item.getDestinationId() != null && destinationsById != null
                          ? destinationsById.get(item.getDestinationId())
                          : null;
                  return ItineraryItemResponse.from(item, dest);
                })
            .toList();
    return new ItineraryDayResponse(
        day.getId(),
        day.getTripId(),
        day.getDayNumber(),
        day.getTripDate(),
        itemResponses,
        day.getCreatedAt(),
        day.getUpdatedAt(),
        day.getVersion());
  }
}
