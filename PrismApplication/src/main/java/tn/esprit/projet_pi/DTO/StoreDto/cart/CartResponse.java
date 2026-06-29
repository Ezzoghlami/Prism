package tn.esprit.projet_pi.DTO.StoreDto.cart;

import tn.esprit.projet_pi.Enums.StoreEnums.CartStatus;

import java.util.List;

public record CartResponse(
        Integer id,
        CartStatus status,
        float total,
        List<CartItemResponse> items
) {
}
