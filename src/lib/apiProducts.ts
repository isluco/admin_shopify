// api/api.ts

// Base configuration
const API_BASE_URL = 'https://bt0uhaicmc.execute-api.us-east-1.amazonaws.com/dev/admin/api';

// Types
interface ProductVariant {
  id: number;
  product_id: number;
  title: string;
  sku: string;
  price: string;
  inventory_quantity: number;
  barcode?: string;
  image_id?: number;
  option1?: string;
  option2?: string;
  option3?: string;
  weight?: number;
  weight_unit?: string;
  compare_at_price?: string;
  presentment_prices?: Array<{
    price: {
      amount: string;
      currency_code: string;
    };
    compare_at_price?: {
      amount: string;
      currency_code: string;
    };
  }>;
}

interface ProductImage {
  id: number;
  product_id: number;
  src: string;
  alt?: string;
  width?: number;
  height?: number;
  position: number;
  variant_ids?: number[];
}

interface Product {
  id: number;
  title: string;
  handle: string;
  body_html?: string;
  vendor: string;
  product_type: string;
  status: string;
  tags: string;
  variants: ProductVariant[];
  images?: ProductImage[];
  image?: ProductImage;
}

interface ProductsResponse {
  products: Product[];
  pagination: {
    total_count: number;
    current_page: number;
    per_page: number;
    total_pages: number;
    has_next_page: boolean;
    has_previous_page: boolean;
  };
  filters_applied: {
    search: string;
    status: string;
    product_type: string;
    vendor: string;
    tags: string;
    published_status: string;
  };
}

interface ProductSearchParams {
  search?: string;
  ids?: string;
  vendor?: string;
  product_type?: string;
  status?: string;
  limit?: number;
  page?: number;
  fields?: string;
  handles?: string;
  tags?: string;
  published_status?: string;
  presentment_currencies?: string;
}

// API Error class
export class APIError extends Error {
  constructor(
    message: string,
    public status?: number,
    public statusText?: string
  ) {
    super(message);
    this.name = 'APIError';
  }
}

// Base fetch function with error handling
async function apiFetch<T>(
  endpoint: string,
  options: RequestInit = {}
): Promise<T> {
  const url = `${API_BASE_URL}${endpoint}`;
  
  const defaultHeaders = {
    'Content-Type': 'application/json',
    // Add authentication headers here if needed
    // 'Authorization': `Bearer ${getAuthToken()}`,
    // 'X-API-Key': process.env.API_KEY,
  };

  const config: RequestInit = {
    headers: {
      ...defaultHeaders,
      ...options.headers,
    },
    ...options,
  };

  try {
    console.log(`API Request: ${options.method || 'GET'} ${url}`);
    
    const response = await fetch(url, config);

    if (!response.ok) {
      const errorText = await response.text();
      throw new APIError(
        `API Error: ${errorText || response.statusText}`,
        response.status,
        response.statusText
      );
    }

    const data = await response.json();
    console.log(`API Response:`, data);
    
    return data;
  } catch (error) {
    if (error instanceof APIError) {
      throw error;
    }
    
    // Handle network errors
    if (error instanceof TypeError && error.message.includes('fetch')) {
      throw new APIError('Network error: Unable to connect to the server');
    }
    
    throw new APIError(`Unexpected error: ${error}`);
  }
}

// Products API
export const productsAPI = {
  // Search products
  async searchProducts(params: ProductSearchParams): Promise<ProductsResponse> {
    const searchParams = new URLSearchParams();
    
    // Add parameters
    Object.entries(params).forEach(([key, value]) => {
      if (value !== undefined && value !== null && value !== '') {
        searchParams.append(key, value.toString());
      }
    });

    const endpoint = `/products?${searchParams.toString()}`;
    return apiFetch<ProductsResponse>(endpoint);
  },

  // Get product by ID
  async getProduct(productId: number, fields?: string): Promise<{ product: Product }> {
    const params = new URLSearchParams();
    if (fields) {
      params.append('fields', fields);
    }
    
    const endpoint = `/products/${productId}${params.toString() ? `?${params.toString()}` : ''}`;
    return apiFetch<{ product: Product }>(endpoint);
  },

  // Get products by IDs
  async getProductsByIds(productIds: number[], fields?: string): Promise<ProductsResponse> {
    const params: ProductSearchParams = {
      ids: productIds.join(',')
    };
    
    if (fields) {
      params.fields = fields;
    }
    
    return this.searchProducts(params);
  },

  // Search products with specific filters
  async searchProductsAdvanced(filters: {
    query: string;
    filter_type: 'search' | 'title' | 'id' | 'sku' | 'barcode' | 'vendor' | 'product_type';
    available_only?: boolean;
    limit?: number;
    page?: number;
  }): Promise<ProductsResponse> {
    const params: ProductSearchParams = {
      limit: filters.limit || 20,
      page: filters.page || 1,
      status: 'active' // Only active products
    };

    // Map filter types to API parameters
    switch (filters.filter_type) {
      case 'search':
        params.search = filters.query;
        break;
      case 'title':
        params.search = filters.query; // API should search in titles
        break;
      case 'id':
        params.ids = filters.query;
        break;
      case 'sku':
        params.search = filters.query; // API should search in SKUs
        break;
      case 'barcode':
        params.search = filters.query; // API should search in barcodes
        break;
      case 'vendor':
        params.vendor = filters.query;
        break;
      case 'product_type':
        params.product_type = filters.query;
        break;
      default:
        params.search = filters.query;
    }

    return this.searchProducts(params);
  },

  // Get products count
  async getProductsCount(filters?: Partial<ProductSearchParams>): Promise<{ count: number }> {
    const params = new URLSearchParams();
    
    if (filters) {
      Object.entries(filters).forEach(([key, value]) => {
        if (value !== undefined && value !== null && value !== '') {
          params.append(key, value.toString());
        }
      });
    }
    
    const endpoint = `/products/count?${params.toString()}`;
    return apiFetch<{ count: number }>(endpoint);
  }
};

// Orders API (for future use)
export const ordersAPI = {
  // Create order
  async createOrder(orderData: any): Promise<any> {
    return apiFetch('/orders', {
      method: 'POST',
      body: JSON.stringify(orderData)
    });
  },

  // Get orders
  async getOrders(params?: any): Promise<any> {
    const searchParams = new URLSearchParams();
    
    if (params) {
      Object.entries(params).forEach(([key, value]) => {
        if (value !== undefined && value !== null && value !== '') {
          searchParams.append(key, value.toString());
        }
      });
    }

    const endpoint = `/orders${searchParams.toString() ? `?${searchParams.toString()}` : ''}`;
    return apiFetch(endpoint);
  },

  // Update order
  async updateOrder(orderId: number, orderData: any): Promise<any> {
    return apiFetch(`/orders/${orderId}`, {
      method: 'PUT',
      body: JSON.stringify(orderData)
    });
  }
};

// Customers API (for future use)
export const customersAPI = {
  // Search customers
  async searchCustomers(query: string): Promise<any> {
    const params = new URLSearchParams();
    params.append('search', query);
    
    const endpoint = `/customers?${params.toString()}`;
    return apiFetch(endpoint);
  },

  // Create customer
  async createCustomer(customerData: any): Promise<any> {
    return apiFetch('/customers', {
      method: 'POST',
      body: JSON.stringify(customerData)
    });
  }
};

// Export types for use in components
export type {
  Product,
  ProductVariant,
  ProductImage,
  ProductsResponse,
  ProductSearchParams
};

// Export the API instance
export default {
  products: productsAPI,
  orders: ordersAPI,
  customers: customersAPI
};