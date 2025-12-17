#!/usr/bin/env tsx
/**
 * Script to check all routes in App.tsx vs permissions in database
 * Run: npx tsx scripts/verify-menu-routes.ts
 */

import * as fs from 'fs';
import * as path from 'path';

interface Route {
  path: string;
  component?: string;
  line: number;
}

interface PermissionModule {
  code: string;
  menuUrl?: string;
  menuGroup?: string;
}

// Extract all routes from App.tsx
function extractRoutes(appTsxPath: string): Route[] {
  const content = fs.readFileSync(appTsxPath, 'utf-8');
  const lines = content.split('\n');
  const routes: Route[] = [];

  lines.forEach((line, index) => {
    // Match: path="/some-path"
    const pathMatch = line.match(/path=["']([^"']+)["']/);
    if (pathMatch) {
      const path = pathMatch[1];

      // Skip special routes
      if (path === '*' || path === '/auth' || path === '/' || path.startsWith(':')) {
        return;
      }

      // Try to find component name
      let component: string | undefined;
      const componentMatch = line.match(/<(\w+)\s/);
      if (componentMatch) {
        component = componentMatch[1];
      }

      routes.push({
        path,
        component,
        line: index + 1
      });
    }
  });

  return routes;
}

// Extract permissions from migration file
function extractPermissionsFromMigration(migrationPath: string): PermissionModule[] {
  const content = fs.readFileSync(migrationPath, 'utf-8');
  const modules: PermissionModule[] = [];

  // Match: WHERE code = 'module_name'
  const codeMatches = content.matchAll(/WHERE code = '([^']+)' AND level = 0/g);

  for (const match of codeMatches) {
    const code = match[1];

    // Find the UPDATE block for this code
    const updateRegex = new RegExp(
      `UPDATE permissions[\\s\\S]*?WHERE code = '${code}' AND level = 0`,
      'g'
    );
    const updateMatch = content.match(updateRegex);

    if (updateMatch) {
      const updateBlock = updateMatch[0];

      // Extract menu_url
      const urlMatch = updateBlock.match(/menu_url['"]\s*,\s*['"](\/[^'"]+)['"]/);
      const menuUrl = urlMatch ? urlMatch[1] : undefined;

      // Extract menu_group
      const groupMatch = updateBlock.match(/menu_group['"]\s*,\s*['""]([^'"]+)['"]/);
      const menuGroup = groupMatch ? groupMatch[1] : undefined;

      modules.push({
        code,
        menuUrl,
        menuGroup
      });
    }
  }

  return modules;
}

// Main verification
function main() {
  const appTsxPath = path.join(process.cwd(), 'src/App.tsx');
  const migrationPath = path.join(
    process.cwd(),
    'supabase/migrations/20251216000010_create_dynamic_sidebar_menu.sql'
  );

  console.log('🔍 Verifying routes vs permissions...\n');

  // 1. Get all routes from App.tsx
  const routes = extractRoutes(appTsxPath);
  console.log(`✅ Found ${routes.length} routes in App.tsx\n`);

  // 2. Get all permissions from migration
  const permissions = extractPermissionsFromMigration(migrationPath);
  console.log(`✅ Found ${permissions.length} permissions with menu_url\n`);

  // 3. Find routes NOT in permissions (missing in sidebar)
  console.log('📋 Routes NOT in sidebar menu:\n');
  const routesByPath = new Map(routes.map(r => [r.path, r]));
  const permissionUrls = new Set(permissions.map(p => p.menuUrl).filter(Boolean));

  const missingInMenu: Route[] = [];
  for (const route of routes) {
    if (!permissionUrls.has(route.path)) {
      missingInMenu.push(route);
    }
  }

  if (missingInMenu.length > 0) {
    missingInMenu.forEach(route => {
      console.log(`   ❌ ${route.path.padEnd(40)} (Line ${route.line})`);
    });
  } else {
    console.log('   ✅ All routes are in menu!\n');
  }

  // 4. Find permissions NOT in routes (404 errors)
  console.log('\n📋 Menu items with 404 errors (no route):\n');
  const errors404: PermissionModule[] = [];

  for (const perm of permissions) {
    if (perm.menuUrl && !routesByPath.has(perm.menuUrl)) {
      errors404.push(perm);
    }
  }

  if (errors404.length > 0) {
    errors404.forEach(perm => {
      console.log(`   ❌ ${perm.code.padEnd(25)} → ${perm.menuUrl} (NO ROUTE!)`);
    });
  } else {
    console.log('   ✅ No 404 errors!\n');
  }

  // 5. Group routes by category
  console.log('\n📊 Routes by category:\n');
  const categories: Record<string, Route[]> = {
    'Candidates': [],
    'Voting': [],
    'Assets': [],
    'Wiki': [],
    'Admin': [],
    'Other': []
  };

  routes.forEach(route => {
    if (route.path.startsWith('/voting')) categories['Voting'].push(route);
    else if (route.path.startsWith('/asset') || route.path.startsWith('/network') ||
             route.path.startsWith('/user-resource') || route.path.startsWith('/contract')) {
      categories['Assets'].push(route);
    }
    else if (route.path.startsWith('/wiki')) categories['Wiki'].push(route);
    else if (route.path.startsWith('/user') || route.path.startsWith('/system') ||
             route.path.startsWith('/master') || route.path.startsWith('/employee') ||
             route.path.startsWith('/permission') || route.path.startsWith('/ai-') ||
             route.path.startsWith('/company-')) {
      categories['Admin'].push(route);
    }
    else if (route.path.includes('candidate') || route.path.startsWith('/analytics') ||
             route.path.startsWith('/evaluation') || route.path.startsWith('/calendar') ||
             route.path.startsWith('/routing') || route.path.includes('import') ||
             route.path.includes('interview')) {
      categories['Candidates'].push(route);
    }
    else categories['Other'].push(route);
  });

  Object.entries(categories).forEach(([cat, routes]) => {
    if (routes.length > 0) {
      console.log(`\n   ${cat} (${routes.length} routes):`);
      routes.forEach(r => {
        const inMenu = permissionUrls.has(r.path) ? '✅' : '❌';
        console.log(`      ${inMenu} ${r.path}`);
      });
    }
  });

  // 6. Summary
  console.log('\n' + '='.repeat(80));
  console.log('📊 SUMMARY:');
  console.log('='.repeat(80));
  console.log(`Total routes: ${routes.length}`);
  console.log(`Routes in menu: ${routes.length - missingInMenu.length}`);
  console.log(`Routes missing in menu: ${missingInMenu.length}`);
  console.log(`Menu items with 404: ${errors404.length}`);
  console.log('='.repeat(80));

  // Return exit code based on errors
  if (errors404.length > 0 || missingInMenu.length > 0) {
    console.log('\n⚠️  Issues found! Please review above.\n');
    process.exit(1);
  } else {
    console.log('\n✅ All good! No issues found.\n');
    process.exit(0);
  }
}

main();
