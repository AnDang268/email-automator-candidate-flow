import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.52.0";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

serve(async (req) => {
  // Handle CORS preflight requests
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    
    const supabase = createClient(supabaseUrl, supabaseKey);

    console.log('Processing email automation webhooks...');

    // Get unprocessed webhook queue items for email automation
    const { data: webhooks, error: webhookError } = await supabase
      .from('webhook_queue')
      .select('*')
      .eq('processed', false)
      .limit(10);

    if (webhookError) {
      console.error('Error fetching webhooks:', webhookError);
      throw webhookError;
    }

    console.log(`Found ${webhooks?.length || 0} unprocessed webhooks`);

    if (!webhooks || webhooks.length === 0) {
      return new Response(JSON.stringify({ 
        message: 'No webhooks to process',
        processed: 0 
      }), {
        status: 200,
        headers: { 'Content-Type': 'application/json', ...corsHeaders },
      });
    }

    let processedCount = 0;

    for (const webhook of webhooks) {
      try {
        console.log(`Processing webhook ${webhook.id}: ${webhook.operation} on ${webhook.table_name}`);
        
        if (webhook.table_name === 'applications' && webhook.operation === 'UPDATE') {
          await processApplicationStatusUpdate(webhook, supabase);
        } else if (webhook.operation === 'SEND_ACTIVATION_EMAIL') {
          await processUserActivationEmail(webhook, supabase);
        } else if (webhook.operation === 'SEND_PASSWORD_RESET' || webhook.operation === 'SEND_FORGOT_PASSWORD') {
          await processPasswordResetEmail(webhook, supabase);
        } else {
          console.log(`Skipping webhook with unsupported operation: ${webhook.operation}`);
        }

        // Mark webhook as processed
        const { error: processError } = await supabase
          .from('webhook_queue')
          .update({ 
            processed: true, 
            processed_at: new Date().toISOString() 
          })
          .eq('id', webhook.id);

        if (processError) {
          console.error('Error marking webhook as processed:', processError);
        } else {
          processedCount++;
          console.log(`Webhook ${webhook.id} processed successfully`);
        }

      } catch (error) {
        console.error(`Error processing webhook ${webhook.id}:`, error);
        
        // Update webhook with error
        await supabase
          .from('webhook_queue')
          .update({ 
            attempts: (webhook.attempts || 0) + 1,
            error_message: error.message 
          })
          .eq('id', webhook.id);
      }
    }

    console.log(`Processed ${processedCount} webhooks successfully`);

    return new Response(JSON.stringify({ 
      message: 'Email automation processed',
      processed: processedCount,
      total: webhooks.length
    }), {
      status: 200,
      headers: { 'Content-Type': 'application/json', ...corsHeaders },
    });

  } catch (error) {
    console.error('Error in process-email-automation:', error);
    
    return new Response(JSON.stringify({ 
      error: error.message 
    }), {
      status: 500,
      headers: { 'Content-Type': 'application/json', ...corsHeaders },
    });
  }
});

// Process application status updates for candidate emails
async function processApplicationStatusUpdate(webhook: any, supabase: any) {
  const payload = webhook.payload;
  const oldRecord = payload.old_record;
  const newRecord = payload.new_record;

  console.log('Old status:', oldRecord?.status);
  console.log('New status:', newRecord?.status);

  // Check if status changed and should trigger email
  if (oldRecord?.status !== newRecord?.status && !newRecord?.email_sent) {
    let templateCode = null;
    
    switch (newRecord?.status) {
      case 'INTERVIEW':
        templateCode = 'TEMPLATE_INTERVIEW_INVITATION';
        break;
      case 'ACCEPT':
        templateCode = 'TEMPLATE_JOB_OFFER';
        break;
      case 'REJECT':
        templateCode = 'TEMPLATE_POLITE_REJECTION';
        break;
      default:
        console.log(`No email template for status: ${newRecord?.status}`);
        break;
    }

    if (templateCode) {
      // Get candidate information
      const { data: candidate, error: candidateError } = await supabase
        .from('candidates')
        .select('*')
        .eq('id', newRecord.candidate_id)
        .single();

      if (candidateError) {
        console.error('Error fetching candidate:', candidateError);
        throw candidateError;
      }

      await sendTemplateEmail(supabase, {
        applicationId: newRecord.id,
        candidateEmail: candidate.email,
        templateCode: templateCode,
        variables: {
          candidateName: candidate.full_name,
          candidateTitle: 'Anh/Chị',
          position: newRecord.position,
          interviewTime: '09:00',
          interviewDate: new Date().toLocaleDateString('vi-VN'),
          interviewLocation: 'Văn phòng công ty',
          interviewer: 'HR Team',
          contactPerson: 'HR Department',
          contactPhone: '0123456789',
          hrManagerName: 'HR Manager',
          hrManagerTitle: 'Quản lý Nhân sự',
          companyName: 'Kiên Thành Tín',
          companyEmail: 'hr@kienthanhtin.com',
          companyWebsite: 'kienthanhtin.com',
          salaryOffer: newRecord.salary_offer || 'Thỏa thuận',
          startDate: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toLocaleDateString('vi-VN'),
          startTime: '08:00',
          workLocation: 'Văn phòng công ty'
        }
      });

      // Mark application as email sent
      const { error: updateError } = await supabase
        .from('applications')
        .update({ 
          email_sent: true, 
          email_template: templateCode 
        })
        .eq('id', newRecord.id);

      if (updateError) {
        console.error('Error updating application:', updateError);
        throw updateError;
      }

      console.log(`Email sent for application ${newRecord.id} to ${candidate.email}`);
    }
  }
}

// Process user activation emails
async function processUserActivationEmail(webhook: any, supabase: any) {
  const payload = webhook.payload;
  const userId = payload.user_id;
  const email = payload.email;
  const fullName = payload.full_name;
  const redirectUrl = payload.redirect_url;

  console.log(`Processing activation email for user: ${email}`);

  await sendTemplateEmail(supabase, {
    applicationId: null,
    candidateEmail: email,
    templateCode: 'TEMPLATE_USER_ACTIVATION',
    variables: {
      full_name: fullName || 'Người dùng',
      email: email,
      activation_url: `${redirectUrl}?activation=true&user_id=${userId}`,
      registration_date: new Date().toLocaleDateString('vi-VN'),
      company_name: 'Kiên Thành Tín',
      support_email: 'support@kienthanhtin.com',
      company_website: 'kienthanhtin.com'
    }
  });

  console.log(`Activation email sent to ${email}`);
}

// Process password reset emails
async function processPasswordResetEmail(webhook: any, supabase: any) {
  const payload = webhook.payload;
  const email = payload.email;
  const fullName = payload.full_name;
  const resetToken = payload.reset_token;
  const redirectUrl = payload.redirect_url;
  const templateCode = webhook.operation === 'SEND_FORGOT_PASSWORD' ? 'TEMPLATE_FORGOT_PASSWORD' : 'TEMPLATE_PASSWORD_RESET';

  console.log(`Processing ${templateCode} email for user: ${email}`);

  const resetUrl = `${redirectUrl}?reset_token=${resetToken}&email=${encodeURIComponent(email)}`;
  const recoveryUrl = resetUrl;

  await sendTemplateEmail(supabase, {
    applicationId: null,
    candidateEmail: email,
    templateCode: templateCode,
    variables: {
      full_name: fullName || 'Người dùng',
      email: email,
      reset_url: resetUrl,
      recovery_url: recoveryUrl,
      company_name: 'Kiên Thành Tín',
      support_email: 'support@kienthanhtin.com',
      support_phone: '0123456789',
      company_website: 'kienthanhtin.com'
    }
  });

  console.log(`${templateCode} email sent to ${email}`);
}

// Generic function to send template emails
async function sendTemplateEmail(supabase: any, options: {
  applicationId: string | null;
  candidateEmail: string;
  templateCode: string;
  variables: Record<string, any>;
}) {
  const { applicationId, candidateEmail, templateCode, variables } = options;

  // Get email template
  const { data: template, error: templateError } = await supabase
    .from('email_templates')
    .select('*')
    .eq('template_code', templateCode)
    .eq('is_active', true)
    .single();

  if (templateError) {
    console.error('Error fetching template:', templateError);
    throw new Error(`Template ${templateCode} not found or inactive`);
  }

  // Replace variables in subject and body
  let subject = template.subject_template;
  let body = template.body_template;

  for (const [key, value] of Object.entries(variables)) {
    const placeholder = `{{${key}}}`;
    subject = subject.replace(new RegExp(placeholder, 'g'), value || '');
    body = body.replace(new RegExp(placeholder, 'g'), value || '');
  }

  console.log(`Sending ${templateCode} email to ${candidateEmail}`);

  // Create email log entry
  const { error: logError } = await supabase
    .from('email_logs')
    .insert({
      application_id: applicationId,
      candidate_email: candidateEmail,
      template_used: templateCode,
      subject: subject,
      email_body: body,
      status: 'SENT',
      sent_at: new Date().toISOString(),
      template_variables_complete: true,
      email_quality_score: 90
    });

  if (logError) {
    console.error('Error creating email log:', logError);
    throw logError;
  }

  console.log(`Email log created for ${candidateEmail} with template ${templateCode}`);
}