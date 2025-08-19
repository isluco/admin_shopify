// hooks/useProducts.ts

'use client';

import { useState, useCallback } from 'react';

// Interfaces
interface ProductVariant {
  id: string;
  title: string;
  sku: string;
  price: number;
  inventory_quantity: number;
  image?: string;
  barcode?: string;
}

interface Product {
  id: string;
  title: string;
  handle: string;
  image?: string;
  variants: ProductVariant[];
  available: boolean;
  total_inventory: number;
  product_type?: string;
  vendor?: string;
  tags?: string[];
}

interface ProductSearchFilters {
  query: string;
  filter_type: 'all' | 'title' | 'id' | 'barcode' | 'sku' | 'variant_id' | 'variant_title';
  available_only?: boolean;
  product_type?: string;
  vendor?: string;
  limit?: number;
}

export const useProducts = (addNotification: (text: string, type: 'success' | 'error' | 'info') => void) => {
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Buscar productos
  const searchProducts = useCallback(async (filters: ProductSearchFilters): Promise<Product[]> => {
    if (!filters.query.trim()) {
      setProducts([]);
      return [];
    }

    setLoading(true);
    setError(null);

    try {
      // TODO: Reemplazar con llamada real a tu API
      // const response = await fetch('/api/products/search', {
      //   method: 'POST',
      //   headers: { 'Content-Type': 'application/json' },
      //   body: JSON.stringify(filters)
      // });

      // Simular delay de red
      await new Promise(resolve => setTimeout(resolve, 300));

      // Datos de ejemplo - reemplazar con datos reales
      const mockProducts: Product[] = [
        {
          id: '1',
          title: 'Lector RFID ATech',
          handle: 'lector-rfid-atech',
          image: '/api/placeholder/100/100',
          available: true,
          total_inventory: 25,
          product_type: 'Electronics',
          vendor: 'ATech',
          tags: ['rfid', 'scanner', 'electronics'],
          variants: [
            {
              id: '1-1',
              title: 'Black',
              sku: '128123987234',
              price: 400.00,
              inventory_quantity: 15,
              image: '/api/placeholder/100/100',
              barcode: '1234567890123'
            },
            {
              id: '1-2',
              title: 'Clear',
              sku: '128123987235',
              price: 400.00,
              inventory_quantity: 10,
              image: '/api/placeholder/100/100',
              barcode: '1234567890124'
            }
          ]
        },
        {
          id: '2',
          title: 'Scanner Bluetooth Pro',
          handle: 'scanner-bluetooth-pro',
          image: '/api/placeholder/100/100',
          available: true,
          total_inventory: 8,
          product_type: 'Electronics',
          vendor: 'ProScan',
          tags: ['bluetooth', 'scanner', 'wireless'],
          variants: [
            {
              id: '2-1',
              title: 'Default Title',
              sku: 'SBP-001',
              price: 750.00,
              inventory_quantity: 8,
              image: '/api/placeholder/100/100',
              barcode: '1234567890125'
            }
          ]
        },
        {
          id: '3',
          title: 'Kit Completo RFID',
          handle: 'kit-completo-rfid',
          image: '/api/placeholder/100/100',
          available: false,
          total_inventory: 0,
          product_type: 'Kits',
          vendor: 'ATech',
          tags: ['rfid', 'kit', 'complete'],
          variants: [
            {
              id: '3-1',
              title: 'Standard',
              sku: 'KIT-RFID-STD',
              price: 1200.00,
              inventory_quantity: 0,
              barcode: '1234567890126'
            }
          ]
        },
        {
          id: '4',
          title: 'Etiquetas RFID Pack 100',
          handle: 'etiquetas-rfid-pack-100',
          image: '/api/placeholder/100/100',
          available: true,
          total_inventory: 50,
          product_type: 'Accessories',
          vendor: 'TagSupply',
          tags: ['rfid', 'tags', 'accessories'],
          variants: [
            {
              id: '4-1',
              title: 'Small',
              sku: 'RFID-TAG-S-100',
              price: 25.00,
              inventory_quantity: 30,
              barcode: '1234567890127'
            },
            {
              id: '4-2',
              title: 'Medium',
              sku: 'RFID-TAG-M-100',
              price: 35.00,
              inventory_quantity: 20,
              barcode: '1234567890128'
            }
          ]
        },
        {
          id: '5',
          title: 'Lector Código de Barras USB',
          handle: 'lector-codigo-barras-usb',
          image: '/api/placeholder/100/100',
          available: true,
          total_inventory: 15,
          product_type: 'Electronics',
          vendor: 'BarScan',
          tags: ['barcode', 'usb', 'scanner'],
          variants: [
            {
              id: '5-1',
              title: 'Default Title',
              sku: 'BC-USB-001',
              price: 150.00,
              inventory_quantity: 15,
              barcode: '1234567890129'
            }
          ]
        }
      ];

      // Filtrar productos según el filtro aplicado
      let filteredProducts = mockProducts;

      // Aplicar filtro de búsqueda
      const query = filters.query.toLowerCase();
      
      switch (filters.filter_type) {
        case 'title':
          filteredProducts = filteredProducts.filter(p => 
            p.title.toLowerCase().includes(query)
          );
          break;
        case 'id':
          filteredProducts = filteredProducts.filter(p => 
            p.id.toLowerCase().includes(query)
          );
          break;
        case 'sku':
          filteredProducts = filteredProducts.filter(p => 
            p.variants.some(v => v.sku.toLowerCase().includes(query))
          );
          break;
        case 'barcode':
          filteredProducts = filteredProducts.filter(p => 
            p.variants.some(v => v.barcode?.toLowerCase().includes(query))
          );
          break;
        case 'variant_id':
          filteredProducts = filteredProducts.filter(p => 
            p.variants.some(v => v.id.toLowerCase().includes(query))
          );
          break;
        case 'variant_title':
          filteredProducts = filteredProducts.filter(p => 
            p.variants.some(v => v.title.toLowerCase().includes(query))
          );
          break;
        default: // 'all'
          filteredProducts = filteredProducts.filter(p => 
            p.title.toLowerCase().includes(query) ||
            p.id.toLowerCase().includes(query) ||
            p.handle.toLowerCase().includes(query) ||
            p.variants.some(v => 
              v.sku.toLowerCase().includes(query) ||
              v.title.toLowerCase().includes(query) ||
              v.barcode?.toLowerCase().includes(query) ||
              v.id.toLowerCase().includes(query)
            ) ||
            p.tags?.some(tag => tag.toLowerCase().includes(query))
          );
      }

      // Filtrar solo productos disponibles si se solicita
      if (filters.available_only) {
        filteredProducts = filteredProducts.filter(p => p.available && p.total_inventory > 0);
      }

      // Filtrar por tipo de producto
      if (filters.product_type) {
        filteredProducts = filteredProducts.filter(p => p.product_type === filters.product_type);
      }

      // Filtrar por proveedor
      if (filters.vendor) {
        filteredProducts = filteredProducts.filter(p => p.vendor === filters.vendor);
      }

      // Aplicar límite
      if (filters.limit) {
        filteredProducts = filteredProducts.slice(0, filters.limit);
      }

      setProducts(filteredProducts);
      return filteredProducts;

    } catch (error: any) {
      console.error('Error searching products:', error);
      setError('Error al buscar productos');
      addNotification('Error al buscar productos', 'error');
      setProducts([]);
      return [];
    } finally {
      setLoading(false);
    }
  }, [addNotification]);

  // Obtener producto por ID
  const getProduct = useCallback(async (productId: string): Promise<Product | null> => {
    setLoading(true);
    setError(null);

    try {
      // TODO: Reemplazar con llamada real a tu API
      // const response = await fetch(`/api/products/${productId}`);
      // const product = await response.json();

      // Simular búsqueda en datos de ejemplo
      const mockProduct = products.find(p => p.id === productId);
      return mockProduct || null;

    } catch (error: any) {
      console.error('Error getting product:', error);
      setError('Error al obtener producto');
      addNotification('Error al obtener producto', 'error');
      return null;
    } finally {
      setLoading(false);
    }
  }, [products, addNotification]);

  // Obtener variante por ID
  const getVariant = useCallback(async (productId: string, variantId: string): Promise<ProductVariant | null> => {
    const product = await getProduct(productId);
    if (!product) return null;

    return product.variants.find(v => v.id === variantId) || null;
  }, [getProduct]);

  // Verificar disponibilidad de stock
  const checkStock = useCallback((productId: string, variantId: string, quantity: number): boolean => {
    const product = products.find(p => p.id === productId);
    if (!product) return false;

    const variant = product.variants.find(v => v.id === variantId);
    if (!variant) return false;

    return variant.inventory_quantity >= quantity;
  }, [products]);

  // Obtener todos los proveedores únicos
  const getVendors = useCallback((): string[] => {
    const vendors = new Set<string>();
    products.forEach(product => {
      if (product.vendor) {
        vendors.add(product.vendor);
      }
    });
    return Array.from(vendors).sort();
  }, [products]);

  // Obtener todos los tipos de producto únicos
  const getProductTypes = useCallback((): string[] => {
    const types = new Set<string>();
    products.forEach(product => {
      if (product.product_type) {
        types.add(product.product_type);
      }
    });
    return Array.from(types).sort();
  }, [products]);

  // Limpiar búsqueda
  const clearSearch = useCallback(() => {
    setProducts([]);
    setError(null);
  }, []);

  return {
    products,
    loading,
    error,
    searchProducts,
    getProduct,
    getVariant,
    checkStock,
    getVendors,
    getProductTypes,
    clearSearch
  };
};