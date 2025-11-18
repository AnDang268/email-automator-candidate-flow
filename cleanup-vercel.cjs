#!/usr/bin/env node

/**
 * 🧹 VERCEL DEPLOYMENTS CLEANUP SCRIPT
 * Xóa các deployments cũ hơn 13/11/2025
 */

const { execSync } = require('child_process');

async function main() {
  try {
    console.log('🧹 Bắt đầu dọn dẹp Vercel deployments cũ trước 13/11/2025...\n');

    // Cutoff date: 2025-11-13 00:00:00 UTC (timestamp in seconds)
    const CUTOFF_TIMESTAMP = 1731456000; // 2025-11-13 00:00:00 UTC
    
    // Lấy danh sách deployments
    console.log('📋 Đang lấy danh sách deployments...');
    
    let deploymentsList;
    try {
      deploymentsList = execSync('vercel ls --json', { encoding: 'utf8', timeout: 30000 });
    } catch (error) {
      console.error('❌ Lỗi khi lấy danh sách deployments:', error.message);
      process.exit(1);
    }

    let deployments;
    try {
      deployments = JSON.parse(deploymentsList);
    } catch (error) {
      console.error('❌ Lỗi parse JSON deployments:', error.message);
      process.exit(1);
    }

    if (!deployments || !Array.isArray(deployments)) {
      console.log('ℹ️  Không tìm thấy deployments nào');
      return;
    }

    console.log(`📊 Tìm thấy ${deployments.length} deployments\n`);

    let deletedCount = 0;
    let keptCount = 0;
    let errorCount = 0;

    // Duyệt qua từng deployment
    for (const deployment of deployments) {
      const { url, created, state, target } = deployment;
      const createdTimestamp = Math.floor(new Date(created).getTime() / 1000);
      const createdDate = new Date(created).toLocaleString('vi-VN');

      // Skip production deployments (giữ lại production)
      if (target === 'production') {
        console.log(`🔒 Production: ${url} (${createdDate}) - KEPT`);
        keptCount++;
        continue;
      }

      // So sánh với cutoff date
      if (createdTimestamp < CUTOFF_TIMESTAMP) {
        console.log(`🗑️  Deleting: ${url} (${createdDate})`);

        try {
          execSync(`vercel rm ${url} --yes`, { encoding: 'utf8', timeout: 15000 });
          deletedCount++;
          console.log(`   ✅ Deleted successfully`);
        } catch (error) {
          errorCount++;
          console.log(`   ❌ Failed to delete: ${error.message}`);
        }

        // Rate limiting - đợi 1 giây giữa các requests
        await new Promise(resolve => setTimeout(resolve, 1000));
      } else {
        console.log(`✅ Keeping: ${url} (${createdDate})`);
        keptCount++;
      }
    }

    console.log('\n📊 Cleanup Summary:');
    console.log(`  🗑️  Deleted: ${deletedCount} deployments`);
    console.log(`  ✅ Kept: ${keptCount} deployments`);
    console.log(`  ❌ Errors: ${errorCount} deployments`);
    console.log(`  ⏰ Cleanup time: ${new Date().toLocaleString('vi-VN')}`);

  } catch (error) {
    console.error('❌ Lỗi tổng quát:', error.message);
    process.exit(1);
  }
}

// Chạy script
main().catch(console.error);