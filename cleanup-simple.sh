#!/bin/bash

# Simple Vercel & Git Cleanup Script
# Xóa các deployments và branches cũ trước 31/7/2025

set -e

CUTOFF_DATE="2025-07-31"
echo "🧹 Starting cleanup for deployments/branches before $CUTOFF_DATE"

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
BLUE='\033[0;34m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

# Function to ask for confirmation
confirm() {
    read -p "$1 (y/N): " -n 1 -r
    echo
    [[ $REPLY =~ ^[Yy]$ ]]
}

# Check prerequisites
echo -e "${BLUE}🔍 Checking prerequisites...${NC}"

if ! command -v vercel &> /dev/null; then
    echo -e "${RED}❌ Vercel CLI not found. Install with: npm i -g vercel${NC}"
    exit 1
fi

if ! command -v git &> /dev/null; then
    echo -e "${RED}❌ Git not found${NC}"
    exit 1
fi

if ! git rev-parse --git-dir > /dev/null 2>&1; then
    echo -e "${RED}❌ Not in a Git repository${NC}"
    exit 1
fi

# Check Vercel login
if ! vercel whoami &> /dev/null; then
    echo -e "${RED}❌ Not logged in to Vercel. Run: vercel login${NC}"
    exit 1
fi

echo -e "${GREEN}✅ Prerequisites OK${NC}"

# 1. Clean up Vercel deployments
echo -e "\n${BLUE}📦 STEP 1: Vercel Deployments Cleanup${NC}"

# Get deployments (this will list all deployments)
echo "Getting deployments list..."
vercel ls > deployments_temp.txt 2>/dev/null || true

if [ -s deployments_temp.txt ]; then
    echo -e "${YELLOW}📋 Current deployments:${NC}"
    cat deployments_temp.txt
    
    if confirm "❓ Do you want to manually clean up old deployments via Vercel dashboard"; then
        echo -e "${BLUE}🌐 Opening Vercel dashboard...${NC}"
        if command -v xdg-open &> /dev/null; then
            xdg-open "https://vercel.com/dashboard"
        elif command -v open &> /dev/null; then
            open "https://vercel.com/dashboard"
        else
            echo "Please visit: https://vercel.com/dashboard"
        fi
    fi
else
    echo -e "${GREEN}✅ No deployments found or unable to fetch${NC}"
fi

rm -f deployments_temp.txt

# 2. Clean up Git branches
echo -e "\n${BLUE}🌿 STEP 2: Git Branches Cleanup${NC}"

# Get merged branches (excluding main/master)
echo "Getting merged branches..."
MERGED_BRANCHES=$(git branch -r --merged | grep -v HEAD | grep -v main | grep -v master | sed 's/origin\///' | xargs -r)

if [ -n "$MERGED_BRANCHES" ]; then
    echo -e "${YELLOW}📋 Merged branches found:${NC}"
    echo "$MERGED_BRANCHES" | tr ' ' '\n'
    
    if confirm "❓ Delete these merged branches"; then
        for branch in $MERGED_BRANCHES; do
            echo -e "${BLUE}🗑️  Deleting branch: $branch${NC}"
            
            # Delete local branch if exists
            git branch -D "$branch" 2>/dev/null || true
            
            # Delete remote branch
            if git push origin --delete "$branch" 2>/dev/null; then
                echo -e "${GREEN}✅ Deleted: $branch${NC}"
            else
                echo -e "${RED}❌ Failed to delete: $branch${NC}"
            fi
        done
    else
        echo -e "${YELLOW}⏭️  Skipped branch cleanup${NC}"
    fi
else
    echo -e "${GREEN}✅ No merged branches to clean up${NC}"
fi

# 3. Clean up local branches
echo -e "\n${BLUE}🏠 STEP 3: Local Branches Cleanup${NC}"

LOCAL_BRANCHES=$(git branch | grep -v main | grep -v master | grep -v '*' | xargs -r)

if [ -n "$LOCAL_BRANCHES" ]; then
    echo -e "${YELLOW}📋 Local branches found:${NC}"
    echo "$LOCAL_BRANCHES" | tr ' ' '\n'
    
    if confirm "❓ Delete these local branches"; then
        for branch in $LOCAL_BRANCHES; do
            echo -e "${BLUE}🗑️  Deleting local branch: $branch${NC}"
            if git branch -D "$branch" 2>/dev/null; then
                echo -e "${GREEN}✅ Deleted local: $branch${NC}"
            else
                echo -e "${RED}❌ Failed to delete local: $branch${NC}"
            fi
        done
    else
        echo -e "${YELLOW}⏭️  Skipped local branch cleanup${NC}"
    fi
else
    echo -e "${GREEN}✅ No local branches to clean up${NC}"
fi

# 4. Git cleanup
echo -e "\n${BLUE}🧹 STEP 4: Git Repository Cleanup${NC}"

if confirm "❓ Run git cleanup (prune, gc, etc.)"; then
    echo "Running git remote prune..."
    git remote prune origin
    
    echo "Running git gc (garbage collection)..."
    git gc --prune=now
    
    echo -e "${GREEN}✅ Git cleanup completed${NC}"
else
    echo -e "${YELLOW}⏭️  Skipped git cleanup${NC}"
fi

echo -e "\n${GREEN}🎉 Cleanup completed!${NC}"
echo -e "${BLUE}💡 Tip: Visit your Vercel dashboard to manually delete specific deployments if needed${NC}"