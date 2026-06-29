package tn.esprit.projet_pi.Controllers.StoreControllers;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.data.web.PageableDefault;
import org.springframework.core.io.Resource;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import tn.esprit.projet_pi.DTO.StoreDto.order.AdminOrderListItemResponse;
import tn.esprit.projet_pi.DTO.StoreDto.order.AdminOrderSummaryResponse;
import tn.esprit.projet_pi.DTO.StoreDto.order.OrderResponse;
import tn.esprit.projet_pi.Enums.StoreEnums.OrderStatus;
import tn.esprit.projet_pi.Services.StoreServices.OrderService;

import java.util.List;

@RestController
@RequestMapping("/api/orders")
@CrossOrigin("*")
public class OrderController {

    private final OrderService orderService;
    public OrderController(OrderService orderService) {
        this.orderService = orderService;
    }

    @GetMapping
    public List<OrderResponse> listAll() {
        return orderService.listAll();
    }

    @GetMapping("/me")
    public List<OrderResponse> listMine() {
        return orderService.listMine();
    }

    @GetMapping("/{id}")
    public OrderResponse get(@PathVariable Integer id) {
        return orderService.getById(id);
    }

    @GetMapping("/admin/{id}")
    public AdminOrderSummaryResponse getAdmin(@PathVariable Integer id) {
        return orderService.getAdminById(id);
    }

    @GetMapping("/admin/search")
    public Page<AdminOrderListItemResponse> searchAdminOrders(
            @RequestParam(required = false) String q,
            @RequestParam(required = false) OrderStatus orderStatus,
            @RequestParam(required = false) String paymentStatus,
            @RequestParam(required = false) String paymentMethod,
            @RequestParam(required = false) String fromDate,
            @RequestParam(required = false) String toDate,
            @RequestParam(required = false) Double minTotal,
            @RequestParam(required = false) Double maxTotal,
            @PageableDefault(size = 4, sort = {"createdAt", "id"}, direction = Sort.Direction.DESC) Pageable pageable
    ) {
        return orderService.searchAdminOrders(
                q,
                orderStatus,
                paymentStatus,
                paymentMethod,
                fromDate,
                toDate,
                minTotal,
                maxTotal,
                pageable
        );
    }

    @PatchMapping("/{id}/status")
    public OrderResponse updateStatus(@PathVariable Integer id, @RequestParam OrderStatus status) {
        return orderService.updateStatus(id, status);
    }

    @GetMapping("/{id}/invoice")
    public ResponseEntity<Resource> invoice(
            @PathVariable Integer id,
            @RequestParam(name = "disposition", defaultValue = "inline") String disposition
    ) {
        boolean asAttachment = "attachment".equalsIgnoreCase(disposition);
        return orderService.getInvoice(id, asAttachment);
    }

}
