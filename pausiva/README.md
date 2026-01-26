# Pausiva - Menopause Support WhatsApp Bot

Pausiva is a functional demo of an AI-powered WhatsApp bot for supporting women through menopause, built with the WhatsAgent framework.

## 🌟 Features

- **Intelligent Onboarding**: Greets new patients, collects information, and schedules free pre-consultation
- **Symptom Triage**: Analyzes reported symptoms, assesses risk level, and provides recommendations
- **Sales Flow**: Offers membership plans post-consultation with gentle negotiation handling
- **Daily Followup**: Sends daily check-ins to active members
- **Graph-Based Orchestration**: Multi-step conversation flows with state management
- **Database Persistence**: SQLite database with Drizzle ORM for patient records
- **Production-Ready**: Next.js API routes with Kapso WhatsApp integration

## 📋 Prerequisites

- Node.js 20+ or Bun 1.3+
- Active [Kapso](https://kapso.io) account with WhatsApp number
- OpenAI API key
- [ngrok](https://ngrok.com) for local testing (optional)

## 🚀 Quick Start

### 1. Environment Setup

Create `.env.local` in the `pausiva/` directory:

```bash
# OpenAI API Key
OPENAI_API_KEY=sk-...

# Kapso Credentials (from your Kapso dashboard)
KAPSO_ACCESS_TOKEN=your_api_key        # The "api_key" field in Kapso dashboard
KAPSO_PHONE_NUMBER_ID=your_phone_number # The "phone_number" field in Kapso dashboard
KAPSO_VERIFY_TOKEN=any_random_string    # Create your own random string

# Optional: Webhook Secret (leave commented for demo)
# KAPSO_WEBHOOK_SECRET=your_webhook_secret

# Optional: Cron Secret (for production)
# CRON_SECRET=your_cron_secret
```

### 2. Install Dependencies

```bash
# From the pausiva directory
cd pausiva
bun install

# Or from the root (if pausiva is in workspaces)
bun install
```

### 3. Initialize Database

```bash
# Create database schema
bun run lib/db/migrate.ts

# Seed with sample data
bun run lib/db/seed.ts
```

This will create:
- 3 doctors
- 4 sample patients at different stages
- Sample appointments and memberships

### 4. Start Development Server

```bash
bun run dev
```

The server will start at `http://localhost:3000`.

### 5. Configure Webhook

#### Local Testing with ngrok

1. Start ngrok:
```bash
ngrok http 3000
```

2. Copy the HTTPS URL (e.g., `https://abc123.ngrok.io`)

3. Go to your Kapso dashboard and set the webhook URL:
```
https://abc123.ngrok.io/api/webhook
```

4. Test by sending a WhatsApp message to your Kapso number!

#### Production Deployment (Vercel)

1. Deploy to Vercel:
```bash
vercel --prod
```

2. Add environment variables in Vercel dashboard:
   - `OPENAI_API_KEY`
   - `KAPSO_ACCESS_TOKEN`
   - `KAPSO_PHONE_NUMBER_ID`
   - `KAPSO_VERIFY_TOKEN`
   - `KAPSO_WEBHOOK_SECRET` (optional)
   - `CRON_SECRET` (optional)

3. Update Kapso webhook URL:
```
https://your-app.vercel.app/api/webhook
```

4. (Optional) Configure daily followup cron in `vercel.json`:
```json
{
  "crons": [{
    "path": "/api/cron/daily-followup",
    "schedule": "0 9 * * *"
  }]
}
```

## 🏗️ Project Structure

```
pausiva/
├── app/
│   └── api/
│       ├── webhook/           # Kapso webhook handler
│       │   └── route.ts
│       └── cron/
│           └── daily-followup/ # Daily check-in cron job
│               └── route.ts
├── lib/
│   ├── agent/
│   │   ├── flows/             # Conversation flows
│   │   │   ├── router.ts      # Routes to appropriate flow
│   │   │   ├── onboarding.ts  # New patient onboarding
│   │   │   ├── symptoms.ts    # Symptom triage & recommendations
│   │   │   ├── sales.ts       # Membership sales flow
│   │   │   └── daily-followup.ts # Daily check-ins
│   │   ├── prompts/
│   │   │   └── system-prompt.ts # AI persona definition
│   │   └── tools/             # Agent tools
│   │       ├── patient.ts     # Patient CRUD
│   │       ├── appointment.ts # Appointment management
│   │       ├── triage.ts      # Symptom analysis
│   │       └── membership.ts  # Membership management
│   ├── db/
│   │   ├── schema.ts          # Database schema
│   │   ├── client.ts          # Database connection
│   │   ├── migrate.ts         # Schema creation
│   │   └── seed.ts            # Sample data
│   └── types/
│       └── pausiva.ts         # TypeScript types
├── pausiva-agent.ts           # Main agent configuration
├── .env.local                 # Environment variables (not in git)
└── README.md                  # This file
```

## 🔄 Conversation Flows

### 1. Onboarding Flow
New patient → Welcome → Collect name → Collect needs → Offer pre-consulta → Schedule → Complete

### 2. Symptoms Flow
Symptom mention → Triage → Risk assessment → Recommendations (or emergency guidance if high risk)

### 3. Sales Flow
Post pre-consulta → Offer plan → Handle response → Negotiate (max 2 attempts) → Complete or decline

### 4. Daily Followup Flow
Daily check-in → Analyze response → Provide support (or route to symptoms if needed)

## 🗄️ Database Schema

- **users**: Basic user information
- **doctors**: Available doctors
- **patients**: Extended patient records with clinical profile (JSON)
- **appointments**: Pre-consulta and consulta appointments
- **memberships**: Subscription plans (Standard S/50/month)
- **patient_timeline_events**: Event history

## 🧪 Testing

### Test with Sample Patients

The seeded database includes:

1. **Rosa Mendoza** (+51999111222): Active member, completed onboarding
2. **Patricia Flores** (+51999333444): In onboarding, scheduling appointment
3. **Lucía Vargas** (+51999555666): Post pre-consulta, pending sales offer
4. **+51999777888**: Brand new patient for testing onboarding flow

### Test Scenarios

1. **New Patient Onboarding**:
   ```
   User: Hola
   Bot: Welcome message
   Bot: Asks for name
   User: Me llamo Ana
   Bot: Asks about symptoms/needs
   User: Tengo bochornos frecuentes
   Bot: Offers free pre-consulta with Taycal link
   ```

2. **Symptom Reporting**:
   ```
   User: Tengo insomnio y me siento muy cansada
   Bot: Analyzes symptoms
   Bot: Provides self-care recommendations
   Bot: Suggests consultation if needed
   ```

3. **Sales Flow**:
   ```
   Bot: Offers Plan Exclusivo Pausiva - S/50/month
   User: ¿Qué incluye?
   Bot: Lists benefits
   User: Sí, me interesa
   Bot: Activates membership
   ```

## 🛠️ Tools Available

The agent has access to these tools:

- `get_patient_info` - Retrieve patient data
- `update_patient_info` - Update basic info
- `update_clinical_profile` - Track onboarding/sales state
- `create_new_patient` - Register new user
- `schedule_appointment` - Create appointments (returns Taycal link)
- `get_patient_appointments` - Check appointment history
- `analyze_symptoms` - Triage symptoms and assess risk
- `get_membership_status` - Check active membership
- `create_membership` - Activate plan
- `get_membership_plans_info` - Get plan details

## 📊 Monitoring

### Local Development
- Check terminal logs for agent activity
- Use Kapso dashboard to see message delivery

### Production
- View logs in Vercel dashboard
- Set up error tracking (e.g., Sentry)
- Monitor cron job executions

## 🔐 Security Notes

- **.env.local is gitignored** - never commit credentials
- **KAPSO_WEBHOOK_SECRET** - Optional but recommended for production
- **CRON_SECRET** - Protects cron endpoint from unauthorized calls
- **Database** - SQLite is fine for demo, use PostgreSQL for production

## 🎨 Customization

### Modify AI Persona
Edit `lib/agent/prompts/system-prompt.ts` to change tone, language, or behavior.

### Add New Flows
1. Create new flow in `lib/agent/flows/`
2. Add flow nodes to master flow in `pausiva-agent.ts`
3. Update router logic in `lib/agent/flows/router.ts`

### Add New Tools
1. Create tool in `lib/agent/tools/`
2. Export from `lib/agent/tools/index.ts`
3. Add to agent config in `pausiva-agent.ts`

## 🎬 Live Demo Mode

Pausiva includes a complete live demo setup for presentations!

### Prepare for Demo (5 minutes)

```bash
# 1. Reset demo environment with fresh test patients
bun run demo:prepare

# 2. Start dev server
bun run dev

# 3. Start ngrok (in separate terminal)
ngrok http 3000

# 4. Update Kapso webhook with ngrok URL

# 5. Test webhook is working
bun run demo:test

# 6. Check everything is ready
bun run demo:status
```

### Demo Resources

- **DEMO-GUIDE.md** - Complete presenter's guide with timing and narration
- **DEMO-CHEATSHEET.md** - Printable cheat sheet for your desk
- **lib/demo/demo-messages.txt** - Copy-paste messages for quick demo

### Demo Patients

The demo creates 3 patients at different stages:

1. **María González** (+51900000001) - Brand new, for onboarding flow
2. **Ana Ramirez** (+51900000002) - Post pre-consulta, for sales flow
3. **Carmen Silva** (+51900000003) - Active member, for daily followup

### 2-Minute Demo Flow

1. **Onboarding** (35s) - María's first contact → symptom analysis → scheduling
2. **Sales** (30s) - Ana's post-consultation → offer → negotiation → conversion
3. **Daily Care** (35s) - Carmen's check-in → recommendations → high-risk detection

See **DEMO-GUIDE.md** for complete step-by-step instructions!

---

## 📝 Notes

- This is a **functional demo** - complex features like payment processing are mocked
- Uses **in-memory checkpointer** - consider Redis for production
- **Daily followup cron** requires Vercel Pro plan or custom hosting
- **Taycal links** are mocked - integrate real scheduling API in production

## 🆘 Troubleshooting

### "Workspace dependency whatsagent not found"
Make sure pausiva is added to root package.json workspaces:
```json
{
  "workspaces": ["packages/*", "pausiva"]
}
```

### "KAPSO_ACCESS_TOKEN is required"
Check that .env.local exists and has correct Kapso credentials from dashboard.

### Messages not arriving
1. Check ngrok is running and URL is correct in Kapso dashboard
2. Verify KAPSO_VERIFY_TOKEN matches what you set
3. Check webhook logs in Kapso dashboard

### Database errors
Run migrations again:
```bash
bun run lib/db/migrate.ts
bun run lib/db/seed.ts
```

## 📚 Resources

- [WhatsAgent Documentation](https://github.com/whatsagent/whatsagent)
- [Kapso Documentation](https://docs.kapso.io)
- [Drizzle ORM](https://orm.drizzle.team)
- [Next.js App Router](https://nextjs.org/docs/app)

## 📄 License

MIT - See root LICENSE file
