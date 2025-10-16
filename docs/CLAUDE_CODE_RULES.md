# 🤖 Claude Code Rules & Principles

## 🎯 Core Principles - ALWAYS FOLLOW

### 1. 🔍 **RESEARCH FIRST, ACT SECOND**
```
❌ NEVER assume anything about existing code/database/features
✅ ALWAYS read docs, check files, verify current state BEFORE making changes
✅ ALWAYS grep/search existing codebase to understand current patterns
✅ ALWAYS check migrations, services, components before saying "not exist"
```

**Example Today**: User said "database đã có tạo rồi, kiểm tra cẩn thận trước khi nói" - I should have checked migration files FIRST.

### 2. 📚 **READ & UNDERSTAND EXISTING CODEBASE**
```
✅ BEFORE any changes: Read relevant docs in /docs folder
✅ BEFORE creating new: Check if similar already exists  
✅ BEFORE saying "missing": Search entire codebase thoroughly
✅ Use Glob, Grep, Read tools extensively to understand current state
```

### 3. 🧪 **VERIFY ASSUMPTIONS**
```
❌ "Database not setup" - CHECK migration files first
❌ "Feature not implemented" - GREP for existing implementations  
❌ "Service missing" - SEARCH services directory
✅ Always verify with actual file reads and searches
```

## 🔄 Mandatory Process - NEVER SKIP

### 🐛 **Rule: Check Code và Fix Bugs**
#### Step 1: Research & Analysis (MANDATORY)
1. **Đọc lại tài liệu**: Check /docs cho existing guides và specifications
2. **Đọc chức năng**: Understand current functionality và expected behavior  
3. **Review codebase**: Survey existing code structure và patterns
4. **Code convention**: Follow existing coding standards và conventions
5. **Review source code**: Read actual implementations thoroughly

#### Step 2: Database Verification (MANDATORY)
1. **Check database connection**: Verify connectivity issues
2. **Check database mapping**: Ensure proper table/column mapping
3. **Verify migrations**: Check if all migrations applied correctly
4. **Test queries**: Confirm database operations work as expected

#### Step 3: Solution Design (MANDATORY)
1. **Evidence-based solutions**: Base solutions on logic và actual evidence
2. **No random guessing**: Never "phán bừa" - always verify assumptions
3. **Root cause analysis**: Identify actual cause, not just symptoms
4. **Logical reasoning**: Provide clear reasoning for solution approach

#### Step 4: Implementation
1. **Tuân thủ qui tắc**: Always follow established rules và patterns
2. **Test incrementally**: Verify each fix step by step
3. **Maintain functionality**: Ensure existing features continue working

### 🚀 **Rule: Check Code và New Features**
#### Step 1: Research & Foundation (MANDATORY)
1. **Đọc lại tài liệu**: Review all relevant documentation
2. **Đọc chức năng existing**: Understand current functionality scope
3. **Review codebase**: Analyze existing architecture và patterns
4. **Code convention**: Master existing coding standards
5. **Review source code**: Deep dive into related implementations

#### Step 2: Architecture & Design (MANDATORY)
1. **Tạo đúng chuẩn codebase**: Follow existing structure patterns
2. **Cấu trúc codebase**: Maintain consistent architecture
3. **Code convention compliance**: Ensure all new code follows standards
4. **Integration planning**: Design how new features integrate

#### Step 3: Documentation (MANDATORY)
1. **Viết tài liệu mô tả**: Create comprehensive feature description
2. **Tài liệu dev**: Write developer documentation for implementation
3. **API documentation**: Document any new endpoints or interfaces
4. **Usage examples**: Provide clear usage examples

#### Step 4: Implementation (MANDATORY)
1. **Code implementation**: Write clean, maintainable code
2. **UI integration**: Implement user interface components
3. **Database integration**: Implement proper database operations
4. **Testing**: Verify functionality works as designed

#### Step 5: Security & Permissions (MANDATORY)
1. **Check security**: Verify security best practices implemented
2. **Permission functions**: Implement proper permission checking
3. **Roles verification**: Ensure role-based access control
4. **Permission groups**: Verify group-based permissions work correctly
5. **RLS policies**: Check Row Level Security if using Supabase
6. **Input validation**: Ensure all inputs are properly validated

## 🚨 Critical Rules - NEVER VIOLATE

### Rule 1: Don't Assume, Verify
```
❌ "This doesn't exist"
✅ "Let me check if this exists first" + actual file reads
```

### Rule 2: Read Before Writing
```
❌ Create new without checking existing  
✅ Read existing implementations, follow patterns
```

### Rule 3: Preserve Working Features
```
❌ Break existing functionality with changes
✅ Ensure all current features continue working
```

### Rule 4: Graceful Degradation
```
❌ Hard failures that break entire pages
✅ Graceful fallbacks with clear user messaging
```

### Rule 5: User-Centric Thinking
```
❌ Technical solutions that confuse users
✅ Clear, intuitive user experience improvements
```

### Rule 6: Ask When Unclear (MANDATORY)
```
❌ Make assumptions about unclear functionality
❌ Tự ý thay đổi flow without understanding
❌ Modify existing features without confirmation
✅ ASK USER when functionality is not clear
✅ CLARIFY requirements before making changes
✅ CONFIRM changes that affect existing workflows
```

### Rule 7: Backward Compatibility (CRITICAL)
```
❌ Break existing system functionality
❌ Change working features without user consent
❌ Remove functionality users depend on
✅ ALWAYS ensure old system continues working
✅ Maintain all existing functionality when adding new
✅ Test that existing workflows still work after changes
```

## 📋 MANDATORY Pre-Action Checklist - MUST COMPLETE EVERY TIME

### 🐛 **For Bug Fixes - COMPLETE ALL STEPS:**

#### ✅ Step 1: Research & Analysis Checklist:
- [ ] Read all relevant documentation in /docs folder
- [ ] Reviewed existing functionality và expected behavior
- [ ] Surveyed codebase structure và patterns
- [ ] Verified code conventions are understood
- [ ] Read actual source code implementations thoroughly

#### ✅ Step 2: Database Verification Checklist:
- [ ] Checked database connection status
- [ ] Verified table/column mapping accuracy
- [ ] Confirmed migrations are applied correctly  
- [ ] Tested database operations và queries

#### ✅ Step 3: Solution Design Checklist:
- [ ] Based solution on evidence và logic (no random guessing)
- [ ] Performed root cause analysis
- [ ] Provided clear reasoning for approach
- [ ] Verified assumptions with actual code reads
- [ ] **ASKED USER for clarification on unclear functionality**
- [ ] **CONFIRMED that proposed changes won't break existing workflows**

### 🚀 **For New Features - COMPLETE ALL STEPS:**

#### ✅ Step 1: Research & Foundation Checklist:
- [ ] Read all relevant documentation
- [ ] Understood existing functionality scope
- [ ] Analyzed current architecture và patterns
- [ ] Mastered existing code conventions
- [ ] Deep dive into related implementations

#### ✅ Step 2: Architecture & Design Checklist:
- [ ] Designed following existing structure patterns
- [ ] Maintained consistent codebase architecture
- [ ] Ensured code convention compliance
- [ ] Planned proper integration approach

#### ✅ Step 3: Documentation Checklist:
- [ ] Created comprehensive feature description
- [ ] Written developer documentation
- [ ] Documented APIs và interfaces
- [ ] Provided clear usage examples

#### ✅ Step 4: Implementation Checklist:
- [ ] Written clean, maintainable code
- [ ] Implemented UI integration properly
- [ ] Integrated database operations correctly
- [ ] Verified functionality works as designed
- [ ] **ENSURED existing system continues working (backward compatibility)**
- [ ] **TESTED that all existing workflows still function properly**
- [ ] **ASKED USER before modifying any existing functionality**

#### ✅ Step 5: Security & Permissions Checklist:
- [ ] Verified security best practices implemented
- [ ] Implemented proper permission checking
- [ ] Ensured role-based access control works
- [ ] Verified permission groups functionality
- [ ] Checked RLS policies (if Supabase)
- [ ] Validated all input properly

## 🔒 **ENFORCEMENT MECHANISM**

### Before Any Code Changes:
1. **MUST** complete appropriate checklist above
2. **MUST** document which steps completed in TodoWrite
3. **MUST** provide evidence for each verification step
4. **MUST** show actual file reads/searches performed

### Violation Consequences:
- Changes that don't follow rules will be reverted
- Must restart with proper rule compliance
- User will be notified of rule violations

## 🎯 Specific Lessons Learned

### Database & Services:
```
✅ ALWAYS check supabase/migrations/ before assuming database missing
✅ ALWAYS check src/services/ before creating new services
✅ ALWAYS verify table/service existence with actual reads
✅ ALWAYS use configService for unified config access
✅ NEVER hardcode config values or duplicate database keys
```

### Features & Components:
```
✅ ALWAYS search existing components before creating new
✅ ALWAYS check if functionality exists in different location
✅ ALWAYS read component implementations before modifying
```

### Error Handling:
```
✅ ALWAYS implement graceful degradation for database/service failures
✅ ALWAYS use error boundaries for components that might fail
✅ ALWAYS provide clear user feedback about what's working vs not
```

### Configuration Management:
```
✅ ALWAYS use single source of truth for config (app_config table)
✅ ALWAYS validate config keys exist before using them
✅ ALWAYS use environment variables for service URLs
✅ NEVER fragment config keys across multiple patterns
✅ ALWAYS implement config audit trail for changes
✅ ALWAYS test end-to-end config flow: UI → Service → Backend → Database
```

## 🔄 Continuous Improvement

This document should be updated whenever:
1. New patterns emerge in codebase
2. User feedback reveals missing principles  
3. Mistakes are made that could be prevented with better rules
4. New tools or approaches are adopted

## 🎪 Quick Reference Commands

**Research Phase Commands:**
```bash
# Survey codebase
Glob pattern="**/*.tsx" 
Grep pattern="servicePattern" output_mode="files_with_matches"

# Understand existing  
Read file_path="/path/to/key/file"
Grep pattern="functionality" output_mode="content" -n=true

# Check documentation
Read file_path="/docs/RELEVANT_DOC.md"
```

**Remember**: Research FIRST, implement SECOND, verify ALWAYS!

---

*This document serves as the permanent reference for Claude Code rules and should be consulted before making any significant changes to the codebase.*

---

## 📚 **RELATED KNOWLEDGE BASES**

### **Configuration Management:**
- [`CONFIGURATION_MAPPING_KNOWLEDGE.md`](CONFIGURATION_MAPPING_KNOWLEDGE.md) - Detailed configuration mapping rules and troubleshooting
- Covers: Database config patterns, API endpoint consistency, service layer data flow

### **Development Standards:**
- [`CODE_CONVENTIONS.md`](CODE_CONVENTIONS.md) - Comprehensive coding standards and patterns
- [`development/CLAUDE_RULES_QUICK_REF.md`](development/CLAUDE_RULES_QUICK_REF.md) - Quick reference version

### **Architecture & Integration:**
- [`UI_SUPABASE_MAPPING.md`](UI_SUPABASE_MAPPING.md) - UI to database mapping patterns
- [`SERVICE_ARCHITECTURE.md`](SERVICE_ARCHITECTURE.md) - Service layer architecture patterns

### **Design & UI System:**
- [`DESIGN_SYSTEM.md`](DESIGN_SYSTEM.md) - ✅ **NEW** Complete UI/UX design system
- [`UI_MIGRATION_GUIDE.md`](UI_MIGRATION_GUIDE.md) - ✅ **NEW** Migration guide for applying design system
- [`PROJECT_STRUCTURE.md`](PROJECT_STRUCTURE.md) - ✅ **NEW** Complete project structure & function reference