// Image optimization utilities

// Generate optimized Unsplash URL
export function getOptimizedImageUrl(url: string, width: number = 400, height: number = 400): string {
  if (!url) return '';
  
  // If it's already an Unsplash URL, optimize it
  if (url.includes('unsplash.com')) {
    // Add optimization parameters
    const separator = url.includes('?') ? '&' : '?';
    return `${url}${separator}w=${width}&h=${height}&fit=crop&auto=format`;
  }
  
  return url;
}

// Generate thumbnail URL
export function getThumbnailUrl(url: string): string {
  return getOptimizedImageUrl(url, 150, 150);
}

// Generate medium URL
export function getMediumImageUrl(url: string): string {
  return getOptimizedImageUrl(url, 800, 800);
}

// Generate large URL
export function getLargeImageUrl(url: string): string {
  return getOptimizedImageUrl(url, 1200, 1200);
}

// Check if image URL is valid
export function isValidImageUrl(url: string): boolean {
  if (!url) return false;
  
  // Check for common image extensions
  const imageExtensions = ['.jpg', '.jpeg', '.png', '.gif', '.webp', '.svg'];
  const urlLower = url.toLowerCase();
  
  return imageExtensions.some(ext => urlLower.includes(ext)) || 
         urlLower.includes('unsplash.com') ||
         urlLower.includes('cloudinary') ||
         urlLower.includes('imgix');
}

// Placeholder image for products
export const PRODUCT_PLACEHOLDER = 'data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNDAwIiBoZWlnaHQ9IjQwMCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48cmVjdCB3aWR0aD0iMTAwJSIgaGVpZ2h0PSIxMDAlIiBmaWxsPSIjZjVmNWY1Ii8+PHRleHQgeD0iNTAlIiB5PSI1MCUiIGR5PSIuM2VtIiBmaWxsPSIjOTk5IiBmb250LXNpemU9IjE0IiB0ZXh0LWFuY2hvcj0ibWlkZGxlIiBkeT0iLjNlbSI+TElCRUFSPC90ZXh0Pjwvc3ZnPg==';

// Placeholder for categories
export const CATEGORY_PLACEHOLDER = 'data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iMTAwIiBoZWlnaHQ9IjEwMCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48cmVjdCB3aWR0aD0iMTAwJSIgaGVpZ2h0PSIxMDAlIiBmaWxsPSIjZTVlN2UwIi8+PHRleHQgeD0iNTAlIiB5PSI1MCUiIGR5PSIuM2VtIiBmaWxsPSIjOTk5IiBmb250LXNpemU9IjEyIiB0ZXh0LWFuY2hvcj0ibWlkZGxlIj5DQVRFR09SSUU8L3RleHQ+PC9zdmc+';
