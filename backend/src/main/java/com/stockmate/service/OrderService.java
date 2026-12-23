package com.stockmate.service;

import com.stockmate.dto.OrderItemRequest;
import com.stockmate.dto.OrderRequest;
import com.stockmate.dto.OrderResponse;
import com.stockmate.exception.InsufficientStockException;
import com.stockmate.exception.ResourceNotFoundException;
import com.stockmate.model.Order;
import com.stockmate.model.OrderItem;
import com.stockmate.model.OrderStatus;
import com.stockmate.model.Product;
import com.stockmate.repository.OrderRepository;
import com.stockmate.repository.ProductRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

@Service
public class OrderService {

    private final OrderRepository orderRepository;
    private final ProductRepository productRepository;

    public OrderService(OrderRepository orderRepository, ProductRepository productRepository) {
        this.orderRepository = orderRepository;
        this.productRepository = productRepository;
    }

    @Transactional(readOnly = true)
    public List<OrderResponse> getAllOrders() {
        return orderRepository.findAllWithItems().stream()
                .map(OrderResponse::fromEntity)
                .toList();
    }

    @Transactional(readOnly = true)
    public OrderResponse getOrderById(Long id) {
        Order order = orderRepository.findByIdWithItems(id)
                .orElseThrow(() -> new ResourceNotFoundException("Order not found with ID: " + id));
        return OrderResponse.fromEntity(order);
    }

    @Transactional
    public OrderResponse createOrder(OrderRequest request) {
        Map<Long, Integer> requestedQuantities = new LinkedHashMap<>();
        for (OrderItemRequest itemRequest : request.getItems()) {
            requestedQuantities.merge(itemRequest.getProductId(), itemRequest.getQuantity(), Integer::sum);
        }

        Order order = new Order();
        order.setCustomerName(request.getCustomerName().trim());
        order.setStatus(OrderStatus.PLACED);

        BigDecimal totalAmount = BigDecimal.ZERO;

        for (Map.Entry<Long, Integer> entry : requestedQuantities.entrySet()) {
            Long productId = entry.getKey();
            Integer quantity = entry.getValue();

            Product product = productRepository.findByIdForUpdate(productId)
                    .orElseThrow(() -> new ResourceNotFoundException("Product not found with ID: " + productId));

            if (product.getStockQty() < quantity) {
                throw new InsufficientStockException(
                        String.format(
                                "Insufficient stock for '%s' (SKU: %s). Requested: %d, Available: %d.",
                                product.getName(),
                                product.getSku(),
                                quantity,
                                product.getStockQty()
                        )
                );
            }

            product.setStockQty(product.getStockQty() - quantity);
            productRepository.save(product);

            BigDecimal unitPrice = product.getPrice();
            OrderItem orderItem = new OrderItem(product, quantity, unitPrice);
            order.addItem(orderItem);

            totalAmount = totalAmount.add(unitPrice.multiply(BigDecimal.valueOf(quantity)));
        }

        order.setTotalAmount(totalAmount);
        Order savedOrder = orderRepository.save(order);
        return OrderResponse.fromEntity(savedOrder);
    }

    @Transactional
    public OrderResponse updateOrderStatus(Long id, OrderStatus newStatus) {
        Order order = orderRepository.findByIdWithItems(id)
                .orElseThrow(() -> new ResourceNotFoundException("Order not found with ID: " + id));

        OrderStatus currentStatus = order.getStatus();
        if (currentStatus == newStatus) {
            return OrderResponse.fromEntity(order);
        }

        if (currentStatus != OrderStatus.CANCELLED && newStatus == OrderStatus.CANCELLED) {
            for (OrderItem item : order.getItems()) {
                Product product = productRepository.findByIdForUpdate(item.getProduct().getId())
                        .orElseThrow(() -> new ResourceNotFoundException(
                                "Product not found with ID: " + item.getProduct().getId()
                        ));
                product.setStockQty(product.getStockQty() + item.getQuantity());
                productRepository.save(product);
            }
        } else if (currentStatus == OrderStatus.CANCELLED && newStatus != OrderStatus.CANCELLED) {
            for (OrderItem item : order.getItems()) {
                Product product = productRepository.findByIdForUpdate(item.getProduct().getId())
                        .orElseThrow(() -> new ResourceNotFoundException(
                                "Product not found with ID: " + item.getProduct().getId()
                        ));
                if (product.getStockQty() < item.getQuantity()) {
                    throw new InsufficientStockException(
                            String.format(
                                    "Cannot reopen order #%d: insufficient stock for '%s' (SKU: %s). Required: %d, Available: %d.",
                                    order.getId(),
                                    product.getName(),
                                    product.getSku(),
                                    item.getQuantity(),
                                    product.getStockQty()
                            )
                    );
                }
                product.setStockQty(product.getStockQty() - item.getQuantity());
                productRepository.save(product);
            }
        }

        order.setStatus(newStatus);
        Order updatedOrder = orderRepository.save(order);
        return OrderResponse.fromEntity(updatedOrder);
    }
}
