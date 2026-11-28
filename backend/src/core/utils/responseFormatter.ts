export const successResponse = (data: any, links?: any, message?: string) => ({
  success: true,
  data,
  links,
  ...(message && { message })
});

export const paginatedResponse = (data: any, pagination: any, links: any) => ({
  success: true,
  data,
  pagination,
  links
});

export const bulkOperationResponse = (success_count: number, error_count: number, results: any[]) => ({
  success: true,
  data: {
    success_count,
    error_count,
    results
  }
});

export const generateProductLinks = (product: any) => ({
  self: { href: `/api/v1/products/${product.id}` }
});

export const generateOrderLinks = (order: any) => ({
  self: { href: `/api/v1/orders/${order.id}` }
});

export const generateCategoryLinks = (input: any) => {
  if (Array.isArray(input)) {
    return {
      self: { href: `/api/v1/categories` },
      categories: input.map(category => ({
        href: `/api/v1/categories/${category.id}`,
        rel: 'category'
      }))
    };
  } else {
    return {
      self: { href: `/api/v1/categories/${input.id}` }
    };
  }
};

export const generateDeletedCategoryLinks = (category: any) => ({
  self: { href: `/api/v1/categories/${category.id}` }
});

export const generatePaginationLinks = (page: number, limit: number, total_pages: number) => ({
  first: { href: `?page=1&limit=${limit}` },
  last: { href: `?page=${total_pages}&limit=${limit}` },
  prev: page > 1 ? { href: `?page=${page - 1}&limit=${limit}` } : null,
  next: page < total_pages ? { href: `?page=${page + 1}&limit=${limit}` } : null
});