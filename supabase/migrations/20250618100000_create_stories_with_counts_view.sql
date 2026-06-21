-- Drop the existing view if it exists to ensure a clean slate
DROP VIEW IF EXISTS stories_with_counts;

-- Create a new view that joins stories with aggregated counts of likes and comments
CREATE OR REPLACE VIEW stories_with_counts AS
SELECT 
    s.*,
    p.username,
    p.full_name,
    p.avatar_url,
    COALESCE(l.likes_count, 0) as likes_count,
    COALESCE(c.comments_count, 0) as comments_count
FROM 
    stories s
JOIN 
    profiles p ON s.user_id = p.id
LEFT JOIN 
    (SELECT story_id, count(*) as likes_count FROM likes GROUP BY story_id) l ON s.id = l.story_id
LEFT JOIN 
    (SELECT story_id, count(*) as comments_count FROM comments GROUP BY story_id) c ON s.id = c.story_id; 