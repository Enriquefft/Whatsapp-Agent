# PAUSIVA LIVE DEMO - CHEAT SHEET
**Updated: January 2026 - All routing fixes applied**

---

## QUICK CHECKS (Before demo)

- [ ] Server running? `bun run dev`
- [ ] Ngrok running? `ngrok http 3000`
- [ ] Webhook updated in Kapso?
- [ ] Test routing: `bun run test-flow-simple.ts`

---

## TEST SCENARIOS

### SCENARIO 1: Normal Onboarding Flow
**Purpose:** Verify complete patient journey

| Step | You Send | Expected Response |
|------|----------|-------------------|
| 1 | `Hola, me recomendaron que las contactara` | Welcome + asks for name |
| 2 | `Me llamo María González, tengo 48 años` | Asks about symptoms/needs |
| 3 | `Tengo bochornos muy fuertes y no puedo dormir` | Symptom acknowledgment + offers pre-consulta |
| 4 | `Sí, me gustaría agendar` | Taycal appointment link |

---

### SCENARIO 2: Sales Flow (Post Pre-Consulta)
**Purpose:** Verify membership conversion

| Step | You Send | Expected Response |
|------|----------|-------------------|
| 1 | `Hola! Ya tuve mi consulta con la doctora` | Asks how it went |
| 2 | `Me fue muy bien, me explicó todo` | Offers membership |
| 3 | `¿Cuánto cuesta el plan?` | Price details (S/199/month) |
| 4 | `Me parece un poco caro` | Reframes value, offers discount |
| 5 | `Está bien, me apunto` | Membership activated |

---

### SCENARIO 3: High-Risk Detection (Active Member)
**Purpose:** Verify emergency triage

| Step | You Send | Expected Response |
|------|----------|-------------------|
| 1 | `Buenos días! Me siento mejor hoy` | Daily check-in response |
| 2 | `Aunque anoche tuve un bochorno fuerte` | Personalized recommendations |
| 3 | `Tengo sangrado fuerte y me siento mareada` | **HIGH-RISK ALERT** - Urgent action |

---

### SCENARIO 4: Symptoms Interrupt Consultation Offer (KEY FIX)
**Purpose:** Verify symptoms take priority over sales

| Step | You Send | Expected Response |
|------|----------|-------------------|
| 1 | `Hola, me llamo Ana Lopez, tengo 52 años` | Asks about needs |
| 2 | `Tengo bochornos y no duermo bien` | Offers pre-consulta |
| 3 | `Tengo dolor de cabeza fuerte y fiebre` | **Routes to symptom triage** (NOT consultation offer) |

**Expected:** Bot should ask about symptoms, NOT continue pushing consultation.

---

### SCENARIO 5: Emergency Bypasses Onboarding (KEY FIX)
**Purpose:** Verify life-threatening symptoms skip onboarding

| Step | You Send | Expected Response |
|------|----------|-------------------|
| 1 | `Hola, tengo sangrado muy fuerte y estoy mareada` | **Immediate triage** (NOT "what's your name?") |

**Expected:** Bot should NOT ask for name first. Should immediately address emergency.

---

## HIGH-RISK KEYWORDS (Bypass Everything)

These words trigger immediate triage:
- `sangrado`, `sangrando`, `sangre`
- `hemorragia`
- `desmayo`
- `pecho`, `corazón`
- `respirar`
- `presión`
- `emergencia`, `urgente`

---

## SYMPTOM KEYWORDS (Interrupt Consultation)

These words route to symptom triage:
- `dolor`, `duele`
- `fiebre`
- `mareo`, `mareada`
- `cansada`, `fatiga`
- `náusea`
- `ansiedad`
- `insomnio`

---

## TROUBLESHOOTING

| Problem | Solution |
|---------|----------|
| No response | Check server logs, resend message |
| Wrong flow | Check `activeFlow` in state, restart server |
| Slow (>10s) | Ollama may be loading model, wait |
| "sangrado" not detected | Verify config has keyword, restart server |

---

## RUN ROUTING TESTS

```bash
# Verify all routing logic works
bun run test-flow-simple.ts

# Expected output:
# ✓ Test 4: Symptoms during offer_consultation → symptoms
# ✓ Test 5: High-risk for new user → bypasses onboarding
```

---

## KEY POINTS TO HIGHLIGHT

1. **Intelligent Routing** - Different flows based on patient state
2. **Symptom Priority** - Health concerns override sales
3. **Emergency Detection** - High-risk keywords bypass everything
4. **Graph Orchestration** - Not a simple chatbot, state machine
5. **Keyword + LLM Hybrid** - Works even without LLM for safety-critical paths

---

**Server:** `http://localhost:3000`
**Webhook:** `POST /api/webhook`
