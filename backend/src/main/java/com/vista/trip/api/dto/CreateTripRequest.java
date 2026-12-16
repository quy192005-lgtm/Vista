package com.vista.trip.api.dto;

import com.vista.trip.domain.TripVisibility;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.UUID;

public record CreateTripRequest(
    @NotBlank(message = "Tên chuyến đi không được để trống") @Size(max = 200, message = "Tên chuyến đi tối đa 200 ký tự") String title,
    @NotNull(message = "Ngày bắt đầu không được để trống") LocalDate startDate,
    @NotNull(message = "Ngày kết thúc không được để trống") LocalDate endDate,
    String destinationSummary,
    BigDecimal budgetTotal,

    /** Mã tiền tệ ISO 4217, mặc định VND. */
    String currency,

    /** Chế độ hiển thị chuyến đi (PRIVATE hoặc PUBLIC), mặc định PRIVATE. */
    TripVisibility visibility,

    /** ID địa điểm cụ thể (tùy chọn) để lấy chính xác ảnh bìa từ database. */
    UUID destinationId,

    /** URL ảnh bìa tùy chọn; nếu trống backend sẽ tự lấy từ bảng destinations. */
    String coverImageUrl) {

  public CreateTripRequest(
      String title,
      LocalDate startDate,
      LocalDate endDate,
      String destinationSummary,
      BigDecimal budgetTotal,
      String currency) {
    this(title, startDate, endDate, destinationSummary, budgetTotal, currency, null, null, null);
  }

  public CreateTripRequest(
      String title,
      LocalDate startDate,
      LocalDate endDate,
      String destinationSummary,
      BigDecimal budgetTotal,
      String currency,
      TripVisibility visibility) {
    this(
        title,
        startDate,
        endDate,
        destinationSummary,
        budgetTotal,
        currency,
        visibility,
        null,
        null);
  }
}
