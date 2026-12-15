package com.vista.community.api;

import com.fasterxml.jackson.annotation.JsonSetter;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;
import java.time.Instant;
import java.util.List;
import java.util.Map;
import java.util.UUID;

public final class CommunityModels {
  private CommunityModels() {}

  public record Author(UUID id, String displayName, String avatarUrl) {
    public Author(UUID id, String displayName) {
      this(id, displayName, null);
    }
  }

  public record CommunityPlace(
      UUID id, String name, String area, String imageUrl, Double latitude, Double longitude) {}

  public record Media(UUID id, String path) {}

  public record Post(
      UUID id,
      String body,
      long version,
      Instant createdAt,
      Instant updatedAt,
      Author author,
      UUID destinationId,
      List<Media> media,
      String feeling,
      long commentCount,
      CommunityPlace destination,
      String categorySlug,
      String categoryName,
      String visibility,
      long shareCount,
      long likeCount,
      boolean liked,
      boolean saved,
      String myReaction,
      Map<String, Long> reactionCounts) {
    public Post(
        UUID id,
        String body,
        long version,
        Instant createdAt,
        Instant updatedAt,
        Author author,
        UUID destinationId,
        List<Media> media,
        String feeling,
        long commentCount,
        CommunityPlace destination,
        String categorySlug,
        String categoryName,
        String visibility,
        long shareCount,
        long likeCount,
        boolean liked,
        boolean saved) {
      this(
          id,
          body,
          version,
          createdAt,
          updatedAt,
          author,
          destinationId,
          media,
          feeling,
          commentCount,
          destination,
          categorySlug,
          categoryName,
          visibility,
          shareCount,
          likeCount,
          liked,
          saved,
          liked ? "LIKE" : null,
          Map.of());
    }

    public Post(
        UUID id,
        String body,
        long version,
        Instant createdAt,
        Instant updatedAt,
        Author author,
        UUID destinationId,
        List<Media> media,
        String feeling,
        long commentCount,
        CommunityPlace destination) {
      this(
          id,
          body,
          version,
          createdAt,
          updatedAt,
          author,
          destinationId,
          media,
          feeling,
          commentCount,
          destination,
          null,
          null,
          "PUBLIC",
          0,
          0,
          false,
          false,
          null,
          Map.of());
    }

    public Post(
        UUID id,
        String body,
        long version,
        Instant createdAt,
        Instant updatedAt,
        Author author,
        UUID destinationId,
        List<Media> media) {
      this(
          id,
          body,
          version,
          createdAt,
          updatedAt,
          author,
          destinationId,
          media,
          null,
          0,
          null,
          null,
          null,
          "PUBLIC",
          0,
          0,
          false,
          false,
          null,
          Map.of());
    }
  }

  public record Comment(
      UUID id,
      UUID postId,
      String body,
      long version,
      Instant createdAt,
      Instant updatedAt,
      Author author,
      UUID rootId,
      UUID replyToId,
      Author replyToAuthor,
      long replyCount,
      boolean deleted) {
    public Comment(
        UUID id,
        UUID postId,
        String body,
        long version,
        Instant createdAt,
        Instant updatedAt,
        Author author) {
      this(id, postId, body, version, createdAt, updatedAt, author, null, null, null, 0, false);
    }
  }

  public record PostLike(UUID postId, boolean liked, long likeCount) {}

  public record Page<T>(List<T> items, long total, int page, int size, Long commentCount) {
    public Page(List<T> items, long total, int page, int size) {
      this(items, total, page, size, null);
    }
  }

  public record CreatePost(
      String body,
      UUID destinationId,
      List<UUID> uploadIds,
      UUID clientRequestId,
      String feeling,
      String categorySlug,
      String visibility) {
    public CreatePost(
        String body,
        UUID destinationId,
        List<UUID> uploadIds,
        UUID clientRequestId,
        String feeling) {
      this(body, destinationId, uploadIds, clientRequestId, feeling, null, "PUBLIC");
    }

    public CreatePost(String body, UUID destinationId, List<UUID> uploadIds, UUID clientRequestId) {
      this(body, destinationId, uploadIds, clientRequestId, null, null, "PUBLIC");
    }
  }

  public record Edit(String body, @NotNull @Min(0) Long version) {}

  /** PATCH metadata: absent preserves the old value, explicit null removes it. */
  public static final class PostEdit {
    public String body;

    @NotNull @Min(0) public Long version;

    private UUID destinationId;
    private String feeling;
    private String categorySlug;
    private String visibility;
    private boolean destinationSupplied;
    private boolean feelingSupplied;
    private boolean categorySupplied;
    private boolean visibilitySupplied;

    @JsonSetter("destinationId")
    public void setDestinationId(UUID value) {
      destinationId = value;
      destinationSupplied = true;
    }

    @JsonSetter("feeling")
    public void setFeeling(String value) {
      feeling = value;
      feelingSupplied = true;
    }

    @JsonSetter("categorySlug")
    public void setCategorySlug(String value) {
      categorySlug = value;
      categorySupplied = true;
    }

    @JsonSetter("visibility")
    public void setVisibility(String value) {
      visibility = value;
      visibilitySupplied = true;
    }

    public UUID destinationId() {
      return destinationId;
    }

    public String feeling() {
      return feeling;
    }

    public String categorySlug() {
      return categorySlug;
    }

    public String visibility() {
      return visibility;
    }

    public boolean destinationSupplied() {
      return destinationSupplied;
    }

    public boolean feelingSupplied() {
      return feelingSupplied;
    }

    public boolean categorySupplied() {
      return categorySupplied;
    }

    public boolean visibilitySupplied() {
      return visibilitySupplied;
    }
  }

  public record CategorySummary(
      UUID id,
      String slug,
      String name,
      String iconKey,
      String description,
      long postCount,
      long followerCount,
      boolean followed) {}

  public record FeaturedDestination(
      UUID id,
      String name,
      String provinceName,
      String description,
      String imageUrl,
      long postCount,
      long favoriteCount,
      boolean favorited) {}

  public record CommunityStats(long memberCount, long postCount, List<Author> recentAuthors) {}

  public record FeaturedProvince(UUID id, String name, String imageUrl, long postCount) {}

  public record CommunityMember(UUID id, String displayName, String avatarUrl, long postCount) {}

  public record SaveState(UUID postId, boolean saved) {}

  public record ShareResult(UUID postId, long shareCount) {}

  public record FollowState(String slug, boolean followed, long followerCount) {}

  public record ReactionRequest(String reactionType) {}

  public record ReactionUser(
      UUID userId, String displayName, String avatarUrl, String reactionType) {}

  public record ReactionSummary(
      UUID postId,
      long totalCount,
      String myReaction,
      Map<String, Long> counts,
      List<ReactionUser> users) {}

  public record CreateComment(String body, UUID replyToId, UUID clientRequestId) {
    public CreateComment(String body) {
      this(body, null, null);
    }
  }

  public record Upload(UUID id, Instant expiresAt) {}
}
