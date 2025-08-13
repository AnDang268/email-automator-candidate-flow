#!/usr/bin/env node

import { execSync } from 'child_process'
import fs from 'fs'
import path from 'path'

interface TestResult {
  file: string
  passed: number
  failed: number
  skipped: number
  duration: number
  status: 'passed' | 'failed' | 'error'
  output: string
}

class ButtonTestRunner {
  private results: TestResult[] = []

  async runAllTests(): Promise<void> {
    console.log('🚀 Starting comprehensive button and interaction testing...\n')

    try {
      // Install dependencies if not already installed
      await this.ensureDependencies()

      // Run all test suites
      const testFiles = [
        'button-interactions.test.tsx',
        'database-operations.test.ts',
        'navigation.test.tsx'
      ]

      for (const testFile of testFiles) {
        await this.runTestFile(testFile)
      }

      // Generate comprehensive report
      this.generateReport()
      
    } catch (error) {
      console.error('❌ Test runner failed:', error)
      process.exit(1)
    }
  }

  private async ensureDependencies(): Promise<void> {
    console.log('📦 Ensuring test dependencies are installed...')
    
    const packageJsonPath = path.join(process.cwd(), 'package.json')
    if (!fs.existsSync(packageJsonPath)) {
      throw new Error('package.json not found in current directory')
    }

    const packageJson = JSON.parse(fs.readFileSync(packageJsonPath, 'utf-8'))
    const requiredDeps = [
      '@testing-library/react',
      '@testing-library/jest-dom',
      '@testing-library/user-event',
      'vitest',
      'jsdom',
      '@vitest/ui',
      '@vitest/coverage-v8'
    ]

    const missingDeps = requiredDeps.filter(dep => 
      !packageJson.devDependencies?.[dep] && !packageJson.dependencies?.[dep]
    )

    if (missingDeps.length > 0) {
      console.log(`Installing missing dependencies: ${missingDeps.join(', ')}`)
      try {
        execSync(`npm install --save-dev ${missingDeps.join(' ')}`, { 
          stdio: 'inherit',
          cwd: process.cwd()
        })
      } catch (error) {
        console.error('Failed to install dependencies:', error)
        throw error
      }
    }

    console.log('✅ Dependencies verified\n')
  }

  private async runTestFile(testFile: string): Promise<void> {
    console.log(`🧪 Running ${testFile}...`)
    const startTime = Date.now()
    
    try {
      const output = execSync(
        `npx vitest run src/test/${testFile} --reporter=verbose`,
        { 
          encoding: 'utf-8',
          cwd: process.cwd(),
          stdio: 'pipe'
        }
      )

      const duration = Date.now() - startTime
      
      // Parse test output (simplified parsing)
      const lines = output.split('\n')
      let passed = 0
      let failed = 0
      let skipped = 0

      lines.forEach(line => {
        if (line.includes('✓') || line.includes('PASS')) passed++
        if (line.includes('✗') || line.includes('FAIL')) failed++
        if (line.includes('○') || line.includes('SKIP')) skipped++
      })

      this.results.push({
        file: testFile,
        passed,
        failed,
        skipped,
        duration,
        status: failed > 0 ? 'failed' : 'passed',
        output
      })

      console.log(`  ✅ ${testFile}: ${passed} passed, ${failed} failed, ${skipped} skipped (${duration}ms)\n`)

    } catch (error: any) {
      const duration = Date.now() - startTime
      
      this.results.push({
        file: testFile,
        passed: 0,
        failed: 1,
        skipped: 0,
        duration,
        status: 'error',
        output: error.stdout || error.message || 'Unknown error'
      })

      console.log(`  ❌ ${testFile}: Error running tests (${duration}ms)`)
      console.log(`     Error: ${error.message}\n`)
    }
  }

  private generateReport(): void {
    console.log('\n📊 TEST SUMMARY REPORT')
    console.log('='.repeat(60))

    const totalPassed = this.results.reduce((sum, r) => sum + r.passed, 0)
    const totalFailed = this.results.reduce((sum, r) => sum + r.failed, 0)
    const totalSkipped = this.results.reduce((sum, r) => sum + r.skipped, 0)
    const totalDuration = this.results.reduce((sum, r) => sum + r.duration, 0)

    console.log(`\n🎯 OVERALL RESULTS:`)
    console.log(`   Total Tests: ${totalPassed + totalFailed + totalSkipped}`)
    console.log(`   ✅ Passed: ${totalPassed}`)
    console.log(`   ❌ Failed: ${totalFailed}`)
    console.log(`   ⏭️  Skipped: ${totalSkipped}`)
    console.log(`   ⏱️  Total Time: ${totalDuration}ms`)
    
    const successRate = totalPassed / (totalPassed + totalFailed) * 100
    console.log(`   📈 Success Rate: ${successRate.toFixed(1)}%`)

    console.log(`\n📝 DETAILED RESULTS:`)
    this.results.forEach(result => {
      const status = result.status === 'passed' ? '✅' : 
                    result.status === 'failed' ? '❌' : '⚠️'
      
      console.log(`   ${status} ${result.file}`)
      console.log(`      Passed: ${result.passed}, Failed: ${result.failed}, Skipped: ${result.skipped}`)
      console.log(`      Duration: ${result.duration}ms`)
      
      if (result.status !== 'passed') {
        console.log(`      Output: ${result.output.substring(0, 200)}...`)
      }
      console.log('')
    })

    // Generate detailed HTML report
    this.generateHTMLReport()

    if (totalFailed > 0) {
      console.log('❌ Some tests failed. Please review and fix the issues.')
      process.exit(1)
    } else {
      console.log('🎉 All tests passed successfully!')
    }
  }

  private generateHTMLReport(): void {
    const htmlContent = `
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Button Testing Report</title>
    <style>
        body { font-family: Arial, sans-serif; margin: 20px; background: #f5f5f5; }
        .container { max-width: 1200px; margin: 0 auto; background: white; padding: 20px; border-radius: 8px; box-shadow: 0 2px 10px rgba(0,0,0,0.1); }
        .header { text-align: center; color: #333; border-bottom: 2px solid #007acc; padding-bottom: 20px; margin-bottom: 30px; }
        .summary { display: grid; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); gap: 20px; margin-bottom: 30px; }
        .stat-card { background: #f8f9fa; padding: 15px; border-radius: 6px; text-align: center; border-left: 4px solid #007acc; }
        .stat-number { font-size: 24px; font-weight: bold; color: #007acc; }
        .stat-label { color: #666; font-size: 14px; margin-top: 5px; }
        .test-results { margin-top: 20px; }
        .test-file { background: #fff; border: 1px solid #ddd; border-radius: 6px; margin-bottom: 15px; overflow: hidden; }
        .test-header { background: #f8f9fa; padding: 15px; border-bottom: 1px solid #ddd; display: flex; justify-content: space-between; align-items: center; }
        .test-content { padding: 15px; }
        .status-passed { color: #28a745; }
        .status-failed { color: #dc3545; }
        .status-error { color: #ffc107; }
        .progress-bar { width: 100%; height: 20px; background: #e9ecef; border-radius: 10px; overflow: hidden; margin: 10px 0; }
        .progress-fill { height: 100%; background: linear-gradient(90deg, #28a745, #007acc); transition: width 0.3s ease; }
    </style>
</head>
<body>
    <div class="container">
        <div class="header">
            <h1>🧪 Button & Interaction Testing Report</h1>
            <p>Generated on ${new Date().toLocaleString()}</p>
        </div>
        
        <div class="summary">
            <div class="stat-card">
                <div class="stat-number">${this.results.reduce((sum, r) => sum + r.passed + r.failed + r.skipped, 0)}</div>
                <div class="stat-label">Total Tests</div>
            </div>
            <div class="stat-card">
                <div class="stat-number status-passed">${this.results.reduce((sum, r) => sum + r.passed, 0)}</div>
                <div class="stat-label">Passed</div>
            </div>
            <div class="stat-card">
                <div class="stat-number status-failed">${this.results.reduce((sum, r) => sum + r.failed, 0)}</div>
                <div class="stat-label">Failed</div>
            </div>
            <div class="stat-card">
                <div class="stat-number">${this.results.reduce((sum, r) => sum + r.duration, 0)}ms</div>
                <div class="stat-label">Total Time</div>
            </div>
        </div>

        <div class="progress-bar">
            <div class="progress-fill" style="width: ${(this.results.reduce((sum, r) => sum + r.passed, 0) / this.results.reduce((sum, r) => sum + r.passed + r.failed, 0) * 100) || 0}%"></div>
        </div>

        <div class="test-results">
            <h2>Test Files Results</h2>
            ${this.results.map(result => `
                <div class="test-file">
                    <div class="test-header">
                        <h3>${result.file}</h3>
                        <span class="status-${result.status}">${result.status.toUpperCase()}</span>
                    </div>
                    <div class="test-content">
                        <p><strong>Passed:</strong> ${result.passed} | <strong>Failed:</strong> ${result.failed} | <strong>Skipped:</strong> ${result.skipped}</p>
                        <p><strong>Duration:</strong> ${result.duration}ms</p>
                        ${result.status !== 'passed' ? `<pre style="background: #f8f9fa; padding: 10px; border-radius: 4px; overflow-x: auto; font-size: 12px;">${result.output}</pre>` : ''}
                    </div>
                </div>
            `).join('')}
        </div>
    </div>
</body>
</html>`

    const reportPath = path.join(process.cwd(), 'test-report.html')
    fs.writeFileSync(reportPath, htmlContent)
    console.log(`📋 Detailed HTML report generated: ${reportPath}`)
  }
}

// Run tests if this script is executed directly
if (require.main === module) {
  const runner = new ButtonTestRunner()
  runner.runAllTests().catch(error => {
    console.error('Test runner failed:', error)
    process.exit(1)
  })
}

export default ButtonTestRunner