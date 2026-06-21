// Simple script to check images in the database
import { createClient } from '@supabase/supabase-js';

// You'll need to add your Supabase credentials here
const supabaseUrl = process.env.VITE_SUPABASE_URL || 'your_supabase_url';
const supabaseKey = process.env.VITE_SUPABASE_ANON_KEY || 'your_supabase_key';

const supabase = createClient(supabaseUrl, supabaseKey);

async function checkImages() {
  console.log('🔍 Checking images in database...');
  
  try {
    // Get all stories with image URLs
    const { data: stories, error } = await supabase
      .from('stories')
      .select('id, content, image_url, created_at')
      .not('image_url', 'is', null);
    
    if (error) {
      console.error('❌ Error:', error);
      return;
    }
    
    console.log(`📊 Found ${stories?.length || 0} stories with images:`);
    console.log('');
    
    if (stories && stories.length > 0) {
      stories.forEach((story, index) => {
        console.log(`${index + 1}. Story ID: ${story.id}`);
        console.log(`   Content: ${story.content.substring(0, 50)}...`);
        console.log(`   Image URL: ${story.image_url}`);
        console.log(`   Created: ${story.created_at}`);
        console.log('');
      });
    } else {
      console.log('ℹ️  No stories with images found in database');
    }
    
    // Also check total stories
    const { data: allStories, error: allError } = await supabase
      .from('stories')
      .select('id, image_url');
    
    if (!allError && allStories) {
      const withImages = allStories.filter(s => s.image_url);
      const withoutImages = allStories.filter(s => !s.image_url);
      
      console.log(`📈 Summary:`);
      console.log(`   Total stories: ${allStories.length}`);
      console.log(`   Stories with images: ${withImages.length}`);
      console.log(`   Stories without images: ${withoutImages.length}`);
    }
    
  } catch (error) {
    console.error('❌ Error checking images:', error);
  }
}

checkImages(); 