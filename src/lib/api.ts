// src/lib/api.ts
// Configuración de la API
const API_CONFIG = {
  BASE_URL: 'https://bt0uhaicmc.execute-api.us-east-1.amazonaws.com/dev/admin/api',
  HEADERS: {
    'Content-Type': 'application/json',
    'Authorization': 'Bearer t1-proj-8feea889SSZ8t1hQSP48f2v4qST2Noxq21qwY32rO-K0Fngj40s' // Reemplazar con el token real
  },
  TIMEOUT: 30000,
  RETRY_ATTEMPTS: 1,
  RETRY_DELAY: 1000
};

// Interfaces TypeScript para las respuestas de la API
export interface ApiOrder {
  order_id?: string;
  id?: string;
  order_number?: number;
  name?: string;
  created_at?: string;
  customer?: {
    first_name?: string;
    last_name?: string;
    email?: string;
    phone?: string;
  } | null;
  channel?: {
    name?: string;
  };
  email?: string;
  total_price?: string;
  currency?: string;
  financial_status?: string;
  fulfillment_status?: string;
  preparation_status?: string;
  source_name?: string;
  line_items?: Array<{
    id?: string;
    title?: string;
    variant_title?: string;
    sku?: string;
    quantity?: number;
    price?: string;
  }>;
  tags?: string[];
  tracking?: any[];
  timeline?: Array<{
    title?: string;
    description?: string;
    created_at?: string;
    author?: string;
  }>;
  items_count?: number;
  [key: string]: any; // Permite campos adicionales
}

export interface OrderFilters {
  status?: string;
  search?: string;
  location_id?: string;
  page?: number;
  limit?: number;
}

// Función helper para hacer sleep
function sleep(ms: number): Promise<void> {
  return new Promise(resolve => setTimeout(resolve, ms));
}

// Función base para hacer requests a la API
async function apiRequest(endpoint: string, options: RequestInit = {}): Promise<any> {
  const url = `${API_CONFIG.BASE_URL}${endpoint}`;
  
  const defaultOptions: RequestInit = {
    headers: API_CONFIG.HEADERS,
  };
  
  const requestOptions: RequestInit = {
    ...defaultOptions,
    ...options,
    headers: {
      ...defaultOptions.headers,
      ...(options.headers || {})
    }
  };

  for (let attempt = 1; attempt <= API_CONFIG.RETRY_ATTEMPTS; attempt++) {
    try {
      console.log(`🌐 API Request (intento ${attempt}): ${requestOptions.method || 'GET'} ${url}`);
      
      const response = await fetch(url, requestOptions);
      
      if (response.ok) {
        const data = await response.json();
        console.log('✅ API Response:', data);
        return data;
      } else if (response.status === 429) {
        console.warn('⚠️ Rate limit - esperando...');
        await sleep(API_CONFIG.RETRY_DELAY * attempt);
        continue;
      } else if (response.status >= 500) {
        console.warn(`⚠️ Error servidor ${response.status} - reintentando...`);
        await sleep(API_CONFIG.RETRY_DELAY * attempt);
        continue;
      } else {
        const errorText = await response.text();
        throw new Error(`HTTP ${response.status}: ${errorText}`);
      }
      
    } catch (error) {
      console.error(`❌ API Error (intento ${attempt}):`, error);
      
      if (attempt === API_CONFIG.RETRY_ATTEMPTS) {
        throw error;
      }
      
      await sleep(API_CONFIG.RETRY_DELAY * attempt);
    }
  }
}

// ====================================
// FUNCIONES DE API PARA PEDIDOS
// ====================================

// Obtener pedidos con filtros
export async function apiGetOrders(filters: OrderFilters = {}): Promise<{ orders: ApiOrder[] }> {
  const queryParams = new URLSearchParams();
  
  if (filters.status) queryParams.append('status', filters.status);
  if (filters.search) queryParams.append('search', filters.search);
  if (filters.location_id) queryParams.append('location_id', filters.location_id);
  if (filters.page) queryParams.append('page', filters.page.toString());
  if (filters.limit) queryParams.append('limit', filters.limit.toString());
  
  const endpoint = `/orders${queryParams.toString() ? '?' + queryParams.toString() : ''}`;
  return await apiRequest(endpoint, { method: 'GET' });
}

// Obtener detalle de pedido
export async function apiGetOrderDetail(orderId: string): Promise<{ order: ApiOrder; timeline?: any[]; tracking_info?: any[] }> {
  return await apiRequest(`/orders/${orderId}`, { method: 'GET' });
}

// Crear pedido
export async function apiCreateOrder(orderData: any): Promise<any> {
  return await apiRequest('/orders', {
    method: 'POST',
    body: JSON.stringify(orderData)
  });
}

// Preparar pedido
export async function apiPrepareOrder(orderId: string, preparationData: any = {}): Promise<any> {
    return await apiRequest(`/orders/${orderId}/mark-prepared`, {
      method: 'POST',
      body: JSON.stringify(preparationData)
    });
}

// Marcar como preparado para envío
export async function apiPrepareShipping(orderId: string, marketplace: string): Promise<any> {
  // Marcar pedido como pagado
 

  return await apiRequest('/orders', {
    method: 'PATCH',
    body: JSON.stringify({
      option: 'prepare_shipping',
      order_id: orderId,
      marketplace: marketplace
    })
  });
}

// Marcar como entregado
export async function apiMarkAsDelivered(orderId: string, deliveryData: any = {}): Promise<any> {
  return await apiRequest('/orders', {
    method: 'PATCH',
    body: JSON.stringify({
      option: 'delivered',
      order_id: orderId,
      ...deliveryData
    })
  });
}

// Marcar pedido como pagado
export async function apiMarkOrderPaid(orderId: string, paymentData: any): Promise<any> {
  return await apiRequest(`/orders/${orderId}/mark-paid`, {
    method: 'POST',
    body: JSON.stringify(paymentData)
  });
}

// Marcar pedido como no pagado
export async function apiMarkOrderUnpaid(orderId: string, revertData: any): Promise<any> {
  return await apiRequest('/orders', {
    method: 'PATCH',
    body: JSON.stringify({
      option: 'mark_unpaid',
      order_id: orderId,
      ...revertData
    })
  });
}

// Crear devolución
export async function apiCreateReturn(orderId: string, returnData: any): Promise<any> {
  return await apiRequest('/orders', {
    method: 'PATCH',
    body: JSON.stringify({
      option: 'return',
      order_id: orderId,
      ...returnData
    })
  });
}

// Procesar reembolso
export async function apiCreateRefund(orderId: string, refundData: any): Promise<any> {
  return await apiRequest('/orders', {
    method: 'PATCH',
    body: JSON.stringify({
      option: 'refund',
      order_id: orderId,
      ...refundData
    })
  });
}

// Búsqueda avanzada
export async function apiAdvancedSearch(searchFilters: any): Promise<any> {
  return await apiRequest('/orders/search', {
    method: 'POST',
    body: JSON.stringify(searchFilters)
  });
}

// Agregar tracking
export async function apiAddTracking(orderId: string, trackingData: any): Promise<any> {
  return await apiRequest('/orders/tracking', {
    method: 'POST',
    body: JSON.stringify({
      order_id: orderId,
      ...trackingData
    })
  });
}

// Obtener timeline
export async function apiGetTimeline(orderId: string): Promise<any> {
  return await apiRequest(`/orders/timeline?order_id=${orderId}`, { method: 'GET' });
}

// Agregar comentario
export async function apiAddComment(orderId: string, comment: string): Promise<any> {
  return await apiRequest('/orders/comments', {
    method: 'POST',
    body: JSON.stringify({
      order_id: orderId,
      comment: comment
    })
  });
}

// Obtener comentarios
export async function apiGetComments(orderId: string): Promise<any> {
  return await apiRequest(`/orders/comments?order_id=${orderId}`, { method: 'GET' });
}

// Agregar tags
export async function apiAddTags(orderId: string, tags: string[]): Promise<any> {
  return await apiRequest('/orders/tags', {
    method: 'POST',
    body: JSON.stringify({
      order_id: orderId,
      tags: tags
    })
  });
}

// Obtener tags
export async function apiGetTags(orderId: string): Promise<any> {
  return await apiRequest(`/orders/tags?order_id=${orderId}`, { method: 'GET' });
}

// Exportar pedidos
export async function apiExportOrders(filters: any): Promise<any> {
  return await apiRequest('/orders/export', {
    method: 'POST',
    body: JSON.stringify(filters)
  });
}

// Función para convertir ApiOrder a nuestro formato interno
export function transformApiOrderToOrder(apiOrder: any) {
  // Función helper para obtener valores seguros
  const safeGet = (obj: any, path: string, defaultValue: any = '') => {
    try {
      return path.split('.').reduce((current, key) => current && current[key], obj) || defaultValue;
    } catch {
      return defaultValue;
    }
  };

  // Obtener nombre del cliente de forma segura
  const getCustomerName = () => {
    if (!apiOrder.customer) {
      return safeGet(apiOrder, 'email', 'Cliente Anónimo');
    }
    
    const firstName = safeGet(apiOrder.customer, 'first_name', '');
    const lastName = safeGet(apiOrder.customer, 'last_name', '');
    
    if (firstName || lastName) {
      return `${firstName} ${lastName}`.trim();
    }
    
    return safeGet(apiOrder.customer, 'email', 'Cliente Anónimo');
  };

  // Obtener canal de forma segura
  const getChannel = () => {
    const sourceName = safeGet(apiOrder, 'source_name', '');
    
    switch (sourceName) {
      case 'payment_link':
        return 'Link de Pago';
      case 'web':
        return 'Tienda Online';
      case 'pos':
        return 'POS';
      default:
        return sourceName || 'Canal Desconocido';
    }
  };

  // Obtener productos de forma segura
  const getProducts = () => {
    const lineItems = apiOrder.line_items || [];
    return lineItems.map((item: any) => ({
      name: safeGet(item, 'title', 'Producto sin nombre'),
      variant: safeGet(item, 'variant_title', ''),
      sku: safeGet(item, 'sku', ''),
      price: parseFloat(safeGet(item, 'price', '0')),
      quantity: parseInt(safeGet(item, 'quantity', '1'))
    }));
  };

  // Formatear fecha de forma segura
  const formatDate = () => {
    try {
      const date = new Date(apiOrder.created_at);
      if (isNaN(date.getTime())) {
        return 'Fecha no disponible';
      }
      return date.toLocaleDateString('es-ES', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
      });
    } catch {
      return 'Fecha no disponible';
    }
  };

  // Normalizar estado de pago
  const normalizePaymentStatus = (status: string) => {
    const statusMap: Record<string, 'paid' | 'pending' | 'refunded'> = {
      'paid': 'paid',
      'pending': 'pending',
      'refunded': 'refunded',
      'partially_paid': 'pending',
      'voided': 'refunded',
      'authorized': 'pending'
    };
    return statusMap[status] || 'pending';
  };

  // Normalizar estado de cumplimiento
  const normalizeFulfillmentStatus = (status: string) => {
    const statusMap: Record<string, 'fulfilled' | 'unfulfilled' | 'partial'> = {
      'fulfilled': 'fulfilled',
      'unfulfilled': 'unfulfilled',
      'partial': 'partial',
      'restocked': 'unfulfilled'
    };
    return statusMap[status] || 'unfulfilled';
  };

  return {
    id: safeGet(apiOrder, 'name', `#${safeGet(apiOrder, 'order_number', 'SN')}`),
    orderId: safeGet(apiOrder, 'order_id', safeGet(apiOrder, 'id', 'unknown')),
    date: formatDate(),
    customer: getCustomerName(),
    channel: getChannel(),
    total: parseFloat(safeGet(apiOrder, 'total_price', '0')),
    paymentStatus: normalizePaymentStatus(safeGet(apiOrder, 'financial_status', 'pending')),
    fulfillmentStatus: normalizeFulfillmentStatus(safeGet(apiOrder, 'fulfillment_status', 'unfulfilled')),
    items: parseInt(safeGet(apiOrder, 'items_count', (apiOrder.line_items || []).length.toString())),
    deliveryMethod: safeGet(apiOrder, 'fulfillment_status', 'unfulfilled') === 'fulfilled' ? 'Envio' : 'Pendiente',
    tags: apiOrder.tags || [],
    products: getProducts()
  };
}

export default {
  apiGetOrders,
  apiGetOrderDetail,
  apiCreateOrder,
  apiPrepareOrder,
  apiPrepareShipping,
  apiMarkAsDelivered,
  apiMarkOrderPaid,
  apiMarkOrderUnpaid,
  apiCreateReturn,
  apiCreateRefund,
  apiAdvancedSearch,
  apiAddTracking,
  apiGetTimeline,
  apiAddComment,
  apiGetComments,
  apiAddTags,
  apiGetTags,
  apiExportOrders,
  transformApiOrderToOrder
};