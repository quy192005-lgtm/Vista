package com.vista.community.api;

import com.vista.common.security.CurrentUserProvider;
import com.vista.community.api.CommunityModels.*;
import com.vista.community.application.CommunityService;
import com.vista.community.application.CommunityUploads;
import jakarta.validation.Valid;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.springframework.http.*;
import org.springframework.security.authentication.AuthenticationCredentialsNotFoundException;
import org.springframework.web.ErrorResponseException;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

@RestController
@RequestMapping("/api/v1")
public class CommunityController {
  private final CommunityService service;
  private final CommunityUploads uploads;
  private final CurrentUserProvider current;

  public CommunityController(
      CommunityService service, CommunityUploads uploads, CurrentUserProvider current) {
    this.service = service;
    this.uploads = uploads;
    this.current = current;
  }

  private Optional<UUID> optionalUserId() {
    try {
      return Optional.ofNullable(current.getCurrentUserId());
    } catch (AuthenticationCredentialsNotFoundException ignored) {
      return Optional.empty();
    }
  }

  @GetMapping("/posts")
  public Page<Post> list(
      @RequestParam(defaultValue = "0") int page,
      @RequestParam(defaultValue = "20") int size,
      @RequestParam(required = false) String category,
      @RequestParam(required = false) UUID destinationId,
      @RequestParam(required = false) UUID provinceId,
      @RequestParam(required = false) String q,
      @RequestParam(defaultValue = "false") boolean savedOnly) {
    return service.list(
        page,
        size,
        category,
        destinationId,
        provinceId,
        q,
        savedOnly,
        optionalUserId().orElse(null));
  }

  @GetMapping("/posts/{id}")
  public Post detail(@PathVariable UUID id) {
    return service.detail(id, optionalUserId().orElse(null));
  }

  @PostMapping("/posts")
  @ResponseStatus(HttpStatus.CREATED)
  public Post create(@RequestBody CreatePost body) {
    return service.create(current.getCurrentUserId(), body);
  }

  @PatchMapping("/posts/{id}")
  public Post edit(@PathVariable UUID id, @Valid @RequestBody PostEdit body) {
    return service.editPost(current.getCurrentUserId(), id, body);
  }

  @DeleteMapping("/posts/{id}")
  @ResponseStatus(HttpStatus.NO_CONTENT)
  public void delete(@PathVariable UUID id) {
    service.delete(current.getCurrentUserId(), id);
  }

  @GetMapping("/posts/{id}/comments")
  public Page<Comment> comments(
      @PathVariable UUID id,
      @RequestParam(defaultValue = "0") int page,
      @RequestParam(defaultValue = "20") int size) {
    return service.comments(id, page, size);
  }

  @PostMapping("/posts/{id}/comments")
  public Comment addComment(@PathVariable UUID id, @RequestBody CreateComment body) {
    return service.createComment(current.getCurrentUserId(), id, body);
  }

  @GetMapping("/posts/{id}/comments/{rootId}/replies")
  public Page<Comment> replies(
      @PathVariable UUID id,
      @PathVariable UUID rootId,
      @RequestParam(defaultValue = "0") int page,
      @RequestParam(defaultValue = "10") int size) {
    return service.replies(id, rootId, page, size);
  }

  @GetMapping("/posts/{id}/like")
  public PostLike likeState(@PathVariable UUID id) {
    return service.likeState(current.getCurrentUserId(), id);
  }

  @PutMapping("/posts/{id}/like")
  public PostLike like(@PathVariable UUID id, @RequestBody(required = false) ReactionRequest body) {
    return service.setLiked(
        current.getCurrentUserId(), id, true, body == null ? "LIKE" : body.reactionType());
  }

  @GetMapping("/posts/{id}/reactions")
  public ReactionSummary reactions(@PathVariable UUID id) {
    return service.getReactions(id, optionalUserId().orElse(null));
  }

  @DeleteMapping("/posts/{id}/like")
  public PostLike unlike(@PathVariable UUID id) {
    return service.setLiked(current.getCurrentUserId(), id, false);
  }

  @PutMapping("/posts/{id}/save")
  public SaveState save(@PathVariable UUID id) {
    return service.setSaved(current.getCurrentUserId(), id, true);
  }

  @DeleteMapping("/posts/{id}/save")
  public SaveState unsave(@PathVariable UUID id) {
    return service.setSaved(current.getCurrentUserId(), id, false);
  }

  @PostMapping("/posts/{id}/share")
  public ShareResult share(@PathVariable UUID id) {
    return service.incrementShare(id);
  }

  @GetMapping("/community/categories")
  public List<CategorySummary> categories() {
    return service.listCategories(optionalUserId().orElse(null));
  }

  @PutMapping("/community/categories/{slug}/follow")
  public FollowState followCategory(@PathVariable String slug) {
    return service.setCategoryFollowed(current.getCurrentUserId(), slug, true);
  }

  @DeleteMapping("/community/categories/{slug}/follow")
  public FollowState unfollowCategory(@PathVariable String slug) {
    return service.setCategoryFollowed(current.getCurrentUserId(), slug, false);
  }

  @GetMapping("/community/destinations/featured")
  public List<FeaturedDestination> featuredDestinations(
      @RequestParam(required = false) String q, @RequestParam(defaultValue = "20") int limit) {
    return service.listFeaturedDestinations(optionalUserId().orElse(null), q, limit);
  }

  @GetMapping("/community/stats")
  public CommunityStats stats() {
    return service.getCommunityStats();
  }

  @GetMapping("/community/provinces/featured")
  public List<FeaturedProvince> featuredProvinces(@RequestParam(defaultValue = "5") int limit) {
    return service.listFeaturedProvinces(limit);
  }

  @GetMapping("/community/members")
  public List<CommunityMember> members(@RequestParam(defaultValue = "30") int limit) {
    return service.listMembers(limit);
  }

  @PatchMapping("/posts/{id}/comments/{commentId}")
  public Comment editComment(
      @PathVariable UUID id, @PathVariable UUID commentId, @Valid @RequestBody Edit body) {
    return service.editComment(current.getCurrentUserId(), id, commentId, body);
  }

  @DeleteMapping("/posts/{id}/comments/{commentId}")
  @ResponseStatus(HttpStatus.NO_CONTENT)
  public void deleteComment(@PathVariable UUID id, @PathVariable UUID commentId) {
    service.deleteComment(current.getCurrentUserId(), id, commentId);
  }

  @PostMapping(value = "/post-uploads", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
  @ResponseStatus(HttpStatus.CREATED)
  public Upload upload(@RequestPart MultipartFile file) {
    return uploads.upload(current.getCurrentUserId(), file);
  }

  @DeleteMapping("/post-uploads/{id}")
  @ResponseStatus(HttpStatus.NO_CONTENT)
  public void cancel(@PathVariable UUID id) {
    uploads.cancel(current.getCurrentUserId(), id);
  }

  @GetMapping("/post-media/{id}")
  public ResponseEntity<byte[]> image(@PathVariable UUID id) {
    var image = uploads.read(id);
    return ResponseEntity.ok()
        .contentType(MediaType.parseMediaType(image.mime()))
        .cacheControl(CacheControl.noStore())
        .header("X-Content-Type-Options", "nosniff")
        .body(image.bytes());
  }

  @ExceptionHandler(ErrorResponseException.class)
  public ProblemDetail problem(ErrorResponseException ex) {
    return ex.getBody();
  }

  @ExceptionHandler(org.springframework.web.multipart.MaxUploadSizeExceededException.class)
  public ProblemDetail imageTooLarge() {
    return com.vista.community.application.CommunityProblem.of(
            HttpStatus.PAYLOAD_TOO_LARGE, "IMAGE_TOO_LARGE", "Mỗi ảnh tối đa 5 MiB.")
        .getBody();
  }
}
