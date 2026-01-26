# 🎬 Pausiva Live Demo - Presenter's Guide

## ⏱️ Total Time: 2 Minutes

This guide will help you deliver a flawless live demo of Pausiva.

---

## 🎯 Demo Objectives

1. Show complete patient journey (new → sales → active member)
2. Demonstrate intelligent routing and state management
3. Highlight symptom triage with high-risk detection
4. Prove it's production-ready, not a prototype

---

## 🛠️ Pre-Demo Setup (10 minutes before)

### 1. Prepare Environment
```bash
# Terminal 1: Prepare demo patients
cd pausiva
bun run lib/demo/prepare-demo.ts

# Terminal 2: Start dev server
bun run dev

# Terminal 3: Start ngrok
ngrok http 3000
```

### 2. Configure Kapso
- Copy ngrok HTTPS URL
- Update Kapso webhook: `https://YOUR-NGROK.ngrok.io/api/webhook`
- **Send test message to verify it works!**

### 3. Prepare Messages
Create a text file `demo-messages.txt` with:

```
=== ACT 1: MARÍA (+51900000001) ===
Hola, me recomendaron que las contactara
Me llamo María González
Tengo bochornos muy fuertes y no puedo dormir bien
Sí, me gustaría agendar la consulta

=== ACT 2: ANA (+51900000002) ===
Hola! Ya tuve mi consulta con la doctora
Me fue muy bien, me explicó todo claramente
¿Cuánto cuesta el plan?
Me parece un poco caro
Está bien, tienes razón. Me apunto

=== ACT 3: CARMEN (+51900000003) ===
Buenos días! Me siento mejor hoy
Aunque anoche tuve un bochorno fuerte
Ahora tengo un sangrado fuerte y me siento mareada
```

### 4. Screen Setup
- **Primary screen:** WhatsApp Web (full screen)
- **Optional secondary:** Terminal showing logs
- **Hide:** Personal messages, other tabs
- **Mute:** Phone notifications

### 5. Final Checks
- [ ] Can you send/receive messages?
- [ ] Is screen sharing working?
- [ ] Are demo numbers saved in contacts?
- [ ] Is audio clear if you're narrating?

---

## 🎭 Live Demo Script

### **OPENING (0:00-0:10)**

**What You Say:**
> "I'm going to show you Pausiva in action - a real WhatsApp bot helping women through menopause. Everything you'll see is happening live, in real-time."

**What You Do:**
- Show WhatsApp Web screen
- Show the three demo contacts saved

---

### **ACT 1: First Contact - Complete Onboarding (0:10-0:45)**

**What You Say:**
> "Meet María - she's just heard about Pausiva and is reaching out for the first time. Watch how the AI adapts."

**What You Do:**

**Message 1:** `Hola, me recomendaron que las contactara`
**Narrate:** *"The router instantly detects she's new and enters onboarding flow."*
**Wait for response** (3-5 seconds)

**Message 2:** `Me llamo María González`
**Narrate:** *"It's collecting her information naturally through conversation."*
**Wait for response**

**Message 3:** `Tengo bochornos muy fuertes y no puedo dormir bien`
**Narrate:** *"Watch this - it's analyzing her symptoms in real-time."*
**Point out:** Tool call in terminal if visible
**Wait for response**

**Message 4:** `Sí, me gustaría agendar la consulta`
**Narrate:** *"And just like that, she's scheduled for a free consultation. Notice how natural that felt?"*
**Wait for Taycal link**

**Timing:** ~35 seconds

---

### **ACT 2: Sales Conversion (0:45-1:15)**

**What You Say:**
> "Let's jump ahead two days. Ana just completed her pre-consultation and is checking in."

**What You Do:**

**Switch to Ana's chat** (+51900000002)

**Message 1:** `Hola! Ya tuve mi consulta con la doctora`
**Narrate:** *"The system knows she completed her pre-consulta. Watch the sales flow activate."*
**Wait for response**

**Message 2:** `Me fue muy bien, me explicó todo claramente`
**Wait for plan offer**

**Message 3:** `¿Cuánto cuesta el plan?`
**Narrate:** *"She's interested but has questions."*
**Wait for response**

**Message 4:** `Me parece un poco caro`
**Narrate:** *"Here's the negotiation - empathetic, not pushy."*
**Wait for response**

**Message 5:** `Está bien, tienes razón. Me apunto`
**Narrate:** *"Membership activated. Daily followup automatically enabled."*
**Wait for confirmation**

**Timing:** ~30 seconds

---

### **ACT 3: Daily Care + High-Risk Detection (1:15-1:50)**

**What You Say:**
> "Final scenario - Carmen is an active member getting her daily check-in."

**What You Do:**

**Switch to Carmen's chat** (+51900000003)

**Message 1:** `Buenos días! Me siento mejor hoy`
**Narrate:** *"Daily followup flow - she's doing well."*
**Wait for response**

**Message 2:** `Aunque anoche tuve un bochorno fuerte`
**Narrate:** *"It analyzes the symptom and provides personalized recommendations."*
**Wait for recommendations** (~5 seconds)

**PAUSE - Let audience read the recommendations**

**Message 3:** `Ahora tengo un sangrado fuerte y me siento mareada`
**Narrate:** *"But watch what happens with a high-risk symptom..."*
**Wait for urgent response**

**PAUSE - Point at screen:**
> "See that? Instant triage. High-risk detection. Immediate medical guidance. This could save lives."

**Timing:** ~35 seconds

---

### **CLOSING (1:50-2:00)**

**What You Say:**
> "What you just saw was fully autonomous. Four different conversation flows, intelligent routing, symptom triage, sales conversion - all happening in real-time on WhatsApp. This is Pausiva."

**What You Show:**
- Quick flash of the code/terminal (optional)
- Or: Show the patient dashboard if built

**End screen suggestion:**
```
PAUSIVA
✓ Graph-Based Orchestration
✓ Intelligent Symptom Triage
✓ Natural Sales Conversion
✓ Enterprise-Grade Architecture

Built with WhatsAgent
```

---

## 🚨 Failure Modes & Recoveries

### Problem: Message doesn't arrive
**Recovery:**
*"Let me try that again"* → Resend
If still failing: *"Let me show you with the next patient instead"*

### Problem: Bot responds incorrectly
**Recovery:**
*"Interesting edge case! Let's continue"* → Keep going
**OR:** *"Let me show you the successful path with another patient"*

### Problem: Slow response (>10 seconds)
**What to say:**
*"The AI is processing multiple tool calls right now..."* (buy time)
If >15 seconds: *"We might have a cold start - let me switch to another flow"*

### Problem: Complete webhook failure
**Recovery:**
*"Looks like we have a connection issue. Let me show you the code instead"*
→ Switch to showing the graph visualization or architecture

### Problem: Wrong patient state
**Recovery:**
*"Actually, let me reset this patient"* → Switch to different patient
**OR:** Improvise: *"Oh, she's already past this stage - even better, let's jump ahead"*

---

## 💡 Pro Tips

### **Pacing**
- Don't rush between messages
- Let the AI respond fully before sending next message
- Pause briefly to let audience read responses
- Your narration should fill wait time

### **Narration**
- Speak while waiting for responses
- Highlight what's happening behind the scenes
- Use technical terms: "graph orchestration", "tool calls", "triage"
- Show enthusiasm but stay professional

### **Visual Techniques**
- **Point at screen** when highlighting something
- **Read key parts aloud**: "See? It says 'Riesgo alto'"
- **Zoom in** (Cmd/Ctrl +) if text is small
- **Screenshot backup**: Have screenshots ready if demo fails

### **Backup Plan**
If everything fails:
1. Apologize briefly
2. Show pre-recorded video
3. OR: Do code walkthrough instead
4. OR: Show architecture diagrams

---

## 🎯 Success Metrics

You nailed it if the audience sees:

✅ Natural conversation flow
✅ Intelligent routing between flows
✅ Real-time symptom analysis
✅ Empathetic sales handling
✅ High-risk detection
✅ Production-quality responses

---

## 📋 Pre-Demo Checklist (Print This!)

**30 mins before:**
- [ ] Run `bun run lib/demo/prepare-demo.ts`
- [ ] Start ngrok
- [ ] Update Kapso webhook
- [ ] Test with a message
- [ ] Copy demo messages to accessible file

**5 mins before:**
- [ ] Close unnecessary tabs/apps
- [ ] Mute phone notifications
- [ ] Open WhatsApp Web
- [ ] Test screen sharing
- [ ] Verify audio if presenting remotely
- [ ] Take deep breath 😊

**Right before:**
- [ ] Double-check webhook is working
- [ ] Verify all three demo contacts exist
- [ ] Terminal visible (optional)
- [ ] Demo messages file open and ready

---

## 🎤 Optional: Enhanced Presentation

### Show Terminal Logs
Keep terminal visible to show:
- `[Router] Routing to flow: onboarding`
- `[Tool Call] analyze_symptoms → Risk: HIGH`
- `[Graph] Transitioning: ROUTER → SYMPTOMS_TRIAGE`

### Graph Visualization
If you have time, create a simple visualization showing the flow graph lighting up as it transitions.

### Metrics Counter
Show a simple overlay counting:
- Messages processed: 12
- Symptoms analyzed: 3
- Tools executed: 8
- Response time: 1.2s avg

---

## 🚀 Day-Of Execution

1. **Arrive early** - Test everything
2. **Breathe** - You know this works
3. **Smile** - Enthusiasm is contagious
4. **Slow down** - Better slow and clear than fast and confusing
5. **Own mistakes** - If something breaks, acknowledge and pivot
6. **End strong** - Recap the technical sophistication

---

## 📞 Emergency Contacts

Have these ready:
- ngrok dashboard: https://dashboard.ngrok.com
- Kapso dashboard: https://app.kapso.io
- Your .env.local file (for quick credential check)

---

**Remember:** This is a live demo of a complex system. Even if 80% works perfectly, you've proven the concept. Good luck! 🎬
