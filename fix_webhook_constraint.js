const { createClient } = require('@supabase/supabase-js');

// Database connection configuration
const supabaseUrl = process.env.SUPABASE_URL || process.env.DATABASE_URL;
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_ANON_KEY;

async function fixWebhookConstraint() {
  console.log('🔧 Starting webhook constraint fix...');
  
  try {
    const supabase = createClient(supabaseUrl, supabaseKey);
    
    // Step 1: Drop existing constraint
    console.log('📝 Step 1: Dropping existing constraint...');
    const { error: dropError } = await supabase.rpc('sql', {
      query: `
        ALTER TABLE public.webhook_queue 
        DROP CONSTRAINT IF EXISTS webhook_queue_operation_check;
      `
    });
    
    if (dropError) {
      console.log('⚠️ Error dropping constraint (may not exist):', dropError.message);
    } else {
      console.log('✅ Constraint dropped successfully');
    }
    
    // Step 2: Ensure column can handle operation names
    console.log('📝 Step 2: Updating column type...');
    const { error: columnError } = await supabase.rpc('sql', {
      query: `
        ALTER TABLE public.webhook_queue 
        ALTER COLUMN operation TYPE varchar(50);
      `
    });
    
    if (columnError) {
      console.log('⚠️ Error updating column:', columnError.message);
    } else {
      console.log('✅ Column type updated successfully');
    }
    
    // Step 3: Add comprehensive constraint
    console.log('📝 Step 3: Adding comprehensive constraint...');
    const { error: constraintError } = await supabase.rpc('sql', {
      query: `
        ALTER TABLE public.webhook_queue 
        ADD CONSTRAINT webhook_queue_operation_check 
        CHECK (operation IN (
            'INSERT', 
            'UPDATE', 
            'DELETE',
            'SEND_EMAIL',
            'SEND_ACTIVATION_EMAIL',
            'SEND_PASSWORD_RESET',
            'SEND_FORGOT_PASSWORD',
            'SEND_PASSWORD',
            'SEND_WELCOME'
        ));
      `
    });
    
    if (constraintError) {
      console.error('❌ Error adding constraint:', constraintError.message);
      throw constraintError;
    } else {
      console.log('✅ Comprehensive constraint added successfully');
    }
    
    // Step 4: Add performance indexes
    console.log('📝 Step 4: Adding performance indexes...');
    const { error: indexError } = await supabase.rpc('sql', {
      query: `
        CREATE INDEX IF NOT EXISTS idx_webhook_queue_operation_processed 
        ON public.webhook_queue(operation, processed) WHERE processed = false;
        
        CREATE INDEX IF NOT EXISTS idx_webhook_queue_created_at 
        ON public.webhook_queue(created_at) WHERE processed = false;
      `
    });
    
    if (indexError) {
      console.log('⚠️ Error adding indexes:', indexError.message);
    } else {
      console.log('✅ Performance indexes added successfully');
    }
    
    console.log('🎉 Webhook constraint fix completed successfully!');
    console.log('');
    console.log('✅ The Vietnamese error "violates check constraint webhook_queue_operation_check" should now be resolved.');
    console.log('✅ All SEND_ operations are now allowed: SEND_EMAIL, SEND_ACTIVATION_EMAIL, SEND_PASSWORD_RESET, SEND_FORGOT_PASSWORD, SEND_PASSWORD, SEND_WELCOME');
    
  } catch (error) {
    console.error('❌ Failed to fix webhook constraint:', error.message);
    process.exit(1);
  }
}

// Run the fix
fixWebhookConstraint();