# 🚨 CLAUDE CODE RULES - QUICK REFERENCE

## 📋 MANDATORY STEPS - NEVER SKIP

### 🐛 **Bug Fixes Process:**
1. **📚 Research**: Read docs + review codebase + understand functionality
2. **🗄️ Database**: Check connection + mapping + migrations + queries  
3. **🎯 Solution**: Evidence-based logic, no guessing, root cause analysis
4. **✅ Implementation**: Follow rules + test + maintain functionality

### 🚀 **New Features Process:**
1. **📚 Foundation**: Read docs + understand existing + review architecture
2. **🏗️ Design**: Follow structure + conventions + integration planning
3. **📝 Documentation**: Feature description + dev docs + API docs + examples
4. **💻 Implementation**: Clean code + UI + database + testing
5. **🔒 Security**: Check security + permissions + roles + RLS + validation

## 🔥 CRITICAL RULES - ALWAYS REMEMBER

### ❌ NEVER:
- Assume anything without verification
- Skip reading existing documentation  
- Create without checking existing implementations
- Make changes that break working features
- Guess solutions without evidence
- **Tự ý thay đổi flow without understanding**
- **Modify existing features without user confirmation**
- **Break backward compatibility**
- **Fragment config keys across multiple patterns**
- **Hardcode service URLs or config values**

### ✅ ALWAYS:
- Read /docs folder first
- Grep/search codebase thoroughly  
- Verify with actual file reads
- Follow existing patterns
- Test incrementally
- Document changes
- Check security & permissions
- **ASK USER when functionality is unclear**
- **CONFIRM changes that affect existing workflows**
- **ENSURE old system continues working**
- **Use configService for all config access**
- **Validate config mappings end-to-end**

## 🚦 Before ANY Change - Ask:

1. **Did I read the docs?** 📚
2. **Did I search existing code?** 🔍  
3. **Did I verify current state?** ✅
4. **Do I understand the patterns?** 🧩
5. **Is this evidence-based?** 🎯
6. **Will this break anything?** ⚠️
7. **Is security checked?** 🔒
8. **🤔 Do I understand this functionality completely?** 
9. **❓ Should I ASK USER for clarification?**
10. **🔄 Will existing workflows still work?**

## 📞 Emergency Commands:
```bash
# Research existing
Read file_path="/docs/RELEVANT.md"  
Grep pattern="functionality" output_mode="files_with_matches"

# Verify database
Read file_path="supabase/migrations/latest.sql"

# Check patterns  
Glob pattern="src/services/*.ts"
```

**Remember**: RESEARCH FIRST, CODE SECOND! 🤖

---

## 📚 **KNOWLEDGE BASE REFERENCES:**
- [`../CLAUDE_CODE_RULES.md`](../CLAUDE_CODE_RULES.md) - Complete rules & checklists
- [`../../CONFIGURATION_MAPPING_KNOWLEDGE.md`](../../CONFIGURATION_MAPPING_KNOWLEDGE.md) - Config mapping rules
- [`../CODE_CONVENTIONS.md`](../CODE_CONVENTIONS.md) - Coding standards