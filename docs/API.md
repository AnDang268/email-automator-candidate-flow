# API Reference

**Supabase Client API & Edge Functions**

## Supabase Client Methods

### Authentication
```typescript
// Login
const { data, error } = await supabase.auth.signInWithPassword({
  email: 'user@example.com',
  password: 'password'
});

// Get current user
const { data: { user } } = await supabase.auth.getUser();
```

### Database Queries

**Select:**
```typescript
const { data } = await supabase
  .from('candidates')
  .select('*, applications(*)')
  .eq('status', 'ACTIVE');
```

**Insert:**
```typescript
const { data } = await supabase
  .from('basic_assets')
  .insert({ asset_code: 'LAPTOP-001', category: 'COMPUTER' });
```

**Update:**
```typescript
const { data } = await supabase
  .from('applications')
  .update({ status: 'INTERVIEW' })
  .eq('id', appId);
```

### RPC Functions

**Execute SQL:**
```typescript
const { data } = await supabase.rpc('exec_sql', {
  sql_query: 'SELECT * FROM basic_assets WHERE category = $1',
  params: ['COMPUTER']
});
```

## Edge Functions

- `/send-email` - Send email via Gmail SMTP
- `/process-cv` - Parse CV with AI
- `/send-candidate-status-email` - Auto-send status emails

## Related Docs
- [DATABASE.md](DATABASE.md)
- [EMAIL_SYSTEM.md](EMAIL_SYSTEM.md)
