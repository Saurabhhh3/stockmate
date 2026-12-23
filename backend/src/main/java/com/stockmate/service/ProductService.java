package com.stockmate.service;

import com.stockmate.dto.ProductRequest;
import com.stockmate.dto.ProductResponse;
import com.stockmate.exception.ConflictException;
import com.stockmate.exception.ResourceNotFoundException;
import com.stockmate.model.Product;
import com.stockmate.repository.ProductRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
public class ProductService {

    private final ProductRepository productRepository;

    public ProductService(ProductRepository productRepository) {
        this.productRepository = productRepository;
    }

    @Transactional(readOnly = true)
    public List<ProductResponse> getAllProducts(String search, String category) {
        String normalizedSearch = normalize(search);
        String normalizedCategory = normalize(category);
        return productRepository.searchProducts(normalizedSearch, normalizedCategory).stream()
                .map(ProductResponse::fromEntity)
                .toList();
    }

    @Transactional(readOnly = true)
    public List<ProductResponse> getLowStockProducts(int threshold) {
        if (threshold < 0) {
            throw new IllegalArgumentException("Low-stock threshold must be zero or greater.");
        }
        return productRepository.findByStockQtyLessThanOrderByStockQtyAscNameAsc(threshold).stream()
                .map(ProductResponse::fromEntity)
                .toList();
    }

    @Transactional(readOnly = true)
    public List<String> getCategories() {
        return productRepository.findDistinctCategories();
    }

    @Transactional(readOnly = true)
    public ProductResponse getProductById(Long id) {
        Product product = findProductOrThrow(id);
        return ProductResponse.fromEntity(product);
    }

    @Transactional
    public ProductResponse createProduct(ProductRequest request) {
        String trimmedSku = request.getSku().trim();
        if (productRepository.existsBySkuIgnoreCase(trimmedSku)) {
            throw new ConflictException("A product with SKU '" + trimmedSku + "' already exists.");
        }

        Product product = new Product(
                request.getName().trim(),
                trimmedSku,
                request.getCategory().trim(),
                request.getPrice(),
                request.getStockQty()
        );
        return ProductResponse.fromEntity(productRepository.save(product));
    }

    @Transactional
    public ProductResponse updateProduct(Long id, ProductRequest request) {
        Product product = findProductOrThrow(id);
        String trimmedSku = request.getSku().trim();

        if (productRepository.existsBySkuIgnoreCaseAndIdNot(trimmedSku, id)) {
            throw new ConflictException("A product with SKU '" + trimmedSku + "' already exists.");
        }

        product.setName(request.getName().trim());
        product.setSku(trimmedSku);
        product.setCategory(request.getCategory().trim());
        product.setPrice(request.getPrice());
        product.setStockQty(request.getStockQty());

        return ProductResponse.fromEntity(productRepository.save(product));
    }

    @Transactional
    public void deleteProduct(Long id) {
        Product product = findProductOrThrow(id);
        productRepository.delete(product);
        productRepository.flush();
    }

    private Product findProductOrThrow(Long id) {
        return productRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Product not found with ID: " + id));
    }

    private String normalize(String value) {
        if (value == null) {
            return null;
        }
        String trimmed = value.trim();
        return trimmed.isEmpty() ? null : trimmed;
    }
}
