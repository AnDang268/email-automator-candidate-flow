/**
 * Create Sample Data for Testing
 * Run: npx tsx create-sample-data.ts
 */
import { createClient } from '@supabase/supabase-js'
import { config } from 'dotenv'

config()

const supabaseUrl = process.env.VITE_SUPABASE_URL!
const supabaseAnonKey = process.env.VITE_SUPABASE_ANON_KEY!

const supabase = createClient(supabaseUrl, supabaseAnonKey)

async function createSampleData() {
  console.log('🚀 Creating sample data...\n')

  // Check if user is logged in
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) {
    console.log('❌ Please login first!')
    console.log('Run: npm run dev')
    console.log('Then open http://localhost:8080 and login')
    return
  }

  console.log('✅ User logged in:', user.email)

  // 1. Create sample candidates
  console.log('\n1. Creating sample candidates...')
  const candidates = [
    {
      full_name: 'Nguyễn Văn A',
      email: 'nguyenvana@example.com',
      phone: '0901234567',
      cv_url: null,
      source: 'REFERRAL',
      notes: 'Ứng viên giới thiệu từ nhân viên'
    },
    {
      full_name: 'Trần Thị B',
      email: 'tranthib@example.com',
      phone: '0912345678',
      cv_url: null,
      source: 'LINKEDIN',
      notes: 'Tìm trên LinkedIn'
    },
    {
      full_name: 'Lê Văn C',
      email: 'levanc@example.com',
      phone: '0923456789',
      cv_url: null,
      source: 'CAREER_SITE',
      notes: 'Nộp đơn qua website'
    }
  ]

  const { data: insertedCandidates, error: candidatesError } = await supabase
    .from('candidates')
    .insert(candidates)
    .select()

  if (candidatesError) {
    console.error('❌ Error creating candidates:', candidatesError)
    return
  }

  console.log(`✅ Created ${insertedCandidates.length} candidates`)

  // 2. Create applications for candidates
  console.log('\n2. Creating applications...')
  const applications = insertedCandidates.map((candidate, idx) => ({
    candidate_id: candidate.id,
    position: idx === 0 ? 'Software Engineer' : idx === 1 ? 'UI/UX Designer' : 'Product Manager',
    department: 'IT',
    status: idx === 0 ? 'PENDING' : idx === 1 ? 'INTERVIEW' : 'PENDING',
    priority: 'NORMAL',
    hr_handler: 'HR Team',
    notes: `Application for ${candidate.full_name}`,
    interview_date: idx === 1 ? new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString() : null
  }))

  const { data: insertedApplications, error: applicationsError } = await supabase
    .from('applications')
    .insert(applications)
    .select()

  if (applicationsError) {
    console.error('❌ Error creating applications:', applicationsError)
    return
  }

  console.log(`✅ Created ${insertedApplications.length} applications`)

  // 3. Create sample assets
  console.log('\n3. Creating sample assets...')
  const assets = [
    {
      asset_code: 'LAP-001',
      asset_name: 'Laptop Dell Latitude 5520',
      category: 'COMPUTER',
      department: 'IT',
      status: 'ACTIVE',
      condition: 'GOOD',
      manufacturer: 'Dell',
      model: 'Latitude 5520',
      cpu: 'Intel Core i5',
      ram: '16GB',
      storage: '512GB SSD',
      assigned_to: 'Nguyễn Văn A'
    },
    {
      asset_code: 'LAP-002',
      asset_name: 'Laptop MacBook Pro',
      category: 'COMPUTER',
      department: 'Design',
      status: 'ACTIVE',
      condition: 'EXCELLENT',
      manufacturer: 'Apple',
      model: 'MacBook Pro 14"',
      cpu: 'M2 Pro',
      ram: '16GB',
      storage: '512GB SSD',
      assigned_to: 'Trần Thị B'
    },
    {
      asset_code: 'MOB-001',
      asset_name: 'iPhone 13 Pro',
      category: 'MOBILE',
      department: 'Sales',
      status: 'ACTIVE',
      condition: 'GOOD',
      manufacturer: 'Apple',
      model: 'iPhone 13 Pro',
      storage: '256GB',
      assigned_to: 'Lê Văn C'
    }
  ]

  const { data: insertedAssets, error: assetsError } = await supabase
    .from('basic_assets')
    .insert(assets)
    .select()

  if (assetsError) {
    console.error('❌ Error creating assets:', assetsError)
    console.error('Details:', assetsError.message)
    console.error('Code:', assetsError.code)
    console.error('Hint:', assetsError.hint)
  } else {
    console.log(`✅ Created ${insertedAssets.length} assets`)
  }

  console.log('\n✅ Sample data creation complete!')
  console.log('\n📊 Summary:')
  console.log(`  - Candidates: ${insertedCandidates.length}`)
  console.log(`  - Applications: ${insertedApplications.length}`)
  console.log(`  - Assets: ${insertedAssets?.length || 0}`)
  console.log('\n🌐 Open http://localhost:8080 to see the data!')
}

createSampleData().catch(console.error)
