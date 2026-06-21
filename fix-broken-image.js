// Script to fix the broken Batman image URL
import { createClient } from '@supabase/supabase-js';

const supabaseUrl = process.env.VITE_SUPABASE_URL || 'your_supabase_url';
const supabaseKey = process.env.VITE_SUPABASE_ANON_KEY || 'your_supabase_key';

const supabase = createClient(supabaseUrl, supabaseKey);

async function fixBrokenImage() {
  console.log('🔧 Fixing broken Batman image...');
  
  const brokenUrl = 'https://static.wikia.nocookie.net/althistory/images/d/d1/Batman.png/revision/latest?cb=20211217180728';
  const workingUrl = 'https://upload.wikimedia.org/wikipedia/en/2/2c/Gotham_City_Batman_Vol_3_14.png';
  
  try {
    // Find the story with the broken image
    const { data: stories, error } = await supabase
      .from('stories')
      .select('id, content, image_url')
      .eq('image_url', brokenUrl);
    
    if (error) {
      console.error('❌ Error finding story:', error);
      return;
    }
    
    if (stories && stories.length > 0) {
      console.log(`📝 Found ${stories.length} story(ies) with broken image`);
      
      for (const story of stories) {
        console.log(`🔄 Updating story: ${story.content.substring(0, 50)}...`);
        
        // Update the image URL
        const { error: updateError } = await supabase
          .from('stories')
          .update({ image_url: workingUrl })
          .eq('id', story.id);
        
        if (updateError) {
          console.error('❌ Error updating story:', updateError);
        } else {
          console.log('✅ Successfully updated story image');
        }
      }
    } else {
      console.log('ℹ️  No stories found with the broken image URL');
    }
    
  } catch (error) {
    console.error('❌ Error fixing broken image:', error);
  }
}

fixBrokenImage(); 