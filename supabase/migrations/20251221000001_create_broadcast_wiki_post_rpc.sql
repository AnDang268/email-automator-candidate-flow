-- ===========================================================================
-- 📧 BROADCAST WIKI POST RPC
-- ===========================================================================
-- This function sends a wiki post announcement to a list of recipients.
-- It supports custom intro text (which can include user signature/logo).
-- It uses bulk insert for performance.

CREATE OR REPLACE FUNCTION public.broadcast_wiki_post(
    p_post_id uuid,
    p_custom_subject text DEFAULT NULL,
    p_intro_text text DEFAULT NULL,
    p_recipients text[] DEFAULT NULL -- Array of emails
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    v_post_title text;
    v_post_summary text;
    v_post_slug text;
    v_body_html text;
    v_subject text;
BEGIN
    -- 1. Get Post Details
    SELECT title, summary, slug 
    INTO v_post_title, v_post_summary, v_post_slug
    FROM wiki_posts
    WHERE id = p_post_id;

    IF v_post_title IS NULL THEN
        RAISE EXCEPTION 'Wiki post not found';
    END IF;

    -- 2. Construct Email Subject and Body
    v_subject := COALESCE(p_custom_subject, '🔔 Thông báo mới: ' || v_post_title);

    -- Construct HTML Body
    -- Structure:
    -- [Intro Text (with custom signature if provided)]
    -- [Separator]
    -- [Post Title]
    -- [Post Summary]
    -- [Read More Button]
    
    v_body_html := '';
    
    IF p_intro_text IS NOT NULL AND message_length(p_intro_text) > 0 THEN
        v_body_html := v_body_html || '<div style="margin-bottom: 20px;">' || p_intro_text || '</div>';
        v_body_html := v_body_html || '<hr style="border: 0; border-top: 1px solid #eee; margin: 20px 0;" />';
    END IF;

    v_body_html := v_body_html || '<h2 style="color: #333;">' || v_post_title || '</h2>';
    
    IF v_post_summary IS NOT NULL THEN
        v_body_html := v_body_html || '<p style="color: #555; font-size: 16px;">' || v_post_summary || '</p>';
    END IF;

    -- Link to the post (Assuming frontend URL structure)
    -- You might need to adjust the base URL if it's dynamic, but for now we use a relative path or assume the email client handles it if we had a base domain. 
    -- Ideally, we should have a configurable BASE_URL. For now, we'll try to use a standard looking link.
    -- NOTE: In email, relative links won't work. We need the app domain. 
    -- Since we don't have a reliable way to get the app domain inside PG without config, 
    -- we will provide a clear text link or assume the user knows. 
    -- IMPROVEMENT: Use a placeholder or just "Click to view" if we can't get domain.
    -- For now, let's just make it a nice looking button that points to /wiki/slug
    
    v_body_html := v_body_html || '
    <div style="margin-top: 25px;">
        <a href="' || '/wiki/' || v_post_slug || '" 
           style="background-color: #2563eb; color: white; padding: 10px 20px; text-decoration: none; border-radius: 5px; display: inline-block; font-weight: bold;">
           Xem chi tiết
        </a>
    </div>
    <p style="margin-top: 10px; font-size: 12px; color: #888;">
        Nếu nút trên không hoạt động, vui lòng truy cập Wiki công ty và tìm bài viết "<b>' || v_post_title || '</b>".
    </p>
    ';

    -- 3. Bulk Insert into notification_queue
    IF p_recipients IS NOT NULL AND array_length(p_recipients, 1) > 0 THEN
        INSERT INTO notification_queue (
            entity_type,
            entity_id,
            priority,
            subject,
            body_html,
            recipients,
            scheduled_send_time,
            created_by,
            status
        )
        SELECT
            'wiki_post',
            p_post_id,
            1, -- High priority
            v_subject,
            v_body_html,
            ARRAY[u_email], -- Each row is one recipient for individual tracking, OR proper array?
                            -- The existing helper 'notification_queue' has 'recipients' as TEXT[]. 
                            -- If we want individual emails (to hide other recipients), we insert multiple rows.
                            -- If we insert one row with multiple recipients, they might see each other in CC/BCC depending on worker implementation.
                            -- Usually bulk emails are sent individually to avoid "Reply All" disasters.
                            -- Let's insert ONE ROW per recipient to be safe and personal.
            NOW(),
            auth.uid(),
            'PENDING'
        FROM unnest(p_recipients) AS u_email
        WHERE u_email IS NOT NULL AND u_email != '';
    END IF;

END;
$$;
