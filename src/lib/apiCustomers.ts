// lib/apiCustomers.ts - API Service for Customers following Shopify structure

// Base configuration
const API_BASE_URL = 'https://bt0uhaicmc.execute-api.us-east-1.amazonaws.com/dev/admin/api';

// Types based on Shopify Customer structure
export interface CustomerAddress {
  id?: number;
  customer_id?: number;
  first_name?: string;
  last_name?: string;
  company?: string;
  address1: string;
  address2?: string;
  city: string;
  province: string;
  country: string;
  zip: string;
  phone?: string;
  name?: string;
  province_code?: string;
  country_code?: string;
  country_name?: string;
  default?: boolean;
}

export interface Customer {
  id: number;
  email: string;
  accepts_marketing: boolean;
  created_at: string;
  updated_at: string;
  first_name: string;
  last_name: string;
  phone?: string;
  addresses: CustomerAddress[];
  default_address?: CustomerAddress;
  tags: string;
  last_order_id?: number;
  last_order_name?: string;
  currency: string;
  orders_count: number;
  state: string;
  total_spent: string;
  note?: string;
  verified_email: boolean;
  multipass_identifier?: string;
  tax_exempt: boolean;
  tax_exemptions: string[];
  email_marketing_consent?: {
    state: string;
    opt_in_level: string;
    consent_updated_at?: string;
  };
  sms_marketing_consent?: {
    state: string;
    opt_in_level: string;
    consent_updated_at?: string;
    consent_collected_from: string;
  };
  admin_graphql_api_id: string;
  metafields?: any[];
}

export interface CustomersResponse {
  customers: Customer[];
  pagination?: {
    total_count: number;
    current_page: number;
    per_page: number;
    total_pages: number;
    has_next_page: boolean;
    has_previous_page: boolean;
  };
  filters_applied?: {
    search: string;
    since_id: string;
    created_at_min: string;
    created_at_max: string;
    updated_at_min: string;
    updated_at_max: string;
    orders_count_min: string;
    orders_count_max: string;
    total_spent_min: string;
    total_spent_max: string;
    email_marketing_consent: string;
    sms_marketing_consent: string;
  };
}

export interface CustomerSearchParams {
  search?: string;
  ids?: string;
  since_id?: string;
  created_at_min?: string;
  created_at_max?: string;
  updated_at_min?: string;
  updated_at_max?: string;
  limit?: number;
  page?: number;
  fields?: string;
  orders_count_min?: string;
  orders_count_max?: string;
  total_spent_min?: string;
  total_spent_max?: string;
  order?: string;
  email_marketing_consent?: string;
  sms_marketing_consent?: string;
}

export interface CustomerCreateData {
  email: string;
  first_name?: string;
  last_name?: string;
  phone?: string;
  addresses?: Omit<CustomerAddress, 'id' | 'customer_id'>[];
  tags?: string;
  note?: string;
  accepts_marketing?: boolean;
  verified_email?: boolean;
  tax_exempt?: boolean;
  tax_exemptions?: string[];
  email_marketing_consent?: {
    state: string;
    opt_in_level: string;
  };
  sms_marketing_consent?: {
    state: string;
    opt_in_level: string;
    consent_collected_from: string;
  };
  metafields?: any[];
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
    console.log(`Customers API Request: ${options.method || 'GET'} ${url}`);
    
    const response = await fetch(url, config);

    if (!response.ok) {
      const errorText = await response.text();
      throw new APIError(
        `Customers API Error: ${errorText || response.statusText}`,
        response.status,
        response.statusText
      );
    }

    const data = await response.json();
    console.log(`Customers API Response:`, data);
    
    return data;
  } catch (error) {
    if (error instanceof APIError) {
      throw error;
    }
    
    // Handle network errors
    if (error instanceof TypeError && error.message.includes('fetch')) {
      throw new APIError('Network error: Unable to connect to the customers server');
    }
    
    throw new APIError(`Unexpected error in customers API: ${error}`);
  }
}

// Customers API
export const customersAPI = {
  // Search customers with various filters
  async searchCustomers(params: CustomerSearchParams = {}): Promise<CustomersResponse> {
    const searchParams = new URLSearchParams();
    
    // Add parameters
    Object.entries(params).forEach(([key, value]) => {
      if (value !== undefined && value !== null && value !== '') {
        searchParams.append(key, value.toString());
      }
    });

    const endpoint = `/customers${searchParams.toString() ? `?${searchParams.toString()}` : ''}`;
    return apiFetch<CustomersResponse>(endpoint);
  },

  // Get customer by ID
  async getCustomer(customerId: number, fields?: string): Promise<{ customer: Customer }> {
    const params = new URLSearchParams();
    if (fields) {
      params.append('fields', fields);
    }
    
    const endpoint = `/customers/${customerId}${params.toString() ? `?${params.toString()}` : ''}`;
    return apiFetch<{ customer: Customer }>(endpoint);
  },

  // Get customers by IDs
  async getCustomersByIds(customerIds: number[], fields?: string): Promise<CustomersResponse> {
    const params: CustomerSearchParams = {
      ids: customerIds.join(',')
    };
    
    if (fields) {
      params.fields = fields;
    }
    
    return this.searchCustomers(params);
  },

  // Search customers with specific filters (similar to products advanced search)
  async searchCustomersAdvanced(filters: {
    query: string;
    filter_type: 'search' | 'email' | 'first_name' | 'last_name' | 'phone' | 'id' | 'city' | 'tag';
    limit?: number;
    page?: number;
  }): Promise<CustomersResponse> {
    const params: CustomerSearchParams = {
      limit: filters.limit || 20,
      page: filters.page || 1
    };

    // Map filter types to API parameters
    switch (filters.filter_type) {
      case 'search':
        params.search = filters.query;
        break;
      case 'email':
        params.search = `email:${filters.query}`;
        break;
      case 'first_name':
        params.search = `first_name:${filters.query}`;
        break;
      case 'last_name':
        params.search = `last_name:${filters.query}`;
        break;
      case 'phone':
        params.search = `phone:${filters.query}`;
        break;
      case 'id':
        params.ids = filters.query;
        break;
      case 'city':
        params.search = `city:${filters.query}`;
        break;
      case 'tag':
        params.search = `tag:${filters.query}`;
        break;
      default:
        params.search = filters.query;
    }

    return this.searchCustomers(params);
  },

  // Create new customer
  async createCustomer(customerData: CustomerCreateData): Promise<{ customer: Customer }> {
    return apiFetch<{ customer: Customer }>('/customers', {
      method: 'POST',
      body: JSON.stringify({ customer: customerData })
    });
  },

  // Update customer
  async updateCustomer(customerId: number, customerData: Partial<CustomerCreateData>): Promise<{ customer: Customer }> {
    return apiFetch<{ customer: Customer }>(`/customers/${customerId}`, {
      method: 'PUT',
      body: JSON.stringify({ customer: customerData })
    });
  },

  // Delete customer
  async deleteCustomer(customerId: number): Promise<void> {
    return apiFetch<void>(`/customers/${customerId}`, {
      method: 'DELETE'
    });
  },

  // Get customers count
  async getCustomersCount(filters?: Partial<CustomerSearchParams>): Promise<{ count: number }> {
    const params = new URLSearchParams();
    
    if (filters) {
      Object.entries(filters).forEach(([key, value]) => {
        if (value !== undefined && value !== null && value !== '') {
          params.append(key, value.toString());
        }
      });
    }
    
    const endpoint = `/customers/count${params.toString() ? `?${params.toString()}` : ''}`;
    return apiFetch<{ count: number }>(endpoint);
  },

  // Search customers with query string (for autocomplete/suggestions)
  async quickSearchCustomers(query: string, limit: number = 10): Promise<Customer[]> {
    if (!query.trim()) {
      return [];
    }

    const response = await this.searchCustomers({
      search: query,
      limit,
      fields: 'id,email,first_name,last_name,phone,addresses'
    });

    return response.customers || [];
  },

  // Get customer suggestions for order creation
  async getCustomerSuggestions(query: string): Promise<Customer[]> {
    if (!query.trim()) {
      return [];
    }

    try {
      // Search by different criteria
      const searches = [
        this.quickSearchCustomers(query, 5),
        this.quickSearchCustomers(`email:${query}`, 3),
        this.quickSearchCustomers(`first_name:${query}`, 3),
        this.quickSearchCustomers(`last_name:${query}`, 3)
      ];

      const results = await Promise.allSettled(searches);
      const allCustomers = results
        .filter((result): result is PromiseFulfilledResult<Customer[]> => result.status === 'fulfilled')
        .flatMap(result => result.value);

      // Remove duplicates based on ID
      const uniqueCustomers = allCustomers.filter((customer, index, self) => 
        index === self.findIndex(c => c.id === customer.id)
      );

      // Limit to 10 results
      return uniqueCustomers.slice(0, 10);
    } catch (error) {
      console.error('Error fetching customer suggestions:', error);
      return [];
    }
  }
};

// Helper functions
export const customerHelpers = {
  // Format customer display name
  formatCustomerName(customer: Customer): string {
    const parts = [];
    if (customer.first_name) parts.push(customer.first_name);
    if (customer.last_name) parts.push(customer.last_name);
    return parts.length > 0 ? parts.join(' ') : customer.email;
  },

  // Format customer for display in selects/dropdowns
  formatCustomerForDisplay(customer: Customer): {
    id: number;
    name: string;
    email: string;
    subtitle: string;
  } {
    const name = this.formatCustomerName(customer);
    const ordersText = customer.orders_count === 1 ? '1 pedido' : `${customer.orders_count} pedidos`;
    const totalSpent = parseFloat(customer.total_spent || '0');
    const spentText = totalSpent > 0 
      ? ` • ${new Intl.NumberFormat('es-MX', { style: 'currency', currency: customer.currency || 'MXN' }).format(totalSpent)} gastados`
      : '';
    
    return {
      id: customer.id,
      name,
      email: customer.email,
      subtitle: `${ordersText}${spentText}`
    };
  },

  // Get customer's default address
  getDefaultAddress(customer: Customer): CustomerAddress | null {
    if (customer.default_address) {
      return customer.default_address;
    }
    
    const defaultAddr = customer.addresses?.find(addr => addr.default);
    if (defaultAddr) {
      return defaultAddr;
    }
    
    // Return first address if no default is set
    return customer.addresses?.[0] || null;
  },

  // Format address for display
  formatAddress(address: CustomerAddress): string {
    const parts = [];
    if (address.address1) parts.push(address.address1);
    if (address.address2) parts.push(address.address2);
    if (address.city) parts.push(address.city);
    if (address.province) parts.push(address.province);
    if (address.zip) parts.push(address.zip);
    if (address.country) parts.push(address.country);
    
    return parts.join(', ');
  },

  // Check if customer is new (less than 30 days old)
  isNewCustomer(customer: Customer): boolean {
    const createdAt = new Date(customer.created_at);
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
    return createdAt > thirtyDaysAgo;
  },

  // Check if customer is VIP (based on orders count and total spent)
  isVipCustomer(customer: Customer): boolean {
    const ordersCount = customer.orders_count || 0;
    const totalSpent = parseFloat(customer.total_spent || '0');
    
    return ordersCount >= 5 || totalSpent >= 10000; // Adjust criteria as needed
  }
};

// Export types for use in components
export type {
  Customer,
  CustomerAddress,
  CustomersResponse,
  CustomerSearchParams,
  CustomerCreateData
};

// Export the API instance
export default customersAPI;