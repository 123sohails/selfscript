import { supabase } from './supabase';

export interface ImageDiagnosticResult {
  storyId: string;
  imageUrl: string | null;
  isValid: boolean;
  isAccessible: boolean;
  error?: string;
  contentType?: string;
}

export const diagnoseImages = async (): Promise<ImageDiagnosticResult[]> => {
  console.log('🔍 Starting image diagnostics...');
  
  try {
    // Fetch all stories with image URLs
    const { data: stories, error } = await supabase
      .from('stories')
      .select('id, image_url')
      .not('image_url', 'is', null);
    
    if (error) {
      console.error('❌ Error fetching stories:', error);
      return [];
    }
    
    console.log(`📊 Found ${stories?.length || 0} stories with image URLs`);
    
    const results: ImageDiagnosticResult[] = [];
    
    for (const story of stories || []) {
      const result: ImageDiagnosticResult = {
        storyId: story.id,
        imageUrl: story.image_url,
        isValid: false,
        isAccessible: false
      };
      
      // Validate URL format
      try {
        if (story.image_url) {
          const url = new URL(story.image_url);
          result.isValid = url.protocol === 'http:' || url.protocol === 'https:';
          
          if (result.isValid) {
            // Test if image is accessible
            try {
              const response = await fetch(story.image_url, { 
                method: 'HEAD',
                mode: 'no-cors' // This will help with CORS issues
              });
              
              // If we can make the request, consider it accessible
              result.isAccessible = true;
              result.contentType = response.headers.get('content-type') || 'unknown';
            } catch (fetchError) {
              result.error = `Fetch error: ${fetchError instanceof Error ? fetchError.message : 'Unknown error'}`;
            }
          } else {
            result.error = 'Invalid URL format';
          }
        } else {
          result.error = 'No image URL provided';
        }
      } catch (urlError) {
        result.error = `URL parsing error: ${urlError instanceof Error ? urlError.message : 'Unknown error'}`;
      }
      
      results.push(result);
    }
    
    return results;
  } catch (error) {
    console.error('❌ Error in image diagnostics:', error);
    return [];
  }
};

export const printImageDiagnostics = async () => {
  const results = await diagnoseImages();
  
  console.log('\n📋 Image Diagnostics Report');
  console.log('=' .repeat(50));
  
  if (results.length === 0) {
    console.log('ℹ️  No stories with image URLs found');
    return;
  }
  
  const validImages = results.filter(r => r.isValid && r.isAccessible);
  const invalidUrls = results.filter(r => !r.isValid);
  const inaccessibleImages = results.filter(r => r.isValid && !r.isAccessible);
  
  console.log(`📊 Summary:`);
  console.log(`   Total stories with images: ${results.length}`);
  console.log(`   ✅ Valid & accessible: ${validImages.length}`);
  console.log(`   ❌ Invalid URLs: ${invalidUrls.length}`);
  console.log(`   ⚠️  Valid but inaccessible: ${inaccessibleImages.length}`);
  
  if (invalidUrls.length > 0) {
    console.log('\n❌ Invalid URLs:');
    invalidUrls.forEach(result => {
      console.log(`   Story ${result.storyId}: ${result.imageUrl} - ${result.error}`);
    });
  }
  
  if (inaccessibleImages.length > 0) {
    console.log('\n⚠️  Inaccessible Images:');
    inaccessibleImages.forEach(result => {
      console.log(`   Story ${result.storyId}: ${result.imageUrl} - ${result.error}`);
    });
  }
  
  if (validImages.length > 0) {
    console.log('\n✅ Valid Images:');
    validImages.forEach(result => {
      console.log(`   Story ${result.storyId}: ${result.imageUrl} (${result.contentType})`);
    });
  }
  
  console.log('\n💡 Recommendations:');
  if (invalidUrls.length > 0) {
    console.log('   - Fix invalid URLs in the database');
    console.log('   - Ensure URLs start with http:// or https://');
  }
  if (inaccessibleImages.length > 0) {
    console.log('   - Check if image URLs are still valid');
    console.log('   - Verify CORS settings on image servers');
    console.log('   - Consider using a different image hosting service');
  }
  
  return results;
};

// Function to check if a specific image URL is working
export const testImageUrl = async (url: string): Promise<{
  isValid: boolean;
  isAccessible: boolean;
  error?: string;
  contentType?: string;
}> => {
  try {
    // Validate URL format
    const urlObj = new URL(url);
    const isValid = urlObj.protocol === 'http:' || urlObj.protocol === 'https:';
    
    if (!isValid) {
      return { isValid: false, isAccessible: false, error: 'Invalid URL format' };
    }
    
    // Test accessibility
    const response = await fetch(url, { method: 'HEAD' });
    
    if (response.ok) {
      return {
        isValid: true,
        isAccessible: true,
        contentType: response.headers.get('content-type') || 'unknown'
      };
    } else {
      return {
        isValid: true,
        isAccessible: false,
        error: `HTTP ${response.status}: ${response.statusText}`
      };
    }
  } catch (error) {
    return {
      isValid: false,
      isAccessible: false,
      error: error instanceof Error ? error.message : 'Unknown error'
    };
  }
}; 