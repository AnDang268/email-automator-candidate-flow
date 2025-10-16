/**
 * Import Initial Data - CORRECTED VERSION
 *
 * Run: npx tsx scripts/import-initial-data-corrected.ts
 */

import { createClient } from '@supabase/supabase-js'
import * as fs from 'fs'
import * as path from 'path'
import { parse } from 'csv-parse/sync'
import { config } from 'dotenv'

// Load environment variables
config()

const supabaseUrl = process.env.VITE_SUPABASE_URL!
const supabaseAnonKey = process.env.VITE_SUPABASE_ANON_KEY!

if (!supabaseUrl || !supabaseAnonKey) {
  console.error('❌ Missing Supabase credentials')
  process.exit(1)
}

const supabase = createClient(supabaseUrl, supabaseAnonKey)

// ============================================
// HELPERS
// ============================================

function parseCSV(csvPath: string, headerRow: number, dataStartRow: number) {
  const content = fs.readFileSync(csvPath, 'utf-8')
  const lines = content.split('\n')

  // Get header from specified row
  const headerLine = lines[headerRow - 1]
  const headers = headerLine.split(',').map(h => h.trim().replace(/["]/g, ''))

  // Parse data starting from dataStartRow
  const dataLines = lines.slice(dataStartRow - 1).join('\n')
  return parse(dataLines, {
    columns: headers,
    skip_empty_lines: true,
    bom: true,
    relax_quotes: true,
    relax_column_count: true
  })
}

function parseSpecs(specs: string) {
  const cpu = specs.match(/CPU:\s*([^\n]+)/)?.[1]?.trim() || null
  const ram = specs.match(/RAM:\s*([^\n]+)/)?.[1]?.trim() || null
  return { cpu, ram }
}

function parseMobileSpecs(specs: string) {
  const match = specs.match(/(\d+GB)\s*\/\s*(\d+GB)/)
  if (match) return { ram: match[1], storage: match[2] }
  return { ram: null, storage: null }
}

function extractManufacturer(itemName: string): string {
  const match = itemName.match(/^(Lenovo|Dell|HP|Acer|Mac|Vivo|Oppo|Canon|Epson|Ricoh)/i)
  return match ? match[1] : 'Unknown'
}

function mapCondition(status: string): string {
  const map: Record<string, string> = {
    'Tốt': 'GOOD',
    'bình thường': 'FAIR',
    'Like new': 'EXCELLENT'
  }
  return map[status] || 'GOOD'
}

function cleanPhone(phone: string): string {
  return phone.replace(/[\s\-]/g, '')
}

let counter = 1
function genCode(prefix: string): string {
  return `${prefix}-${String(counter++).padStart(3, '0')}`
}

function genEmpId(name: string): string {
  const initials = name.split(' ').map(p => p[0]).join('')
  const rand = Math.floor(Math.random() * 1000).toString().padStart(3, '0')
  return `EMP-${initials}-${rand}`.toUpperCase()
}

// ============================================
// IMPORT FUNCTIONS
// ============================================

async function importLaptops() {
  console.log('\n💻 Importing Laptops...')
  const records = parseCSV(path.join(process.cwd(), 'docs/import-data/sheet_09_Laptops_PC.csv'), 3, 4)
  console.log(`  Found ${records.length} records in CSV`)
  if (records.length > 0) {
    console.log(`  Columns:`, Object.keys(records[0]))
    console.log(`  First row:`, records[0])
  }
  const assets = []

  for (const row of records) {
    if (!row['Item name']?.trim() || !row['Department']?.trim()) continue

    const specs = parseSpecs(row['Specifications'] || '')
    assets.push({
      asset_code: genCode('LAPTOP'),
      asset_name: row['Item name'],
      category: 'COMPUTER',
      subcategory: 'LAPTOP',
      department: row['Department'],
      assigned_to: row['Current user']?.trim() || null,
      manufacturer: extractManufacturer(row['Item name']),
      model: row['Item name'],
      cpu: specs.cpu,
      ram: specs.ram,
      status: 'ACTIVE',
      condition: mapCondition(row['Status'] || 'Tốt'),
      notes: row['Notes'] || null,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString()
    })
  }

  if (assets.length > 0) {
    const { data, error } = await supabase.from('basic_assets').insert(assets).select()
    if (error) {
      console.error('❌ Error:', error.message)
      return { success: false, count: 0 }
    }
    console.log(`✅ Imported ${data.length} laptops`)
    return { success: true, count: data.length }
  }
  return { success: true, count: 0 }
}

async function importMobiles() {
  console.log('\n📱 Importing Mobiles...')
  const records = parseCSV(path.join(process.cwd(), 'docs/import-data/sheet_10_Mobiles.csv'), 3, 4)
  const assets = []

  for (const row of records) {
    if (!row['Item name']?.trim() || !row['Department']?.trim()) continue

    const specs = parseMobileSpecs(row['Specifications'] || '')
    assets.push({
      asset_code: genCode('MOBILE'),
      asset_name: row['Item name'],
      category: 'MOBILE',
      department: row['Department'],
      assigned_to: row['Current user']?.trim() || null,
      manufacturer: extractManufacturer(row['Item name']),
      model: row['Item name'],
      ram: specs.ram,
      storage: specs.storage,
      color: row['Màu sắc'] || null,
      status: 'ACTIVE',
      condition: 'GOOD',
      notes: row['Notes'] || null,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString()
    })
  }

  if (assets.length > 0) {
    const { data, error } = await supabase.from('basic_assets').insert(assets).select()
    if (error) {
      console.error('❌ Error:', error.message)
      return { success: false, count: 0 }
    }
    console.log(`✅ Imported ${data.length} mobiles`)
    return { success: true, count: data.length }
  }
  return { success: true, count: 0 }
}

async function importPrinters() {
  console.log('\n🖨️  Importing Printers...')
  const records = parseCSV(path.join(process.cwd(), 'docs/import-data/sheet_13_Printers.csv'), 3, 4)
  const assets = []

  for (const row of records) {
    if (!row['Item name']?.trim() || !row['Department']?.trim()) continue

    assets.push({
      asset_code: genCode('PRINTER'),
      asset_name: row['Item name'],
      category: 'PRINTER',
      department: row['Department'],
      assigned_to: row['Current user']?.trim() || null,
      manufacturer: extractManufacturer(row['Item name']),
      model: row['Item name'],
      status: 'ACTIVE',
      condition: mapCondition(row['Status'] || 'Tốt'),
      notes: row['Notes'] || null,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString()
    })
  }

  if (assets.length > 0) {
    const { data, error } = await supabase.from('basic_assets').insert(assets).select()
    if (error) {
      console.error('❌ Error:', error.message)
      return { success: false, count: 0 }
    }
    console.log(`✅ Imported ${data.length} printers`)
    return { success: true, count: data.length }
  }
  return { success: true, count: 0 }
}

async function importSIMs() {
  console.log('\n📞 Importing SIM cards...')
  const records = parseCSV(path.join(process.cwd(), 'docs/import-data/sheet_11_SIMs.csv'), 3, 4)
  const resources = []

  for (const row of records) {
    const phone = row['Số thuê bao']?.trim()
    if (!phone) continue

    const empName = row['Người sử dụng hiện tại']?.trim() || 'Unassigned'
    resources.push({
      employee_id: genEmpId(empName),
      employee_name: empName,
      department: row['Phòng ban']?.trim() || 'Unknown',
      resource_type: 'SIM_CARD',
      resource_name: `SIM ${cleanPhone(phone)}`,
      resource_description: `${row['Nhà mạng']} - ${row['Gói cước tháng']}`,
      phone_number: cleanPhone(phone),
      carrier: row['Nhà mạng'] || null,
      data_plan: row['Gói cước tháng'] || null,
      status: 'ACTIVE',
      allocated_date: new Date().toISOString().split('T')[0],
      notes: row['Ghi chú'] || null,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString()
    })
  }

  if (resources.length > 0) {
    const { data, error } = await supabase.from('user_resources').insert(resources).select()
    if (error) {
      console.error('❌ Error:', error.message)
      return { success: false, count: 0 }
    }
    console.log(`✅ Imported ${data.length} SIM cards`)
    return { success: true, count: data.length }
  }
  return { success: true, count: 0 }
}

async function importSoftwareContracts() {
  console.log('\n💼 Importing Software Contracts...')
  const records = parseCSV(path.join(process.cwd(), 'docs/import-data/sheet_04_Tai_san_so.csv'), 3, 4)
  const contracts = []

  const softwareMap: Record<string, string> = {
    'MICROSOFT 365 FAMILY': 'Microsoft',
    'ZOOM': 'Zoom Video Communications',
    'ChatGPT': 'OpenAI',
    'Google Workspace': 'Google',
    'Canva Pro': 'Canva',
    'POWER BI ONLINE': 'Microsoft'
  }

  for (const row of records) {
    const company = row['Company']?.trim()
    if (!company || !softwareMap[company]) continue

    const status = row['Status']?.trim() || ''
    let endDate = null
    const dateMatch = status.match(/(\d{2})\/(\d{2})\/(\d{4})/)
    if (dateMatch) {
      endDate = `${dateMatch[3]}-${dateMatch[2]}-${dateMatch[1]}`
    }

    contracts.push({
      contract_number: `SW-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      contract_title: `${company} - ${row['Description'] || ''}`,
      description: row['Description'] || '',
      contract_type: 'SOFTWARE_SUBSCRIPTION',
      counterparty_name: softwareMap[company],
      department: 'IT',
      status: 'ACTIVE',
      end_date: endDate,
      notes: row['Notes'] || null,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString()
    })
  }

  if (contracts.length > 0) {
    const { data, error } = await supabase.from('contracts').insert(contracts).select()
    if (error) {
      console.error('❌ Error:', error.message)
      return { success: false, count: 0 }
    }
    console.log(`✅ Imported ${data.length} software contracts`)
    return { success: true, count: data.length }
  }
  return { success: true, count: 0 }
}

async function importDomains() {
  console.log('\n🌐 Importing Domains...')
  const records = parseCSV(path.join(process.cwd(), 'docs/import-data/sheet_05_Website_Domain.csv'), 2, 3)
  const contracts = []

  for (const row of records) {
    const content = row['Nội dung']?.trim()
    if (!content || !content.includes('domain')) continue

    const domainMatch = content.match(/([\w\-]+\.com)/i)
    const domain = domainMatch ? domainMatch[1] : content

    const endDateStr = row['Thời hạn']?.trim()
    let endDate = null
    if (endDateStr) {
      const parts = endDateStr.split('/')
      if (parts.length === 3) {
        endDate = `${parts[2]}-${parts[1]}-${parts[0]}`
      }
    }

    contracts.push({
      contract_number: `DOMAIN-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      contract_title: `Domain: ${domain}`,
      description: content,
      contract_type: 'DOMAIN',
      counterparty_name: row['Nhà cung cấp'] || 'Unknown',
      department: 'IT',
      status: 'ACTIVE',
      end_date: endDate,
      notes: row['Note'] || null,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString()
    })
  }

  if (contracts.length > 0) {
    const { data, error } = await supabase.from('contracts').insert(contracts).select()
    if (error) {
      console.error('❌ Error:', error.message)
      return { success: false, count: 0 }
    }
    console.log(`✅ Imported ${data.length} domains`)
    return { success: true, count: data.length }
  }
  return { success: true, count: 0 }
}

// ============================================
// MAIN
// ============================================

async function main() {
  console.log('🚀 Starting Import...\n')

  const results = {
    laptops: await importLaptops(),
    mobiles: await importMobiles(),
    printers: await importPrinters(),
    sims: await importSIMs(),
    software: await importSoftwareContracts(),
    domains: await importDomains()
  }

  console.log('\n==============================================')
  console.log('📊 Summary:')
  console.log(`  Laptops: ${results.laptops.count}`)
  console.log(`  Mobiles: ${results.mobiles.count}`)
  console.log(`  Printers: ${results.printers.count}`)
  console.log(`  SIMs: ${results.sims.count}`)
  console.log(`  Software: ${results.software.count}`)
  console.log(`  Domains: ${results.domains.count}`)

  const total = Object.values(results).reduce((sum, r) => sum + r.count, 0)
  console.log(`\n✅ Total: ${total} records`)
}

main()
  .then(() => process.exit(0))
  .catch(error => {
    console.error('\n❌ Import failed:', error)
    process.exit(1)
  })
