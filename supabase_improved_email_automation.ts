import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.52.0";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

// n8n webhook configuration
const N8N_WEBHOOK_URL = 'https://n8n.kienthanhtin.com/webhook/hr-automation';
const N8N_WEBHOOK_SECRET = 'ZZw9OmAzyTHRPygz!mmtWHk?OSk8Wbp7mygdtUrhUIhchtPEtdmYuk/Z=SFqri!S';

interface WebhookRecord {
  id: string;
  table_name: string;
  operation: string;
  payload: any;
  created_at: string;
  attempts: number;
  max_attempts: number;
}

serve(async (req) => {
  // Handle CORS preflight requests
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    
    const supabase = createClient(supabaseUrl, supabaseKey);

    console.log('🚀 Starting enhanced email automation processing...');

    // Get batch of webhooks using the new function
    const { data: webhooks, error: webhookError } = await supabase
      .rpc('get_webhook_batch', { batch_size: 10 });

    if (webhookError) {
      console.error('❌ Error fetching webhook batch:', webhookError);
      throw webhookError;
    }

    console.log(`📋 Retrieved ${webhooks?.length || 0} webhooks for processing`);

    if (!webhooks || webhooks.length === 0) {
      return new Response(JSON.stringify({ 
        message: 'No webhooks to process',
        processed: 0,
        timestamp: new Date().toISOString()
      }), {
        status: 200,
        headers: { 'Content-Type': 'application/json', ...corsHeaders },
      });
    }

    let processedCount = 0;
    let errorCount = 0;
    const results: Array<{ id: string; status: string; message?: string }> = [];

    // Process webhooks in parallel for better performance
    const processingPromises = webhooks.map(async (webhook: WebhookRecord) => {
      try {
        console.log(`🔄 Processing webhook ${webhook.id}: ${webhook.operation} on ${webhook.table_name}`);
        
        // Validate payload first
        if (webhook.operation.startsWith('SEND_')) {
          const { data: validationResult, error: validationError } = await supabase
            .rpc('validate_email_payload', { payload: webhook.payload });

          if (validationError) {
            throw new Error(`Validation function error: ${validationError.message}`);
          }

          if (!validationResult[0]?.is_valid) {
            throw new Error(`Invalid payload: ${validationResult[0]?.error_message}`);
          }
        }

        // Check if this webhook should trigger email processing
        const shouldProcessEmail = (
          (webhook.table_name === 'applications' && webhook.operation === 'SEND_EMAIL') ||
          (webhook.table_name === 'email_automation' && webhook.operation === 'SEND_EMAIL') ||
          webhook.operation === 'SEND_ACTIVATION_EMAIL' ||
          webhook.operation === 'SEND_PASSWORD_RESET' ||
          webhook.operation === 'SEND_FORGOT_PASSWORD' ||
          webhook.operation === 'SEND_INTERVIEW_INVITATION' ||
          webhook.operation === 'SEND_JOB_OFFER' ||
          webhook.operation === 'SEND_REJECTION'
        );

        if (shouldProcessEmail) {
          // Forward webhook to n8n for email processing
          await forwardWebhookToN8n(webhook);
          
          // Mark webhook as processed using the new function
          const { data: markResult, error: markError } = await supabase
            .rpc('mark_webhook_processed', { 
              webhook_id: webhook.id, 
              success: true 
            });

          if (markError) {
            console.error('❌ Error marking webhook as processed:', markError);
            throw markError;
          }

          results.push({ id: webhook.id, status: 'success' });
          console.log(`✅ Webhook ${webhook.id} processed successfully`);
        } else {
          console.log(`⏭️ Skipping webhook with unsupported operation: ${webhook.operation}`);
          
          // Mark as processed with note about unsupported operation
          await supabase
            .rpc('mark_webhook_processed', { 
              webhook_id: webhook.id, 
              success: false,
              error_msg: `Unsupported operation: ${webhook.operation}`
            });

          results.push({ id: webhook.id, status: 'skipped', message: 'Unsupported operation' });
        }

        processedCount++;

      } catch (error) {
        console.error(`❌ Error processing webhook ${webhook.id}:`, error);
        
        // Mark webhook with error using the new function
        await supabase
          .rpc('mark_webhook_processed', { 
            webhook_id: webhook.id, 
            success: false,
            error_msg: error.message 
          });

        results.push({ 
          id: webhook.id, 
          status: 'error', 
          message: error.message 
        });
        errorCount++;
      }
    });

    // Wait for all webhooks to be processed
    await Promise.allSettled(processingPromises);

    // Get current stats
    const { data: stats } = await supabase.rpc('get_webhook_stats');
    
    console.log(`📊 Processing complete: ${processedCount} successful, ${errorCount} errors`);
    console.log(`📈 Queue stats:`, stats?.[0]);

    return new Response(JSON.stringify({ 
      message: 'Enhanced email automation processed',
      processed: processedCount,
      errors: errorCount,
      total: webhooks.length,
      results: results,
      queue_stats: stats?.[0] || null,
      timestamp: new Date().toISOString()
    }), {
      status: 200,
      headers: { 'Content-Type': 'application/json', ...corsHeaders },
    });

  } catch (error) {
    console.error('💥 Error in enhanced email automation:', error);
    
    return new Response(JSON.stringify({ 
      error: error.message,
      timestamp: new Date().toISOString()
    }), {
      status: 500,
      headers: { 'Content-Type': 'application/json', ...corsHeaders },
    });
  }
});

// Enhanced function to forward webhook to n8n
async function forwardWebhookToN8n(webhook: WebhookRecord) {
  console.log(`📤 Forwarding webhook ${webhook.id} to n8n...`);
  
  // Prepare enhanced payload for n8n
  const n8nPayload = {
    type: 'INSERT',
    table: 'webhook_queue',
    record: {
      id: webhook.id,
      payload: webhook.payload,
      operation: webhook.operation,
      table_name: webhook.table_name,
      created_at: webhook.created_at,
      processed: false,
      attempts: webhook.attempts,
      max_attempts: webhook.max_attempts
    },
    schema: 'public',
    old_record: null,
    // Enhanced metadata for better email processing
    enhanced_metadata: {
      webhook_type: webhook.payload?.webhook_type || 'unknown',
      email_purpose: webhook.payload?.email_purpose || 'notification',
      template_code: webhook.payload?.template_code,
      candidate_email: webhook.payload?.candidate_email,
      candidate_name: webhook.payload?.candidate_name,
      candidate_phone: webhook.payload?.candidate_phone,
      status_transition: webhook.payload?.transition,
      created_by_trigger: webhook.payload?.created_by_trigger || false,
      validation_passed: true,
      processing_timestamp: new Date().toISOString()
    }
  };

  console.log(`📋 Enhanced n8n payload:`, {
    webhookId: webhook.id,
    operation: webhook.operation,
    tableName: webhook.table_name,
    hasPayload: !!webhook.payload,
    candidateEmail: webhook.payload?.candidate_email,
    templateCode: webhook.payload?.template_code
  });

  try {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 30000); // 30 second timeout

    const response = await fetch(N8N_WEBHOOK_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-webhook-secret': N8N_WEBHOOK_SECRET,
        'User-Agent': 'Supabase-Enhanced-Edge-Function/2.0',
        'X-Webhook-Source': 'supabase-enhanced',
        'X-Processing-Timestamp': new Date().toISOString()
      },
      body: JSON.stringify(n8nPayload),
      signal: controller.signal
    });

    clearTimeout(timeoutId);

    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(`n8n webhook responded with ${response.status}: ${errorText}`);
    }

    const result = await response.json();
    console.log(`✅ n8n response for webhook ${webhook.id}:`, {
      status: response.status,
      success: result.success || 'unknown',
      message: result.message || 'no message',
      processedAt: new Date().toISOString()
    });

    return result;
  } catch (error) {
    if (error.name === 'AbortError') {
      throw new Error('n8n request timeout after 30 seconds');
    }
    console.error(`❌ Failed to forward webhook ${webhook.id} to n8n:`, error);
    throw new Error(`n8n forwarding failed: ${error.message}`);
  }
}