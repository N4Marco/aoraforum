package com.n4marco.aoraforumbackend.core.utils;

import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.data.domain.Sort.Direction;

public final class PageableHelper {

    public static final int DEFAULT_LIMIT = 20;

    private PageableHelper() {}

    /**
     * Tạo {@link Pageable} từ sort đã được build sẵn (dành cho các trường hợp sort đặc biệt).
     */
    public static Pageable of(Sort sort, Integer start, Integer limit) {
        int pageSize = (limit != null && limit > 0) ? limit : DEFAULT_LIMIT;

        int pageNumber = 0;
        if (start != null) {
            if (start < 0) {
                throw new IllegalArgumentException("'start' không được nhỏ hơn 0.");
            }
            if (start % pageSize != 0) {
                throw new IllegalArgumentException("'start' phải là bội số của limit (" + pageSize + ").");
            }
            pageNumber = start / pageSize;
        }

        return PageRequest.of(pageNumber, pageSize, sort != null ? sort : Sort.unsorted());
    }

    /**
     * Tạo {@link Pageable} với sort theo một field. Nếu không có sortField hoặc sortField là "id" (do React-Admin mặc định gửi),
     * thì sẽ sử dụng {@code defaultSort}.
     */
    public static Pageable of(String sortField, String order, Integer start, Integer limit, Sort defaultSort) {
        Sort sort = (defaultSort != null) ? defaultSort : Sort.unsorted();
        if (sortField != null && !sortField.isBlank() && !"id".equalsIgnoreCase(sortField.trim())) {
            Direction direction = "DESC".equalsIgnoreCase(order) ? Direction.DESC : Direction.ASC;
            sort = Sort.by(direction, sortField.trim());
        }
        return of(sort, start, limit);
    }

    /**
     * Tạo {@link Pageable} với sort đơn giản theo một field (không có default sort).
     */
    public static Pageable of(String sortField, String order, Integer start, Integer limit) {
        return of(sortField, order, start, limit, Sort.unsorted());
    }
}
