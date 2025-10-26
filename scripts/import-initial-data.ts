/**
 * Import Initial Data from CSV files
 *
 * Purpose: Import dữ liệu ban đầu từ 15 file CSV vào database
 * Sau khi import xong, file CSV chỉ để tham khảo
 *
 * Run: npx tsx scripts/import-initial-data.ts
 */

import { createClient } from '@supabase/supabase-js'
import * as fs from 'fs'
import * as path from 'path'
import { parse } from 'csv-parse/sync'

// Initialize Supabase client
const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY!
const supabase = createClient(supabaseUrl, supabaseServiceKey)

// Helper: Parse CPU/RAM from laptop specs
function parseSpecs(specs: string) {
  const cpu = specs.match(/CPU:\s*([^\n]+)/)?.[1]?.trim() || null
  const ram = specs.match(/RAM:\s*([^\n]+)/)?.[1]?.trim() || null
  return { cpu, ram }
}

// Helper: Extract manufacturer from item name
function extractManufacturer(itemName: string): string {
  const match = itemName.match(/^(Lenovo|Dell|HP|Acer|Mac|Vivo|Oppo|Samsung|Xiaomi|iPhone)/i)
  return match ? match[1] : 'Unknown'
}

// Helper: Map Vietnamese status to English enum
function mapCondition(vietnameseStatus: string): string {
  const statusMap: Record<string, string> = {
    'Tốt': 'GOOD',
    'bình thường': 'FAIR',
    'Like new': 'EXCELLENT',
    'New': 'NEW'
  }
  return statusMap[vietnameseStatus] || 'GOOD'
}

// Helper: Parse mobile specs "4GB/64GB"
function parseMobileSpecs(specs: string) {
  const match = specs.match(/(\d+GB)\s*\/\s*(\d+GB)/)
  if (match) {
    return { ram: match[1], storage: match[2] }
  }
  return { ram: null, storage: null }
}

// Helper: Clean phone number
function cleanPhoneNumber(phone: string): string {
  return phone.replace(/[\s\-]/g, '')
}

// Helper: Generate asset code
const assetCounters: Record<string, number> = {
  'LAPTOP': 0,
  'MOBILE': 0,
  'CAMERA': 0,
  'PRINTER': 0,
  'SIM': 0
}

function generateAssetCode(category: string): string {
  assetCounters[category] = (assetCounters[category] || 0) + 1
  return `${category}-${String(assetCounters[category]).padStart(3, '0')}`
}

function generateEmployeeId(name: string): string {
  // Simple employee ID generation from name
  const parts = name.split(' ')
  const initials = parts.map(p => p[0]).join('')
  const random = Math.floor(Math.random() * 1000).toString().padStart(3, '0')
  return `EMP-${initials}-${random}`.toUpperCase()
}

// ============================================
// IMPORT FUNCTIONS
// ============================================

async function importLaptops() {
  console.log('\n📦 Importing Laptops from sheet_09...')
  const csvPath = path.join(process.cwd(), 'docs/import-data/sheet_09_Laptops_PC.csv')
  const fileContent = fs.readFileSync(csvPath, 'utf-8')
  const records = parse(fileContent, {
    columns: true,
    skip_empty_lines: true,
    from: 3 // Start from row 3 (row 2 is headers)
  })

  const assets = []

  for (const row of records) {
    // Skip if no item name
    if (!row['Item name']) continue

    const specs = parseSpecs(row['Specifications'] || '')
    const manufacturer = extractManufacturer(row['Item name'])

    const asset = {
      asset_code: generateAssetCode('LAPTOP'),
      asset_name: row['Item name'],
      description: row['Notes'] || null,
      category: 'COMPUTER',
      subcategory: 'LAPTOP',
      department: row['Department'] || 'Unknown',
      assigned_to: row['Current user'] || null,
      status: 'ACTIVE',
      condition: mapCondition(row['Status'] || ''),
      manufacturer,
      model: row['Item name'],
      cpu: specs.cpu,
      ram: specs.ram,
      notes: row['Notes'] || null,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString()
    }

    assets.push(asset)
  }

  if (assets.length > 0) {
    const { data, error } = await supabase
      .from('basic_assets')
      .insert(assets)
      .select()

    if (error) {
      console.error('❌ Error importing laptops:', error)
      return { success: false, count: 0 }
    }

    console.log(`✅ Imported ${data.length} laptops`)
    return { success: true, count: data.length }
  }

  return { success: true, count: 0 }
}

async function importMobiles() {
  console.log('\n📱 Importing Mobiles from sheet_10...')
  const csvPath = path.join(process.cwd(), 'docs/import-data/sheet_10_Mobiles.csv')
  const fileContent = fs.readFileSync(csvPath, 'utf-8')
  const records = parse(fileContent, {
    columns: true,
    skip_empty_lines: true,
    from: 3 // Start from row 3 (row 2 is headers, row 1 is title)
  })

  const assets = []

  for (const row of records) {
    // Skip if no item name
    if (!row['Item name']) continue

    const specs = parseMobileSpecs(row['Specifications'] || '')
    const manufacturer = extractManufacturer(row['Item name'])

    const asset = {
      asset_code: generateAssetCode('MOBILE'),
      asset_name: row['Item name'],
      description: `${row['Specifications'] || ''} - ${row['Màu sắc'] || ''}`.trim(),
      category: 'MOBILE',
      department: row['Department'] || 'Unknown',
      assigned_to: row['Current user'] || null,
      status: 'ACTIVE',
      condition: mapCondition(row['Status'] || 'Tốt'),
      manufacturer,
      model: row['Item name'],
      ram: specs.ram,
      storage: specs.storage,
      color: row['Màu sắc'] || null,
      notes: row['Notes'] || null,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString()
    }

    assets.push(asset)
  }

  if (assets.length > 0) {
    const { data, error } = await supabase
      .from('basic_assets')
      .insert(assets)
      .select()

    if (error) {
      console.error('❌ Error importing mobiles:', error)
      return { success: false, count: 0 }
    }

    console.log(`✅ Imported ${data.length} mobile phones`)
    return { success: true, count: data.length }
  }

  return { success: true, count: 0 }
}

async function importSIMs() {
  console.log('\n📞 Importing SIM cards from sheet_11...')
  const csvPath = path.join(process.cwd(), 'docs/import-data/sheet_11_SIMs.csv')
  const fileContent = fs.readFileSync(csvPath, 'utf-8')
  const records = parse(fileContent, {
    columns: true,
    skip_empty_lines: true,
    from: 3 // Start from row 3
  })

  const resources = []

  for (const row of records) {
    // Skip if no phone number
    const phoneNumber = row['Số thuê bao']
    if (!phoneNumber) continue

    const cleanPhone = cleanPhoneNumber(phoneNumber)
    const employeeName = row['Người sử dụng hiện tại'] || 'Unassigned'

    const resource = {
      employee_id: generateEmployeeId(employeeName),
      employee_name: employeeName,
      department: row['Phòng ban'] || 'Unknown',
      resource_type: 'SIM_CARD',
      resource_name: `SIM ${cleanPhone}`,
      resource_description: `${row['Nhà mạng']} - ${row['Gói cước tháng']}`,
      phone_number: cleanPhone,
      carrier: row['Nhà mạng'] || null,
      data_plan: row['Gói cước tháng'] || null,
      status: 'ACTIVE',
      allocated_date: new Date().toISOString().split('T')[0], // YYYY-MM-DD
      notes: row['Ghi chú'] || null,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString()
    }

    resources.push(resource)
  }

  if (resources.length > 0) {
    const { data, error } = await supabase
      .from('user_resources')
      .insert(resources)
      .select()

    if (error) {
      console.error('❌ Error importing SIMs:', error)
      return { success: false, count: 0 }
    }

    console.log(`✅ Imported ${data.length} SIM cards`)
    return { success: true, count: data.length }
  }

  return { success: true, count: 0 }
}

async function importEmailAccounts() {
  console.log('\n📧 Importing Email accounts from sheet_02...')
  const csvPath = path.join(process.cwd(), 'docs/import-data/sheet_02_Email_Tflexvn.csv')
  const fileContent = fs.readFileSync(csvPath, 'utf-8')
  const records = parse(fileContent, {
    columns: true,
    skip_empty_lines: true,
    from: 3 // Start from row 3
  })

  const resources = []

  for (const row of records) {
    const email = row['Email address']
    if (!email || !email.includes('@')) continue

    const currentUser = row['Current User'] || 'Unassigned'

    const resource = {
      employee_id: generateEmployeeId(currentUser),
      employee_name: currentUser,
      department: row['Department'] || 'Unknown',
      resource_type: 'EMAIL_ACCOUNT',
      resource_name: email,
      resource_description: `Email account: ${email}`,
      email_assigned: email,
      password: row['Mật khẩu mặc định'] || null,
      registered_phone: row['Sdt đăng ký'] || null,
      recovery_email: row['Email khôi phục'] || null,
      status: 'ACTIVE',
      allocated_date: new Date().toISOString().split('T')[0],
      notes: row['Ghi chú'] || null,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString()
    }

    resources.push(resource)
  }

  if (resources.length > 0) {
    const { data, error } = await supabase
      .from('user_resources')
      .insert(resources)
      .select()

    if (error) {
      console.error('❌ Error importing email accounts:', error)
      return { success: false, count: 0 }
    }

    console.log(`✅ Imported ${data.length} email accounts`)
    return { success: true, count: data.length }
  }

  return { success: true, count: 0 }
}

async function importDomains() {
  console.log('\n🌐 Importing Domains from sheet_05...')
  const csvPath = path.join(process.cwd(), 'docs/import-data/sheet_05_Website_Domain.csv')
  const fileContent = fs.readFileSync(csvPath, 'utf-8')
  const records = parse(fileContent, {
    columns: true,
    skip_empty_lines: true,
    from: 2 // Start from row 2
  })

  const contracts = []

  for (const row of records) {
    const content = row['Nội dung']
    if (!content || !content.includes('domain')) continue

    // Extract domain name from content
    const domainMatch = content.match(/([\w\-]+\.com)/i)
    const domain = domainMatch ? domainMatch[1] : content

    // Parse end date "02/07/2026" → Date
    const endDateStr = row['Thời hạn']
    let endDate = null
    if (endDateStr) {
      const parts = endDateStr.split('/')
      if (parts.length === 3) {
        endDate = `${parts[2]}-${parts[1]}-${parts[0]}` // YYYY-MM-DD
      }
    }

    const contract = {
      contract_number: `DOMAIN-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      contract_title: `Domain Registration: ${domain}`,
      description: content,
      contract_type: 'DOMAIN',
      counterparty_name: row['Nhà cung cấp'] || 'Unknown',
      department: 'IT',
      status: row['Trạng thái'] || 'ACTIVE',
      end_date: endDate,
      notes: row['Note'] || null,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString()
    }

    contracts.push(contract)
  }

  if (contracts.length > 0) {
    const { data, error } = await supabase
      .from('contracts')
      .insert(contracts)
      .select()

    if (error) {
      console.error('❌ Error importing domains:', error)
      return { success: false, count: 0 }
    }

    console.log(`✅ Imported ${data.length} domain contracts`)
    return { success: true, count: data.length }
  }

  return { success: true, count: 0 }
}

// ============================================
// MAIN EXECUTION
// ============================================

async function main() {
  console.log('🚀 Starting Initial Data Import...')
  console.log('===================================')

  const results = {
    laptops: { success: false, count: 0 },
    mobiles: { success: false, count: 0 },
    sims: { success: false, count: 0 },
    emails: { success: false, count: 0 },
    domains: { success: false, count: 0 }
  }

  try {
    // Import in order (no dependencies between them)
    results.laptops = await importLaptops()
    results.mobiles = await importMobiles()
    results.sims = await importSIMs()
    results.emails = await importEmailAccounts()
    results.domains = await importDomains()

    // Summary
    console.log('\n===================================')
    console.log('📊 Import Summary:')
    console.log(`  - Laptops: ${results.laptops.count} imported`)
    console.log(`  - Mobiles: ${results.mobiles.count} imported`)
    console.log(`  - SIM cards: ${results.sims.count} imported`)
    console.log(`  - Email accounts: ${results.emails.count} imported`)
    console.log(`  - Domains: ${results.domains.count} imported`)

    const totalCount = Object.values(results).reduce((sum, r) => sum + r.count, 0)
    console.log(`\n✅ Total records imported: ${totalCount}`)

  } catch (error) {
    console.error('\n❌ Fatal error during import:', error)
    process.exit(1)
  }
}

// Run if called directly
if (require.main === module) {
  main()
    .then(() => {
      console.log('\n✨ Import completed successfully!')
      process.exit(0)
    })
    .catch((error) => {
      console.error('\n💥 Import failed:', error)
      process.exit(1)
    })
}

export { main as importInitialData }
