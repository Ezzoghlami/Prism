package tn.esprit.projet_pi.Services.StoreServices;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import tn.esprit.projet_pi.DTO.StoreDto.order.AdminOrderListItemResponse;
import tn.esprit.projet_pi.DTO.StoreDto.order.AdminOrderSummaryResponse;
import org.springframework.core.io.Resource;
import org.springframework.http.ResponseEntity;
import tn.esprit.projet_pi.DTO.StoreDto.order.OrderResponse;
import tn.esprit.projet_pi.Enums.StoreEnums.OrderStatus;

import java.util.List;

public interface OrderService {
    List<OrderResponse> listAll();
    OrderResponse getById(Integer id);
    AdminOrderSummaryResponse getAdminById(Integer id);
    List<OrderResponse> listMine();
    OrderResponse updateStatus(Integer id, OrderStatus status);
    ResponseEntity<Resource> getInvoice(Integer id, boolean asAttachment);
    Page<AdminOrderListItemResponse> searchAdminOrders(
            String q,
            OrderStatus orderStatus,
            String paymentStatus,
            String paymentMethod,
            String fromDate,
            String toDate,
            Double minTotal,
            Double maxTotal,
            Pageable pageable
    );
}
