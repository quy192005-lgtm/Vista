package com.vista.destination.repository;

import com.vista.destination.domain.Destination;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

@Repository
public interface DestinationRepository
    extends JpaRepository<Destination, UUID>, JpaSpecificationExecutor<Destination> {

  @Query(
      "SELECT DISTINCT d FROM Destination d "
          + "LEFT JOIN FETCH d.province "
          + "LEFT JOIN FETCH d.category "
          + "LEFT JOIN FETCH d.images")
  List<Destination> findAllWithDetails();

  @Query(
      "SELECT DISTINCT d FROM Destination d "
          + "LEFT JOIN FETCH d.province "
          + "LEFT JOIN FETCH d.category "
          + "LEFT JOIN FETCH d.images "
          + "WHERE d.id = :id")
  Optional<Destination> findByIdWithDetails(@Param("id") UUID id);

  Optional<Destination> findByIdAndStatus(UUID id, String status);

  java.util.List<Destination> findAllByIdInAndStatus(java.util.Collection<UUID> ids, String status);

  boolean existsByIdAndStatus(UUID id, String status);

  Optional<Destination> findBySlug(String slug);

  boolean existsByName(String name);

  boolean existsBySlug(String slug);

  long countByStatus(String status);

  @Query(
      value =
          "SELECT di.storage_path FROM destinations d "
              + "JOIN destination_categories c ON c.id = d.category_id "
              + "JOIN destination_images di ON di.destination_id = d.id "
              + "WHERE d.status = 'PUBLISHED' "
              + "AND di.storage_path IS NOT NULL "
              + "AND (di.storage_path LIKE 'http%' OR di.storage_path LIKE '/%') "
              + "AND LOWER(di.storage_path) NOT LIKE '%default_destination%' "
              + "AND (LOWER(d.name) = LOWER(:keyword) "
              + "     OR LOWER(d.name) LIKE LOWER(CONCAT('%', :keyword, '%'))) "
              + "ORDER BY CASE WHEN LOWER(d.name) = LOWER(:keyword) THEN 0 ELSE 1 END, "
              + "         CASE WHEN di.storage_path LIKE '%supabase.co%' THEN 0 "
              + "              WHEN di.storage_path LIKE '/destinations/dest-%' THEN 1 "
              + "              WHEN di.storage_path LIKE '/destinations/%' THEN 2 ELSE 3 END, "
              + "         CASE WHEN LOWER(c.name) LIKE '%check-in%' OR LOWER(c.name) LIKE '%cảnh quan%' "
              + "                   OR LOWER(c.name) LIKE '%thiên nhiên%' OR LOWER(c.name) LIKE '%biển%' "
              + "                   OR LOWER(c.name) LIKE '%danh lam%' THEN 0 "
              + "              WHEN LOWER(c.name) LIKE '%văn hóa%' OR LOWER(c.name) LIKE '%di tích%' "
              + "                   OR LOWER(c.name) LIKE '%lịch sử%' THEN 1 ELSE 2 END, "
              + "         di.sort_order ASC, d.created_at DESC "
              + "LIMIT 1",
      nativeQuery = true)
  Optional<String> findTopPublishedImageByName(@Param("keyword") String keyword);

  @Query(
      value =
          "SELECT di.storage_path FROM destinations d "
              + "JOIN provinces p ON p.id = d.province_id "
              + "JOIN destination_categories c ON c.id = d.category_id "
              + "JOIN destination_images di ON di.destination_id = d.id "
              + "WHERE d.status = 'PUBLISHED' "
              + "AND di.storage_path IS NOT NULL "
              + "AND (di.storage_path LIKE 'http%' OR di.storage_path LIKE '/%') "
              + "AND LOWER(di.storage_path) NOT LIKE '%default_destination%' "
              + "AND (LOWER(p.name) LIKE LOWER(CONCAT('%', :province, '%')) "
              + "     OR LOWER(d.name) LIKE LOWER(CONCAT('%', :province, '%'))) "
              + "ORDER BY CASE WHEN LOWER(p.name) = LOWER(:province) THEN 0 ELSE 1 END, "
              + "         CASE WHEN di.storage_path LIKE '%supabase.co%' THEN 0 "
              + "              WHEN di.storage_path LIKE '/destinations/dest-%' THEN 1 "
              + "              WHEN di.storage_path LIKE '/destinations/%' THEN 2 ELSE 3 END, "
              + "         CASE WHEN LOWER(c.name) LIKE '%check-in%' OR LOWER(c.name) LIKE '%cảnh quan%' "
              + "                   OR LOWER(c.name) LIKE '%thiên nhiên%' OR LOWER(c.name) LIKE '%biển%' "
              + "                   OR LOWER(c.name) LIKE '%danh lam%' THEN 0 "
              + "              WHEN LOWER(c.name) LIKE '%văn hóa%' OR LOWER(c.name) LIKE '%di tích%' "
              + "                   OR LOWER(c.name) LIKE '%lịch sử%' THEN 1 ELSE 2 END, "
              + "         di.sort_order ASC, d.created_at DESC "
              + "LIMIT 1",
      nativeQuery = true)
  Optional<String> findTopPublishedImageByProvince(@Param("province") String province);
}
