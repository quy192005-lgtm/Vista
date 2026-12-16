package com.vista.collaboration.invitation;

import com.vista.common.security.CurrentUserProvider;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import java.util.List;
import java.util.UUID;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1")
@Tag(name = "Invitations", description = "Quản lý lời mời tham gia chuyến đi qua link token")
@SecurityRequirement(name = "bearerAuth")
public class InvitationController {

  private final InvitationService invitationService;
  private final CurrentUserProvider currentUserProvider;

  public InvitationController(
      InvitationService invitationService, CurrentUserProvider currentUserProvider) {
    this.invitationService = invitationService;
    this.currentUserProvider = currentUserProvider;
  }

  @PostMapping("/trips/{tripId}/invitations")
  @Operation(
      summary = "Tạo lời mời — chỉ member/owner mới tạo được",
      description = "rawToken và inviteLink chỉ xuất hiện trong response này, không lưu vào DB.")
  public ResponseEntity<InvitationResponse> createInvitation(
      @PathVariable UUID tripId, @Valid @RequestBody CreateInvitationRequest request) {
    UUID userId = currentUserProvider.getCurrentUserId();
    return ResponseEntity.status(HttpStatus.CREATED)
        .body(invitationService.createInvitation(tripId, userId, request));
  }

  @GetMapping("/trips/{tripId}/invitations")
  @Operation(summary = "Danh sách lời mời của chuyến đi — chỉ member mới xem được")
  public ResponseEntity<List<InvitationResponse>> listInvitations(@PathVariable UUID tripId) {
    UUID userId = currentUserProvider.getCurrentUserId();
    return ResponseEntity.ok(invitationService.listInvitations(tripId, userId));
  }

  @DeleteMapping("/invitations/{id}")
  @Operation(summary = "Thu hồi lời mời PENDING — chỉ Owner mới được phép")
  public ResponseEntity<Void> revokeInvitation(@PathVariable UUID id) {
    UUID userId = currentUserProvider.getCurrentUserId();
    invitationService.revokeInvitation(id, userId);
    return ResponseEntity.noContent().build();
  }

  /**
   * W4-TV3-03: Xem trước lời mời theo raw token — deep link / nhập mã. Không yêu cầu đăng nhập
   * (public endpoint): người nhận link bấm vào sẽ thấy thông tin chuyến đi trước khi quyết định
   * chấp nhận/từ chối.
   */
  @GetMapping("/invitations/{token}/preview")
  @Operation(
      summary = "Xem trước lời mời theo token — không yêu cầu đăng nhập",
      description =
          "Dùng cho deep link (vista://invite/{token}) hoặc nhập mã thủ công."
              + " Trả về thông tin chuyến đi + trạng thái lời mời.")
  public ResponseEntity<InvitationPreviewResponse> previewInvitation(@PathVariable String token) {
    return ResponseEntity.ok(invitationService.previewInvitation(token));
  }

  @PostMapping("/invitations/{token}/accept")
  @Operation(summary = "Chấp nhận lời mời — người được mời chấp nhận qua raw token")
  public ResponseEntity<InvitationResponse> acceptInvitation(@PathVariable String token) {
    UUID userId = currentUserProvider.getCurrentUserId();
    String userEmail = currentUserProvider.getCurrentUser().map(up -> up.getEmail()).orElse(null);
    return ResponseEntity.ok(invitationService.acceptInvitation(token, userId, userEmail));
  }

  @PostMapping("/invitations/{token}/decline")
  @Operation(summary = "Từ chối lời mời — người được mời từ chối qua raw token")
  public ResponseEntity<InvitationResponse> declineInvitation(@PathVariable String token) {
    UUID userId = currentUserProvider.getCurrentUserId();
    String userEmail = currentUserProvider.getCurrentUser().map(up -> up.getEmail()).orElse(null);
    return ResponseEntity.ok(invitationService.declineInvitation(token, userId, userEmail));
  }

  @GetMapping("/invitations/my-pending")
  @Operation(
      summary =
          "Lấy danh sách lời mời đang chờ gửi đến người dùng hiện tại (cho Navbar / thông báo)")
  public ResponseEntity<List<MyPendingInvitationResponse>> getMyPendingInvitations() {
    UUID userId = currentUserProvider.getCurrentUserId();
    String email = currentUserProvider.getCurrentUser().map(up -> up.getEmail()).orElse(null);
    return ResponseEntity.ok(invitationService.getMyPendingInvitations(userId, email));
  }

  @GetMapping("/invitations/{id}/preview-by-id")
  @Operation(
      summary =
          "Xem trước thông tin tóm tắt lời mời theo ID (không lộ chi tiết chuyến đi riêng tư)")
  public ResponseEntity<MyPendingInvitationResponse> previewInvitationById(@PathVariable UUID id) {
    UUID userId = currentUserProvider.getCurrentUserId();
    String userEmail = currentUserProvider.getCurrentUser().map(up -> up.getEmail()).orElse(null);
    return ResponseEntity.ok(invitationService.previewInvitationById(id, userId, userEmail));
  }

  @PostMapping("/invitations/{id}/accept-by-id")
  @Operation(summary = "Chấp nhận lời mời trực tiếp bằng ID (khi đã đăng nhập trên Navbar)")
  public ResponseEntity<InvitationResponse> acceptInvitationById(@PathVariable UUID id) {
    UUID userId = currentUserProvider.getCurrentUserId();
    String userEmail = currentUserProvider.getCurrentUser().map(up -> up.getEmail()).orElse(null);
    return ResponseEntity.ok(invitationService.acceptInvitationById(id, userId, userEmail));
  }

  @PostMapping("/invitations/{id}/decline-by-id")
  @Operation(summary = "Từ chối lời mời trực tiếp bằng ID (khi đã đăng nhập trên Navbar)")
  public ResponseEntity<InvitationResponse> declineInvitationById(@PathVariable UUID id) {
    UUID userId = currentUserProvider.getCurrentUserId();
    String userEmail = currentUserProvider.getCurrentUser().map(up -> up.getEmail()).orElse(null);
    return ResponseEntity.ok(invitationService.declineInvitationById(id, userId, userEmail));
  }

  @PostMapping("/invitations/sync-membership")
  @Operation(summary = "Đồng bộ thành viên khi chấp nhận lời mời từ Web (TV3)")
  public ResponseEntity<java.util.Map<String, Object>> syncMembership(
      @RequestBody java.util.Map<String, String> body) {
    UUID userId = currentUserProvider.getCurrentUserId();
    String tripIdStr = body.get("tripId");
    if (tripIdStr != null && !tripIdStr.isBlank()) {
      UUID tripId = UUID.fromString(tripIdStr.trim());
      invitationService.syncMembership(tripId, userId);
      return ResponseEntity.ok(
          java.util.Map.of(
              "status", "SUCCESS", "tripId", tripId.toString(), "userId", userId.toString()));
    }
    return ResponseEntity.badRequest().build();
  }

  @PostMapping("/invitations/join-by-code")
  @Operation(summary = "Gia nhập chuyến đi bằng mã mời ngắn (TV3/Web)")
  public ResponseEntity<java.util.Map<String, Object>> joinByCode(
      @RequestBody java.util.Map<String, String> body) {
    UUID userId = currentUserProvider.getCurrentUserId();
    String code = body.get("code");
    if (code == null || code.isBlank()) {
      code = body.get("token");
    }
    return ResponseEntity.ok(invitationService.joinByInviteCode(code, userId));
  }
}
