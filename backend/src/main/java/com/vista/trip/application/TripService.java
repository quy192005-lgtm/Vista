package com.vista.trip.application;

import com.vista.ai.util.ProvinceAliasResolver;
import com.vista.common.audit.AuditLogService;
import com.vista.destination.domain.DestinationImage;
import com.vista.destination.repository.DestinationRepository;
import com.vista.trip.api.dto.CreateTripRequest;
import com.vista.trip.api.dto.TripResponse;
import com.vista.trip.api.dto.UpdateTripRequest;
import com.vista.trip.domain.TripEntity;
import com.vista.trip.domain.TripMemberEntity;
import com.vista.trip.domain.TripMemberRepository;
import com.vista.trip.domain.TripMemberRole;
import com.vista.trip.domain.TripMemberStatus;
import com.vista.trip.domain.TripRepository;
import java.util.List;
import java.util.UUID;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Isolation;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

@Service
@Transactional
public class TripService {

  private final TripRepository tripRepository;
  private final TripMemberRepository tripMemberRepository;
  private final TripAccessService tripAccessService;
  private final AuditLogService auditLogService;
  private final TripSettlementChecker tripSettlementChecker;
  private final DestinationRepository destinationRepository;

  public TripService(
      TripRepository tripRepository,
      TripMemberRepository tripMemberRepository,
      TripAccessService tripAccessService) {
    this(tripRepository, tripMemberRepository, tripAccessService, null, null, null);
  }

  public TripService(
      TripRepository tripRepository,
      TripMemberRepository tripMemberRepository,
      TripAccessService tripAccessService,
      AuditLogService auditLogService) {
    this(tripRepository, tripMemberRepository, tripAccessService, auditLogService, null, null);
  }

  public TripService(
      TripRepository tripRepository,
      TripMemberRepository tripMemberRepository,
      TripAccessService tripAccessService,
      AuditLogService auditLogService,
      TripSettlementChecker tripSettlementChecker) {
    this(
        tripRepository,
        tripMemberRepository,
        tripAccessService,
        auditLogService,
        tripSettlementChecker,
        null);
  }

  @org.springframework.beans.factory.annotation.Autowired
  public TripService(
      TripRepository tripRepository,
      TripMemberRepository tripMemberRepository,
      TripAccessService tripAccessService,
      @org.springframework.beans.factory.annotation.Autowired(required = false)
          AuditLogService auditLogService,
      @org.springframework.beans.factory.annotation.Autowired(required = false)
          TripSettlementChecker tripSettlementChecker,
      @org.springframework.beans.factory.annotation.Autowired(required = false)
          DestinationRepository destinationRepository) {
    this.tripRepository = tripRepository;
    this.tripMemberRepository = tripMemberRepository;
    this.tripAccessService = tripAccessService;
    this.auditLogService = auditLogService;
    this.tripSettlementChecker = tripSettlementChecker;
    this.destinationRepository = destinationRepository;
  }

  /** Tạo trip mới — owner tự động trở thành thành viên OWNER. */
  public TripResponse createTrip(UUID ownerId, CreateTripRequest request) {
    if (request.endDate() != null
        && request.startDate() != null
        && request.endDate().isBefore(request.startDate())) {
      throw new ResponseStatusException(
          HttpStatus.BAD_REQUEST, "Ngày kết thúc phải sau hoặc bằng ngày bắt đầu");
    }

    TripEntity trip =
        new TripEntity(ownerId, request.title(), request.startDate(), request.endDate());
    if (request.destinationSummary() != null)
      trip.setDestinationSummary(request.destinationSummary());
    if (request.budgetTotal() != null) trip.setBudgetTotal(request.budgetTotal());
    if (request.currency() != null && !request.currency().isBlank())
      trip.setCurrency(request.currency());
    if (request.visibility() != null) trip.setVisibility(request.visibility());

    String resolvedCover =
        (request.coverImageUrl() != null && !request.coverImageUrl().isBlank())
            ? request.coverImageUrl().trim()
            : resolveCoverImageUrl(request.destinationId(), request.destinationSummary());
    if (resolvedCover != null && !resolvedCover.isBlank()) {
      trip.setCoverImageUrl(resolvedCover);
    }

    TripEntity saved = tripRepository.save(trip);

    // Owner cũng là member đầu tiên với role OWNER
    TripMemberEntity ownerMember = new TripMemberEntity(saved, ownerId, TripMemberRole.OWNER);
    tripMemberRepository.save(ownerMember);

    return toTripResponse(tripRepository.findById(saved.getId()).orElseThrow());
  }

  /** Lấy thông tin trip — chỉ member hoặc owner mới xem được. */
  @Transactional(readOnly = true)
  public TripResponse getTrip(UUID tripId, UUID requesterId) {
    tripAccessService.requireMember(tripId, requesterId);
    TripEntity trip = findTripOrThrow(tripId);
    return toTripResponse(trip);
  }

  /** Lấy danh sách trip của user hiện tại (owner + member). */
  @Transactional(readOnly = true)
  public List<TripResponse> getMyTrips(UUID userId) {
    return tripRepository.findAllAccessibleByUser(userId).stream()
        .map(this::toTripResponse)
        .toList();
  }

  /** Cập nhật trip — chỉ owner mới được phép. */
  public TripResponse updateTrip(UUID tripId, UUID requesterId, UpdateTripRequest request) {
    tripAccessService.requireOwner(tripId, requesterId);
    TripEntity trip = findTripOrThrow(tripId);

    if (request.title() != null) trip.setTitle(request.title());
    if (request.startDate() != null) trip.setStartDate(request.startDate());
    if (request.endDate() != null) trip.setEndDate(request.endDate());
    if (request.destinationSummary() != null)
      trip.setDestinationSummary(request.destinationSummary());
    if (request.budgetTotal() != null) trip.setBudgetTotal(request.budgetTotal());
    if (request.currency() != null && !request.currency().isBlank())
      trip.setCurrency(request.currency());
    if (request.status() != null) trip.setStatus(request.status());
    if (request.visibility() != null) trip.setVisibility(request.visibility());

    if (request.coverImageUrl() != null && !request.coverImageUrl().isBlank()) {
      trip.setCoverImageUrl(request.coverImageUrl().trim());
    } else if (request.destinationId() != null || request.destinationSummary() != null) {
      String summary =
          request.destinationSummary() != null
              ? request.destinationSummary()
              : trip.getDestinationSummary();
      String resolvedCover = resolveCoverImageUrl(request.destinationId(), summary);
      if (resolvedCover != null && !resolvedCover.isBlank()) {
        trip.setCoverImageUrl(resolvedCover);
      }
    }

    return toTripResponse(tripRepository.save(trip));
  }

  private TripResponse toTripResponse(TripEntity trip) {
    String cover = trip.getCoverImageUrl();
    if ((cover == null || cover.isBlank()) && trip.getDestinationSummary() != null) {
      cover = resolveCoverImageUrl(null, trip.getDestinationSummary());
    }
    return TripResponse.from(trip, cover);
  }

  private String resolveCoverImageUrl(UUID destinationId, String destinationSummary) {
    if (destinationRepository == null) {
      return null;
    }
    try {
      if (destinationId != null) {
        var exact = destinationRepository.findByIdWithDetails(destinationId);
        if (exact.isPresent()) {
          String img =
              exact.get().getImages().stream()
                  .map(DestinationImage::getStoragePath)
                  .filter(p -> p != null && !p.isBlank())
                  .findFirst()
                  .orElse(null);
          if (img != null) {
            return img;
          }
        }
      }

      if (destinationSummary == null || destinationSummary.isBlank()) {
        return null;
      }

      String trimmed = destinationSummary.trim();
      var byFullName = destinationRepository.findTopPublishedImageByName(trimmed);
      if (byFullName.isPresent() && !byFullName.get().isBlank()) {
        return byFullName.get();
      }

      String[] parts = trimmed.split("[,\\-–|/]+");
      for (String rawPart : parts) {
        String part = rawPart.trim();
        if (part.length() < 2) continue;
        var byPartName = destinationRepository.findTopPublishedImageByName(part);
        if (byPartName.isPresent() && !byPartName.get().isBlank()) {
          return byPartName.get();
        }
      }

      String canonicalProvince = ProvinceAliasResolver.resolveProvinceName(trimmed);
      if (canonicalProvince != null && !canonicalProvince.isBlank()) {
        var byProvince = destinationRepository.findTopPublishedImageByProvince(canonicalProvince);
        if (byProvince.isPresent() && !byProvince.get().isBlank()) {
          return byProvince.get();
        }
      }

      for (String rawPart : parts) {
        String part = rawPart.trim();
        if (part.length() < 2) continue;
        var byPartProv = destinationRepository.findTopPublishedImageByProvince(part);
        if (byPartProv.isPresent() && !byPartProv.get().isBlank()) {
          return byPartProv.get();
        }
      }
    } catch (Exception ignored) {
      // Non-fatal: fallback gracefully if destination lookup fails
    }
    return null;
  }

  /** Xóa trip — chỉ owner mới được phép, chặn xóa khi còn công nợ (TV4/TV2). */
  public void deleteTrip(UUID tripId, UUID requesterId) {
    tripAccessService.requireOwner(tripId, requesterId);
    TripEntity trip = findTripOrThrow(tripId);

    // Kiểm tra ràng buộc công nợ trước khi xóa (bảo vệ dữ liệu Thủ quỹ của TV4)
    if (tripSettlementChecker != null && tripSettlementChecker.hasUnsettledDebts(tripId)) {
      throw new ResponseStatusException(
          HttpStatus.CONFLICT,
          "Không thể xóa chuyến đi khi còn khoản chi tiêu hoặc công nợ chưa quyết toán. "
              + "Vui lòng quyết toán toàn bộ tại mục Thủ quỹ trước khi xóa.");
    }

    tripRepository.delete(trip);
    if (auditLogService != null) {
      auditLogService.logAction(
          requesterId,
          "DELETE_TRIP",
          "TRIP",
          tripId.toString(),
          "{\"title\":\"" + trip.getTitle() + "\"}");
    }
  }

  /** Xóa thành viên khỏi trip — chỉ owner hoặc chính họ mới được phép. */
  public void removeMember(UUID tripId, UUID targetUserId, UUID requesterId) {
    boolean isOwner = tripAccessService.isOwner(tripId, requesterId);
    boolean isSelf = requesterId.equals(targetUserId);

    if (!isOwner && !isSelf) {
      throw new AccessDeniedException("Bạn không có quyền xóa thành viên này");
    }
    // Owner không thể tự xóa chính mình
    if (isSelf && isOwner) {
      throw new ResponseStatusException(
          HttpStatus.BAD_REQUEST, "Chủ sở hữu không thể tự rời khỏi chuyến đi");
    }

    TripMemberEntity member =
        tripMemberRepository
            .findByTripIdAndUserId(tripId, targetUserId)
            .orElseThrow(
                () ->
                    new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "Không tìm thấy thành viên trong chuyến đi"));
    member.setStatus(TripMemberStatus.REMOVED);
    tripMemberRepository.save(member);
    if (auditLogService != null) {
      auditLogService.logAction(
          requesterId,
          "REMOVE_MEMBER",
          "TRIP",
          tripId.toString(),
          "{\"removedUserId\":\"" + targetUserId + "\"}");
    }
  }

  /** Rời khỏi trip (TV2 W4) — chỉ member tự rời, owner phải chuyển quyền trước. */
  public void leaveTrip(UUID tripId, UUID userId) {
    boolean isOwner = tripAccessService.isOwner(tripId, userId);
    if (isOwner) {
      throw new ResponseStatusException(
          HttpStatus.CONFLICT,
          "Chủ sở hữu không thể tự rời chuyến đi. Vui lòng chuyển quyền trước.");
    }
    tripAccessService.requireMember(tripId, userId);

    TripMemberEntity member =
        tripMemberRepository
            .findByTripIdAndUserId(tripId, userId)
            .orElseThrow(
                () ->
                    new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "Không tìm thấy thành viên trong chuyến đi"));
    member.setStatus(TripMemberStatus.REMOVED);
    tripMemberRepository.save(member);
    if (auditLogService != null) {
      auditLogService.logAction(
          userId, "LEAVE_TRIP", "TRIP", tripId.toString(), "{\"userId\":\"" + userId + "\"}");
    }
  }

  /**
   * Chuyển quyền Owner (TV2 W4 / BR-01) — chỉ owner hiện tại mới được phép chuyển cho một active
   * member. Sử dụng isolation = SERIALIZABLE và flush tuần tự để chống Race Condition và đảm bảo
   * invariant chỉ duy nhất 1 OWNER tồn tại tại mọi thời điểm.
   */
  @Transactional(isolation = Isolation.SERIALIZABLE)
  public TripResponse transferOwner(UUID tripId, UUID currentUserId, UUID newOwnerId) {
    if (currentUserId.equals(newOwnerId)) {
      throw new ResponseStatusException(
          HttpStatus.BAD_REQUEST, "Bạn đã là chủ sở hữu hiện tại của chuyến đi");
    }

    tripAccessService.requireOwner(tripId, currentUserId);

    TripEntity trip = findTripOrThrow(tripId);

    TripMemberEntity newOwnerMember =
        tripMemberRepository
            .findByTripIdAndUserId(tripId, newOwnerId)
            .orElseThrow(
                () ->
                    new ResponseStatusException(
                        HttpStatus.BAD_REQUEST,
                        "Người nhận quyền phải là thành viên của chuyến đi"));

    if (newOwnerMember.getStatus() != TripMemberStatus.ACTIVE) {
      throw new ResponseStatusException(
          HttpStatus.BAD_REQUEST, "Người nhận quyền phải là thành viên đang hoạt động");
    }

    TripMemberEntity oldOwnerMember =
        tripMemberRepository
            .findByTripIdAndUserId(tripId, currentUserId)
            .orElseThrow(
                () ->
                    new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Không tìm thấy bản ghi thành viên của chủ sở hữu hiện tại"));

    // 1. Demote old owner to VIEWER first and flush to avoid violating uq_trip_single_active_owner
    oldOwnerMember.setRole(TripMemberRole.VIEWER);
    tripMemberRepository.saveAndFlush(oldOwnerMember);

    // 2. Promote new owner to OWNER and flush
    newOwnerMember.setRole(TripMemberRole.OWNER);
    tripMemberRepository.saveAndFlush(newOwnerMember);

    // 3. Update trip ownerId
    trip.setOwnerId(newOwnerId);
    TripEntity savedTrip = tripRepository.saveAndFlush(trip);

    if (auditLogService != null) {
      auditLogService.logAction(
          currentUserId,
          "TRANSFER_OWNER",
          "TRIP",
          tripId.toString(),
          String.format(
              "{\"oldOwnerId\":\"%s\",\"newOwnerId\":\"%s\"}", currentUserId, newOwnerId));
    }

    return TripResponse.from(savedTrip);
  }

  // ── Private helpers ────────────────────────────────────────────────────────

  private TripEntity findTripOrThrow(UUID tripId) {
    return tripRepository
        .findById(tripId)
        .orElseThrow(
            () ->
                new ResponseStatusException(
                    HttpStatus.NOT_FOUND, "Không tìm thấy chuyến đi với ID: " + tripId));
  }
}
