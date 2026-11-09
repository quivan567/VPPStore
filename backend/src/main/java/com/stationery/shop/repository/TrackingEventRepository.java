package com.stationery.shop.repository;

import com.stationery.shop.entity.TrackingEvent;

import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.LocalDateTime;
import java.util.List;

public interface TrackingEventRepository extends JpaRepository<TrackingEvent, Long> {

    /** [ten su kien, so luong] tu thoi diem since. */
    @Query("select e.eventName, count(e) from TrackingEvent e where e.createdAt >= :since group by e.eventName")
    List<Object[]> countByName(@Param("since") LocalDateTime since);

    @Query("select count(distinct e.sessionId) from TrackingEvent e where e.createdAt >= :since")
    long countSessions(@Param("since") LocalDateTime since);

    /** [label, so luong] giam dan - dung cho top san pham / tu khoa / trang. */
    @Query("""
            select e.label, count(e) from TrackingEvent e
            where e.eventName = :name and e.label is not null and e.createdAt >= :since
            group by e.label
            order by count(e) desc, e.label asc
            """)
    List<Object[]> topLabels(@Param("name") String name, @Param("since") LocalDateTime since, Pageable pageable);

    /** Su kien moi nhat; name = "" de lay tat ca loai. */
    @Query("""
            select e from TrackingEvent e
            where (:name = '' or e.eventName = :name)
            order by e.createdAt desc, e.id desc
            """)
    List<TrackingEvent> recent(@Param("name") String name, Pageable pageable);
}
