// modals/ProductSearchModal.tsx

'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { X, Search, Package, ChevronRight, ChevronDown } from 'lucide-react';
import { productsAPI, APIError, type Product, type ProductsResponse } from '@/lib/apiProducts';

interface SelectedProduct {
  id: string;
  name: string;
  variant: string;
  sku: string;
  price: number;
  quantity: number;
  image?: string;
  available_quantity: number;
}

interface ProductSearchModalProps {
  isOpen: boolean;
  onClose: () => void;
  onAddProducts: (products: SelectedProduct[]) => void;
  addNotification: (text: string, type: 'success' | 'error' | 'info') => void;
}

const ProductSearchModal: React.FC<ProductSearchModalProps> = ({
  isOpen,
  onClose,
  onAddProducts,
  addNotification
}) => {
  // Estados
  const [searchTerm, setSearchTerm] = useState('');
  const [searchFilter, setSearchFilter] = useState('search');
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(false);
  const [selectedProducts, setSelectedProducts] = useState<Map<number, number>>(new Map());
  const [expandedProducts, setExpandedProducts] = useState<Set<number>>(new Set());
  const [pagination, setPagination] = useState<ProductsResponse['pagination'] | null>(null);

  // Buscar productos usando el API service
  const searchProducts = useCallback(async () => {
    if (!searchTerm.trim()) {
      setProducts([]);
      setPagination(null);
      return;
    }

    setLoading(true);
    try {
      // Use the API service to search products
      const data = await productsAPI.searchProductsAdvanced({
        query: searchTerm,
        filter_type: searchFilter as any,
        available_only: true,
        limit: 20,
        page: 1
      });
      
      setProducts(data.products);
      setPagination(data.pagination);

      // Programar notificación para después del render si no hay resultados
      if (data.products.length === 0) {
        setTimeout(() => {
          addNotification('No se encontraron productos', 'info');
        }, 0);
      }

    } catch (error) {
      console.error('Error searching products:', error);
      
      // Programar notificaciones de error para después del render
      setTimeout(() => {
        if (error instanceof APIError) {
          addNotification(`Error: ${error.message}`, 'error');
        } else {
          addNotification('Error al buscar productos', 'error');
        }
      }, 0);
      
      setProducts([]);
      setPagination(null);
    } finally {
      setLoading(false);
    }
  }, [searchTerm, searchFilter, addNotification]);

  // Alternar expansión de producto
  const toggleProductExpansion = useCallback((productId: number) => {
    setExpandedProducts(prev => {
      const newSet = new Set(prev);
      if (newSet.has(productId)) {
        newSet.delete(productId);
      } else {
        newSet.add(productId);
      }
      return newSet;
    });
  }, []);

  // Actualizar cantidad de variante seleccionada
  const updateVariantQuantity = useCallback((variantId: number, quantity: number) => {
    if (quantity <= 0) {
      setSelectedProducts(prev => {
        const newMap = new Map(prev);
        newMap.delete(variantId);
        return newMap;
      });
    } else {
      setSelectedProducts(prev => {
        const newMap = new Map(prev);
        newMap.set(variantId, quantity);
        return newMap;
      });
    }
  }, []);

  // Obtener productos seleccionados para agregar
  const getSelectedProductsData = useCallback((): SelectedProduct[] => {
    const result: SelectedProduct[] = [];
    
    products.forEach(product => {
      product.variants.forEach(variant => {
        const quantity = selectedProducts.get(variant.id);
        if (quantity) {
          // Obtener la imagen del producto o variante
          let imageUrl = '';
          if (product.image?.src) {
            imageUrl = product.image.src;
          } else if (product.images && product.images.length > 0) {
            imageUrl = product.images[0].src;
          }

          result.push({
            id: variant.id.toString(), // Usar directamente variant.id como string
            name: product.title,
            variant: variant.title,
            sku: variant.sku,
            price: parseFloat(variant.price),
            quantity: quantity,
            image: imageUrl,
            available_quantity: variant.inventory_quantity
          });
        }
      });
    });

    return result;
  }, [products, selectedProducts]);


  // Manejar agregar productos
  const handleAddProducts = useCallback(() => {
    const selectedProductsData = getSelectedProductsData();
    if (selectedProductsData.length === 0) {
      // Programar notificación para después del render
      setTimeout(() => {
        addNotification('Selecciona al menos un producto', 'error');
      }, 0);
      return;
    }

    // Llamar la función del padre que ya maneja las notificaciones
    onAddProducts(selectedProductsData);
    
    // Limpiar estado
    setSelectedProducts(new Map());
    setSearchTerm('');
    setProducts([]);
    setPagination(null);
    
    // NO llamar addNotification aquí ya que handleAddProducts del padre ya lo hace
  }, [getSelectedProductsData, onAddProducts]);

  // Formatear precio
  const formatPrice = useCallback((price: string | number) => {
    const numPrice = typeof price === 'string' ? parseFloat(price) : price;
    return new Intl.NumberFormat('es-MX', {
      style: 'currency',
      currency: 'MXN'
    }).format(numPrice);
  }, []);

  // Obtener imagen de producto
  const getProductImage = useCallback((product: Product) => {
    if (product.image?.src) return product.image.src;
    if (product.images && product.images.length > 0) return product.images[0].src;
    return product.image.src;
    //'/api/placeholder/80/80';
  }, []);

  // Efecto para buscar cuando cambia el término
  useEffect(() => {
    const timeoutId = setTimeout(() => {
      searchProducts();
    }, 500); // Debounce de 500ms

    return () => clearTimeout(timeoutId);
  }, [searchProducts]);

  // Return condicional después de todos los hooks
  if (!isOpen) return null;

  // Contar productos/variantes seleccionados
  const selectedCount = selectedProducts.size;
  const totalVariants = products.reduce((sum, product) => sum + product.variants.length, 0);

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-[60]">
      <div className="bg-white rounded-lg max-w-5xl w-full max-h-[90vh] overflow-hidden flex flex-col">
        
        {/* Header */}
        <div className="flex items-center justify-between p-4 border-b border-gray-200">
          <h3 className="text-lg font-semibold">Agregar productos</h3>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600">
            <X size={20} />
          </button>
        </div>

        {/* Búsqueda y filtros */}
        <div className="p-4 border-b border-gray-200 space-y-3">
          <div className="relative">
            <Search size={16} className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" />
            <input
              type="text"
              placeholder="Buscar productos, SKU, código de barras..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-md focus:outline-none focus:border-blue-500"
              autoFocus
            />
          </div>

          <div className="flex items-center space-x-4">
            <select
              value={searchFilter}
              onChange={(e) => setSearchFilter(e.target.value)}
              className="border border-gray-300 rounded-md px-3 py-2 text-sm"
            >
              <option value="search">Buscar por todo</option>
              <option value="title">Nombre del producto</option>
              <option value="id">ID del producto</option>
              <option value="sku">SKU</option>
              <option value="barcode">Código de barras</option>
              <option value="vendor">Proveedor</option>
              <option value="product_type">Tipo de producto</option>
            </select>

            {pagination && (
              <div className="text-sm text-gray-600">
                {pagination.total_count} productos encontrados
              </div>
            )}
          </div>
        </div>

        {/* Lista de productos */}
        <div className="flex-1 overflow-y-auto">
          {loading ? (
            <div className="flex items-center justify-center py-8">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
              <span className="ml-2 text-gray-600">Buscando productos...</span>
            </div>
          ) : products.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-12 text-gray-500">
              <Package size={48} className="mb-2 text-gray-300" />
              {searchTerm ? (
                <p>No se encontraron productos para "{searchTerm}"</p>
              ) : (
                <p>Ingresa un término de búsqueda para encontrar productos</p>
              )}
            </div>
          ) : (
            <div className="divide-y divide-gray-100">
              {/* Headers de la tabla */}
              <div className="grid grid-cols-12 gap-4 p-4 bg-gray-50 text-sm font-medium text-gray-700">
                <div className="col-span-6">Producto</div>
                <div className="col-span-2 text-center">Disponible</div>
                <div className="col-span-2 text-center">Precio</div>
                <div className="col-span-2 text-center">Cantidad</div>
              </div>

              {/* Lista de productos */}
              {products.map((product) => {
                const isExpanded = expandedProducts.has(product.id);
                const hasVariants = product.variants.length > 1;

                return (
                  <div key={product.id} className="bg-white">
                    {/* Producto principal */}
                    <div className="grid grid-cols-12 gap-4 p-4 hover:bg-gray-50">
                      <div className="col-span-6 flex items-center space-x-3">
                        {hasVariants && (
                          <button
                            onClick={() => toggleProductExpansion(product.id)}
                            className="text-gray-400 hover:text-gray-600"
                          >
                            {isExpanded ? <ChevronDown size={16} /> : <ChevronRight size={16} />}
                          </button>
                        )}
                        
                        <img
                          src={getProductImage(product)}
                          alt={product.title}
                          className="w-12 h-12 object-cover rounded border"
                          
                        />
                        
                        <div className="min-w-0 flex-1">
                          <h4 className="font-medium text-gray-900 truncate">{product.title}</h4>
                          <p className="text-sm text-gray-500">{product.vendor}</p>
                          {!hasVariants && (
                            <p className="text-xs text-gray-400">SKU: {product.variants[0]?.sku}</p>
                          )}
                        </div>
                      </div>

                      <div className="col-span-2 text-center text-sm">
                        {hasVariants ? (
                          <span className="text-gray-500">Ver variantes</span>
                        ) : (
                          <span className="font-medium">
                            {product.variants[0]?.inventory_quantity || 0}
                          </span>
                        )}
                      </div>

                      <div className="col-span-2 text-center text-sm">
                        {hasVariants ? (
                          <span className="text-gray-500">Varía</span>
                        ) : (
                          <span className="font-medium">
                            {formatPrice(product.variants[0]?.price || '0')}
                          </span>
                        )}
                      </div>

                      <div className="col-span-2 text-center">
                        {!hasVariants && (
                          <input
                            type="number"
                            min="0"
                            max={product.variants[0]?.inventory_quantity || 0}
                            value={selectedProducts.get(product.variants[0]?.id) || ''}
                            onChange={(e) => updateVariantQuantity(product.variants[0]?.id, parseInt(e.target.value) || 0)}
                            className="w-16 px-2 py-1 border border-gray-300 rounded text-center text-sm"
                            placeholder="0"
                          />
                        )}
                      </div>
                    </div>

                    {/* Variantes (si están expandidas) */}
                    {hasVariants && isExpanded && (
                      <div className="bg-gray-50">
                        {product.variants.map((variant, index) => (
                          <div key={variant.id} className="grid grid-cols-12 gap-4 p-4 pl-12 border-t border-gray-100">
                            <div className="col-span-6 flex items-center space-x-3">
                              <div className="w-8 h-8 bg-gray-200 rounded border flex items-center justify-center">
                                <span className="text-xs text-gray-600">{index + 1}</span>
                              </div>
                              <div>
                                <p className="text-sm font-medium">{variant.title}</p>
                                <p className="text-xs text-gray-500">SKU: {variant.sku}</p>
                              </div>
                            </div>

                            <div className="col-span-2 text-center">
                              <span className="text-sm font-medium">{variant.inventory_quantity}</span>
                            </div>

                            <div className="col-span-2 text-center">
                              <span className="text-sm font-medium">{formatPrice(variant.price)}</span>
                            </div>

                            <div className="col-span-2 text-center">
                              <input
                                type="number"
                                min="0"
                                max={variant.inventory_quantity}
                                value={selectedProducts.get(variant.id) || ''}
                                onChange={(e) => updateVariantQuantity(variant.id, parseInt(e.target.value) || 0)}
                                className="w-16 px-2 py-1 border border-gray-300 rounded text-center text-sm"
                                placeholder="0"
                              />
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between p-4 border-t border-gray-200 bg-gray-50">
          <div className="text-sm text-gray-600">
            {selectedCount > 0 ? (
              <span>{selectedCount}/{totalVariants} variantes seleccionadas</span>
            ) : (
              <span>Selecciona productos para agregar</span>
            )}
          </div>
          
          <div className="flex space-x-3">
            <button
              onClick={onClose}
              className="px-4 py-2 text-gray-700 bg-white border border-gray-300 rounded-md hover:bg-gray-50"
            >
              Cancelar
            </button>
            <button
              onClick={handleAddProducts}
              disabled={selectedCount === 0}
              className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              Agregar ({selectedCount})
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ProductSearchModal;