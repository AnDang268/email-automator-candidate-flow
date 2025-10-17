# 🔄 System Flows - Email Automator Candidate Flow

## 🎯 Overview

This document details all the major workflows and processes in the Email Automator Candidate Flow system, including user interactions, data flows, and automated processes.

## 👤 User Authentication Flow

### Sign In Process

```mermaid
graph TD
    A[User enters credentials] --> B[AuthService.signIn()]
    B --> C{Valid credentials?}
    C -->|Yes| D[Supabase Auth success]
    C -->|No| E[Show error message]
    D --> F[Create/Update profile]
    F --> G[Redirect to Dashboard]
    E --> A
    
    G --> H[Load user permissions]
    H --> I[Initialize app state]
    I --> J[Dashboard ready]
```

**Key Components:**
- `AuthService` - Handles authentication
- `useAuth` hook - Manages auth state
- `ProtectedRoute` - Route guards
- Auto-logout after 5 minutes of inactivity

### Permission System Flow

```mermaid
graph TD
    A[User logs in] --> B[Get user profile]
    B --> C[Load role permissions]
    C --> D[Cache permissions]
    D --> E[Render UI based on permissions]
    
    F[User attempts action] --> G{Has permission?}
    G -->|Yes| H[Execute action]
    G -->|No| I[Show access denied]
    
    J[Admin updates roles] --> K[Refresh permissions cache]
    K --> L[Update UI visibility]
```

## 📊 Candidate Management Flow

### Creating New Candidate

```mermaid
graph TD
    A[User clicks 'Add Candidate'] --> B[Open AddCandidateDialog]
    B --> C[User fills form]
    C --> D[Form validation]
    D -->|Invalid| E[Show validation errors]
    D -->|Valid| F[CandidateService.create()]
    E --> C
    
    F --> G[Check duplicate email]
    G -->|Duplicate found| H[Show duplicate error]
    G -->|No duplicate| I[Insert into candidates table]
    H --> C
    
    I --> J[Create default application]
    J --> K[Create candidate profile]
    K --> L[Success notification]
    L --> M[Refresh candidate list]
    M --> N[Close dialog]
```

**Database Tables Involved:**
- `candidates` - Basic candidate info
- `applications` - Job application details
- `candidate_profiles` - Extended profile data

### Candidate Status Update Flow

```mermaid
graph TD
    A[User clicks status update] --> B[Open StatusUpdateDialog]
    B --> C[User selects new status]
    C --> D[Validate status transition]
    D -->|Invalid| E[Show error message]
    D -->|Valid| F[Update applications table]
    E --> C
    
    F --> G[Database trigger fires]
    G --> H{Status requires email?}
    H -->|No| I[Update complete]
    H -->|Yes| J[Insert webhook_queue entry]
    
    J --> K[N8N processes webhook]
    K --> L[Generate email content]
    L --> M[Send email via SMTP]
    M --> N[Update email_logs]
    N --> O[Mark webhook complete]
    
    I --> P[Refresh UI]
    O --> P
```

**Status Transitions:**
- `PENDING` → `INTERVIEW` (Triggers interview email)
- `INTERVIEW` → `ACCEPTED` (Triggers acceptance email)
- `INTERVIEW` → `REJECTED` (Triggers rejection email)

## 📧 Email Automation Flow

### Email Trigger Process

```mermaid
graph TD
    A[Status update occurs] --> B[applications_status_trigger]
    B --> C[trigger_candidate_status_email()]
    C --> D{Status change detected?}
    D -->|No| E[No action]
    D -->|Yes| F[Determine email template]
    
    F --> G[Create webhook payload]
    G --> H[Insert webhook_queue]
    H --> I[Set status: 'pending']
    
    I --> J[N8N webhook listener]
    J --> K[Fetch candidate data]
    K --> L[Load email template]
    L --> M[Populate template variables]
    M --> N[Send via SMTP]
    
    N --> O{Send successful?}
    O -->|Yes| P[Log success]
    O -->|No| Q[Log error & retry]
    
    P --> R[Update webhook status: 'completed']
    Q --> S[Update webhook status: 'failed']
```

### Email Template Management

```mermaid
graph TD
    A[Admin accesses email templates] --> B[Load email_templates]
    B --> C[Display template list]
    C --> D[Admin selects template]
    D --> E[Open template editor]
    
    E --> F[Edit subject/body]
    F --> G[Preview with variables]
    G --> H[Save changes]
    H --> I[Update email_templates]
    I --> J[Mark as active/inactive]
    
    K[Email system needs template] --> L[Query active templates]
    L --> M[Filter by email type]
    M --> N[Use template for email]
```

## 🗳️ Voting System Flow

### Voting Setup Process

```mermaid
graph TD
    A[Admin sets up voting] --> B[Configure vote_settings]
    B --> C[Set voting period]
    C --> D[Create vote categories]
    D --> E[Add vote_acts]
    E --> F[Invite judges]
    
    F --> G[Generate judge tokens]
    G --> H[Send invitation emails]
    H --> I[Judges receive tokens]
    I --> J[Voting period begins]
```

### Judge Voting Process

```mermaid
graph TD
    A[Judge receives invitation] --> B[Click voting link]
    B --> C[Token validation]
    C -->|Invalid| D[Show error page]
    C -->|Valid| E[Load voting interface]
    
    E --> F[Display acts by category]
    F --> G[Judge scores each act]
    G --> H[Validate score ranges]
    H -->|Invalid| I[Show validation error]
    H -->|Valid| J[Save to vote_scores]
    
    I --> G
    J --> K[Update progress indicator]
    K --> L{All acts scored?}
    L -->|No| F
    L -->|Yes| M[Mark judge as completed]
    M --> N[Show completion message]
```

### Real-time Results Flow

```mermaid
graph TD
    A[Score submitted] --> B[Update vote_scores table]
    B --> C[Trigger score recalculation]
    C --> D[Calculate weighted averages]
    D --> E[Update results cache]
    E --> F[Broadcast to connected clients]
    F --> G[Update results dashboard]
    
    H[Admin views results] --> I[Load cached results]
    I --> J[Display charts and rankings]
    J --> K[Auto-refresh every 30s]
    K --> L[Check for new scores]
    L -->|New scores| M[Refresh display]
    L -->|No changes| K
```

## 📥 Import and Processing Flow

### Batch Import Process

```mermaid
graph TD
    A[User selects CSV file] --> B[Parse CSV data]
    B --> C[Validate data format]
    C -->|Invalid| D[Show validation errors]
    C -->|Valid| E[Preview import data]
    D --> A
    
    E --> F[User confirms import]
    F --> G[Process each candidate]
    G --> H[Check for duplicates]
    H -->|Duplicate| I[Skip or merge]
    H -->|New| J[Create candidate]
    
    I --> K[Next candidate]
    J --> L[Create application]
    L --> M[Create profile]
    M --> K
    K -->|More candidates| G
    K -->|Complete| N[Show import summary]
```

### CV Processing Flow

```mermaid
graph TD
    A[User uploads CV file] --> B[Validate file type]
    B -->|Invalid| C[Show error message]
    B -->|Valid| D[Upload to Supabase Storage]
    
    D --> E[Extract text from PDF]
    E --> F[Send to Gemini AI]
    F --> G[Parse structured data]
    G --> H[Validate extracted data]
    
    H -->|Invalid| I[Manual review required]
    H -->|Valid| J[Auto-fill candidate form]
    
    I --> K[HR reviews and corrects]
    K --> L[Save corrected data]
    J --> M[User reviews and submits]
    L --> N[Create candidate record]
    M --> N
```

## 🔄 Data Synchronization Flow

### Real-time Updates

```mermaid
graph TD
    A[Data change occurs] --> B[Database trigger fires]
    B --> C[Supabase Realtime broadcast]
    C --> D[Client receives update]
    D --> E[Update local state]
    E --> F[Re-render components]
    
    G[User in different browser] --> H[Also receives broadcast]
    H --> I[Sync UI state]
    I --> J[Show notification if needed]
```

### Cache Management

```mermaid
graph TD
    A[Data requested] --> B{In cache?}
    B -->|Yes| C[Return cached data]
    B -->|No| D[Fetch from database]
    D --> E[Store in cache]
    E --> F[Return data]
    
    G[Data updated] --> H[Invalidate cache]
    H --> I[Next request fetches fresh data]
    
    J[Cache expires] --> K[Auto-refresh from database]
    K --> L[Update cache]
```

## 🛠️ Error Handling Flow

### Service Layer Error Handling

```mermaid
graph TD
    A[Service operation starts] --> B[Execute business logic]
    B -->|Success| C[Return success result]
    B -->|Error| D[Catch exception]
    
    D --> E[Log error details]
    E --> F[Determine error type]
    F --> G[Format error message]
    G --> H[Return error result]
    
    C --> I[Component handles success]
    H --> J[Component shows error]
    J --> K[User can retry]
```

### Global Error Boundary

```mermaid
graph TD
    A[Component throws error] --> B[Error Boundary catches]
    B --> C[Log error to console]
    C --> D[Show fallback UI]
    D --> E[User can refresh]
    
    F[Unhandled promise rejection] --> G[Global error handler]
    G --> H[Show toast notification]
    H --> I[Log to error service]
```

## 📱 Responsive UI Flow

### Mobile Navigation

```mermaid
graph TD
    A[User on mobile device] --> B[Detect screen size]
    B --> C[Load mobile sidebar]
    C --> D[Hamburger menu visible]
    D --> E[User taps menu]
    E --> F[Slide out navigation]
    
    G[User on desktop] --> H[Load full sidebar]
    H --> I[Always visible navigation]
    I --> J[Collapsible sections]
```

### Adaptive Layouts

```mermaid
graph TD
    A[Page loads] --> B[Detect viewport size]
    B -->|Mobile| C[Single column layout]
    B -->|Tablet| D[Two column layout]
    B -->|Desktop| E[Multi-column layout]
    
    F[Window resize] --> G[Recalculate layout]
    G --> H[Adjust component sizes]
    H --> I[Reflow content]
```

## 🔍 Search and Filter Flow

### Candidate Search

```mermaid
graph TD
    A[User enters search term] --> B[Debounce input]
    B --> C[Build search query]
    C --> D[Execute database query]
    D --> E[Return filtered results]
    E --> F[Update candidate list]
    
    G[User applies filters] --> H[Combine with search]
    H --> I[Update query parameters]
    I --> D
    
    J[Clear filters] --> K[Reset to default view]
    K --> L[Show all candidates]
```

### Advanced Filtering

```mermaid
graph TD
    A[User opens filter panel] --> B[Load filter options]
    B --> C[User selects criteria]
    C --> D[Apply multiple filters]
    D --> E[AND logic between filters]
    E --> F[Execute filtered query]
    F --> G[Update results count]
    G --> H[Show filtered list]
    
    I[Save filter preset] --> J[Store in user preferences]
    J --> K[Available for quick access]
```

## 📊 Analytics and Reporting Flow

### Dashboard Statistics

```mermaid
graph TD
    A[User views dashboard] --> B[Load cached stats]
    B --> C{Cache fresh?}
    C -->|Yes| D[Display cached data]
    C -->|No| E[Calculate fresh stats]
    
    E --> F[Query candidate counts]
    F --> G[Query application statuses]
    G --> H[Query recent activities]
    H --> I[Update cache]
    I --> J[Display updated stats]
    
    D --> K[Auto-refresh timer]
    J --> K
    K --> L[Schedule next update]
```

### Report Generation

```mermaid
graph TD
    A[User requests report] --> B[Select report type]
    B --> C[Choose date range]
    C --> D[Apply filters]
    D --> E[Generate query]
    E --> F[Execute aggregation]
    F --> G[Format data]
    G --> H{Export format?}
    
    H -->|CSV| I[Generate CSV file]
    H -->|PDF| J[Generate PDF report]
    H -->|Chart| K[Create visualization]
    
    I --> L[Download file]
    J --> L
    K --> M[Display interactive chart]
```

---

**📝 Last Updated**: August 27, 2025  
**📋 Status**: Complete  
**🎯 Purpose**: Document all major system workflows and processes