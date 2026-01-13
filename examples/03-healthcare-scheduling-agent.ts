/**
 * Example 3: Healthcare Appointment Scheduling Agent
 * 
 * A HIPAA-conscious healthcare assistant that:
 * - Schedules appointments with multiple providers and specialties
 * - Handles prescription refill requests
 * - Provides pre-appointment instructions
 * - Manages appointment reminders and rescheduling
 * - Routes urgent medical concerns appropriately
 * - Integrates with EHR/EMR systems
 * - Strict PII handling and audit logging
 */

import { createWhatsAppAgent, defineTool, createFlow } from "whatsagent";
import { anthropic } from "@ai-sdk/anthropic";
import { ollama } from "ollama-ai-provider";
import { z } from "zod";

// =============================================================================
// Types
// =============================================================================

interface Patient {
  id: string;
  mrn: string; // Medical Record Number
  firstName: string;
  lastName: string;
  dateOfBirth: Date;
  phone: string;
  email: string;
  primaryProviderId: string;
  insuranceId?: string;
  preferredLanguage: "en" | "es";
  communicationConsent: boolean;
}

interface Provider {
  id: string;
  name: string;
  title: string;
  specialty: string;
  departmentId: string;
  acceptingNewPatients: boolean;
}

interface Department {
  id: string;
  name: string;
  phone: string;
  location: string;
  hours: { day: number; open: string; close: string }[];
}

interface Appointment {
  id: string;
  patientId: string;
  providerId: string;
  departmentId: string;
  dateTime: Date;
  duration: number; // minutes
  type: "new_patient" | "follow_up" | "annual_wellness" | "urgent" | "telehealth";
  status: "scheduled" | "confirmed" | "checked_in" | "completed" | "cancelled" | "no_show";
  reason: string;
  instructions?: string[];
  telehealth?: { link: string; pin: string };
}

interface PrescriptionRefill {
  id: string;
  patientId: string;
  medicationName: string;
  status: "pending" | "approved" | "denied" | "ready";
  pharmacyName: string;
  pharmacyPhone: string;
  requestedAt: Date;
  processedAt?: Date;
}

// =============================================================================
// Mock Services (Replace with EHR integration)
// =============================================================================

const ehr = {
  patients: {
    findByPhone: async (phone: string): Promise<Patient | null> => null,
    verifyIdentity: async (patientId: string, dob: string, lastName: string): Promise<boolean> => true,
  },
  providers: {
    list: async (specialty?: string): Promise<Provider[]> => [],
    findById: async (id: string): Promise<Provider | null> => null,
    getAvailability: async (
      providerId: string,
      startDate: Date,
      endDate: Date
    ): Promise<Date[]> => [],
  },
  departments: {
    list: async (): Promise<Department[]> => [],
    findById: async (id: string): Promise<Department | null> => null,
  },
  appointments: {
    findByPatient: async (patientId: string, upcoming?: boolean): Promise<Appointment[]> => [],
    findById: async (id: string): Promise<Appointment | null> => null,
    create: async (data: Omit<Appointment, "id" | "status">): Promise<Appointment> => ({} as Appointment),
    cancel: async (id: string, reason: string): Promise<boolean> => true,
    reschedule: async (id: string, newDateTime: Date): Promise<Appointment | null> => null,
    getNextAvailable: async (
      specialty: string,
      appointmentType: string,
      preferredProvider?: string
    ): Promise<{ provider: Provider; slots: Date[] }[]> => [],
  },
  prescriptions: {
    requestRefill: async (
      patientId: string,
      medicationName: string,
      pharmacyId: string
    ): Promise<PrescriptionRefill> => ({} as PrescriptionRefill),
    getRefillStatus: async (refillId: string): Promise<PrescriptionRefill | null> => null,
    listPatientMedications: async (patientId: string): Promise<string[]> => [],
  },
};

// Audit logging for HIPAA compliance
const audit = {
  log: async (event: {
    action: string;
    patientId?: string;
    userId: string;
    details: Record<string, unknown>;
    phi_accessed: boolean;
  }) => {
    console.log("[AUDIT]", JSON.stringify(event));
  },
};

// =============================================================================
// Identity Verification (Critical for Healthcare)
// =============================================================================

const verifyPatientIdentity = defineTool({
  name: "verify_patient_identity",
  description:
    "Verify patient identity before accessing any health information. MUST be called before any PHI access.",
  parameters: z.object({
    dateOfBirth: z.string().describe("Patient's date of birth (MM/DD/YYYY)"),
    lastName: z.string().describe("Patient's last name"),
  }),
  execute: async ({ dateOfBirth, lastName }, context) => {
    const patient = await ehr.patients.findByPhone(context.contact.waId);
    if (!patient) {
      return {
        verified: false,
        message: "I don't have a record with this phone number. Please call our office to register.",
      };
    }

    const isVerified = await ehr.patients.verifyIdentity(patient.id, dateOfBirth, lastName);

    await audit.log({
      action: "identity_verification",
      patientId: patient.id,
      userId: context.contact.waId,
      details: { success: isVerified },
      phi_accessed: false,
    });

    if (!isVerified) {
      return {
        verified: false,
        message: "The information provided doesn't match our records. Please try again or call us.",
        attemptsRemaining: 2,
      };
    }

    // Store verified patient in session
    context.state.verifiedPatient = {
      id: patient.id,
      firstName: patient.firstName,
      verifiedAt: new Date().toISOString(),
    };

    return {
      verified: true,
      patientFirstName: patient.firstName,
      message: `Thank you, ${patient.firstName}. Your identity has been verified.`,
    };
  },
});

// =============================================================================
// Appointment Tools
// =============================================================================

const getUpcomingAppointments = defineTool({
  name: "get_upcoming_appointments",
  description: "Get patient's upcoming appointments. Requires prior identity verification.",
  parameters: z.object({}),
  execute: async (_, context) => {
    // Check verification
    if (!context.state.verifiedPatient) {
      return {
        success: false,
        message: "I need to verify your identity first. Can you provide your date of birth?",
        requiresVerification: true,
      };
    }

    const appointments = await ehr.appointments.findByPatient(
      context.state.verifiedPatient.id,
      true
    );

    await audit.log({
      action: "view_appointments",
      patientId: context.state.verifiedPatient.id,
      userId: context.contact.waId,
      details: { count: appointments.length },
      phi_accessed: true,
    });

    if (appointments.length === 0) {
      return {
        success: true,
        appointments: [],
        message: "You don't have any upcoming appointments scheduled.",
      };
    }

    return {
      success: true,
      appointments: await Promise.all(
        appointments.map(async (apt) => {
          const provider = await ehr.providers.findById(apt.providerId);
          const dept = await ehr.departments.findById(apt.departmentId);
          return {
            id: apt.id,
            dateTime: apt.dateTime,
            provider: provider ? `${provider.title} ${provider.name}` : "Provider",
            department: dept?.name,
            location: dept?.location,
            type: apt.type,
            telehealth: apt.telehealth ? true : false,
          };
        })
      ),
    };
  },
});

const findAvailableAppointments = defineTool({
  name: "find_available_appointments",
  description: "Find available appointment slots by specialty or provider",
  parameters: z.object({
    specialty: z.string().optional().describe("Medical specialty (e.g., 'Primary Care', 'Cardiology')"),
    providerId: z.string().optional().describe("Specific provider ID if patient has preference"),
    appointmentType: z.enum(["new_patient", "follow_up", "annual_wellness", "urgent", "telehealth"]),
    preferTelehealth: z.boolean().default(false),
  }),
  execute: async ({ specialty, providerId, appointmentType, preferTelehealth }) => {
    const results = await ehr.appointments.getNextAvailable(
      specialty || "Primary Care",
      appointmentType,
      providerId
    );

    if (results.length === 0) {
      return {
        found: false,
        message: "No available appointments found. Would you like me to add you to the waitlist?",
      };
    }

    return {
      found: true,
      options: results.slice(0, 3).map((r) => ({
        provider: {
          id: r.provider.id,
          name: `${r.provider.title} ${r.provider.name}`,
          specialty: r.provider.specialty,
        },
        nextAvailable: r.slots[0],
        additionalSlots: r.slots.slice(1, 4),
      })),
    };
  },
});

const scheduleAppointment = defineTool({
  name: "schedule_appointment",
  description: "Book an appointment. Requires verified patient.",
  parameters: z.object({
    providerId: z.string(),
    dateTime: z.string().describe("ISO datetime string"),
    appointmentType: z.enum(["new_patient", "follow_up", "annual_wellness", "urgent", "telehealth"]),
    reason: z.string().describe("Brief reason for visit"),
  }),
  execute: async ({ providerId, dateTime, appointmentType, reason }, context) => {
    if (!context.state.verifiedPatient) {
      return { success: false, requiresVerification: true };
    }

    const provider = await ehr.providers.findById(providerId);
    if (!provider) {
      return { success: false, message: "Provider not found" };
    }

    const appointment = await ehr.appointments.create({
      patientId: context.state.verifiedPatient.id,
      providerId,
      departmentId: provider.departmentId,
      dateTime: new Date(dateTime),
      duration: appointmentType === "annual_wellness" ? 60 : 30,
      type: appointmentType,
      reason,
    });

    await audit.log({
      action: "schedule_appointment",
      patientId: context.state.verifiedPatient.id,
      userId: context.contact.waId,
      details: { appointmentId: appointment.id, type: appointmentType },
      phi_accessed: true,
    });

    // Get pre-appointment instructions
    const instructions = getPreAppointmentInstructions(appointmentType);

    return {
      success: true,
      appointment: {
        id: appointment.id,
        dateTime: appointment.dateTime,
        provider: `${provider.title} ${provider.name}`,
        type: appointmentType,
        telehealth: appointment.telehealth,
      },
      instructions,
      message: `Your appointment has been scheduled with ${provider.title} ${provider.name} on ${formatDateTime(appointment.dateTime)}.`,
    };
  },
});

const cancelAppointment = defineTool({
  name: "cancel_appointment",
  description: "Cancel an existing appointment",
  parameters: z.object({
    appointmentId: z.string(),
    reason: z.string().optional(),
  }),
  execute: async ({ appointmentId, reason }, context) => {
    if (!context.state.verifiedPatient) {
      return { success: false, requiresVerification: true };
    }

    const appointment = await ehr.appointments.findById(appointmentId);
    if (!appointment || appointment.patientId !== context.state.verifiedPatient.id) {
      return { success: false, message: "Appointment not found" };
    }

    // Check cancellation policy (24 hours notice)
    const hoursUntil =
      (new Date(appointment.dateTime).getTime() - Date.now()) / (1000 * 60 * 60);
    const lateCancellation = hoursUntil < 24;

    const success = await ehr.appointments.cancel(appointmentId, reason || "Patient requested");

    await audit.log({
      action: "cancel_appointment",
      patientId: context.state.verifiedPatient.id,
      userId: context.contact.waId,
      details: { appointmentId, reason, lateCancellation },
      phi_accessed: true,
    });

    return {
      success,
      lateCancellation,
      message: success
        ? lateCancellation
          ? "Appointment cancelled. Note: Cancellations within 24 hours may incur a fee."
          : "Appointment cancelled successfully."
        : "Unable to cancel. Please call our office.",
    };
  },
});

const rescheduleAppointment = defineTool({
  name: "reschedule_appointment",
  description: "Reschedule an existing appointment",
  parameters: z.object({
    appointmentId: z.string(),
    newDateTime: z.string().describe("New ISO datetime"),
  }),
  execute: async ({ appointmentId, newDateTime }, context) => {
    if (!context.state.verifiedPatient) {
      return { success: false, requiresVerification: true };
    }

    const updated = await ehr.appointments.reschedule(appointmentId, new Date(newDateTime));

    if (!updated) {
      return { success: false, message: "Unable to reschedule. The slot may no longer be available." };
    }

    await audit.log({
      action: "reschedule_appointment",
      patientId: context.state.verifiedPatient.id,
      userId: context.contact.waId,
      details: { appointmentId, newDateTime },
      phi_accessed: true,
    });

    return {
      success: true,
      appointment: {
        id: updated.id,
        dateTime: updated.dateTime,
      },
      message: `Appointment rescheduled to ${formatDateTime(updated.dateTime)}.`,
    };
  },
});

// =============================================================================
// Prescription Tools
// =============================================================================

const requestPrescriptionRefill = defineTool({
  name: "request_prescription_refill",
  description: "Request a prescription refill. Requires verified patient.",
  parameters: z.object({
    medicationName: z.string(),
    pharmacyName: z.string().optional(),
  }),
  execute: async ({ medicationName, pharmacyName }, context) => {
    if (!context.state.verifiedPatient) {
      return { success: false, requiresVerification: true };
    }

    // Verify patient has this medication
    const medications = await ehr.prescriptions.listPatientMedications(
      context.state.verifiedPatient.id
    );

    const matchedMed = medications.find((m) =>
      m.toLowerCase().includes(medicationName.toLowerCase())
    );

    if (!matchedMed) {
      return {
        success: false,
        message:
          "I don't see that medication in your records. Please call our pharmacy line for assistance.",
      };
    }

    const refill = await ehr.prescriptions.requestRefill(
      context.state.verifiedPatient.id,
      matchedMed,
      "default"
    );

    await audit.log({
      action: "request_refill",
      patientId: context.state.verifiedPatient.id,
      userId: context.contact.waId,
      details: { medication: matchedMed, refillId: refill.id },
      phi_accessed: true,
    });

    return {
      success: true,
      refill: {
        id: refill.id,
        medication: matchedMed,
        status: "pending",
        estimatedReady: "24-48 hours",
      },
      message: `Refill request submitted for ${matchedMed}. Your provider will review and we'll notify you when ready.`,
    };
  },
});

const checkRefillStatus = defineTool({
  name: "check_refill_status",
  description: "Check status of a prescription refill request",
  parameters: z.object({
    refillId: z.string().optional(),
  }),
  execute: async ({ refillId }, context) => {
    if (!context.state.verifiedPatient) {
      return { success: false, requiresVerification: true };
    }

    // In production, get most recent refill if no ID provided
    const refill = refillId ? await ehr.prescriptions.getRefillStatus(refillId) : null;

    if (!refill) {
      return { success: false, message: "No refill request found" };
    }

    const statusMessages: Record<string, string> = {
      pending: "Your refill is being reviewed by your provider.",
      approved: "Your refill has been approved and sent to the pharmacy.",
      denied: "Your refill was not approved. Please schedule an appointment to discuss.",
      ready: "Your prescription is ready for pickup!",
    };

    return {
      success: true,
      refill: {
        medication: refill.medicationName,
        status: refill.status,
        statusMessage: statusMessages[refill.status],
        pharmacy: refill.pharmacyName,
        pharmacyPhone: refill.pharmacyPhone,
      },
    };
  },
});

// =============================================================================
// Flows
// =============================================================================

const appointmentFlow = createFlow({
  id: "schedule-appointment",
  trigger: {
    intents: ["schedule_appointment", "see_doctor"],
    keywords: ["appointment", "schedule", "book", "see doctor"],
  },
})
  .step("verify", {
    condition: (ctx) => !ctx.state.verifiedPatient,
    message:
      "For your security, I need to verify your identity. What is your date of birth? (MM/DD/YYYY)",
    validate: (input) => /^\d{2}\/\d{2}\/\d{4}$/.test(input),
    retryMessage: "Please enter your date of birth in MM/DD/YYYY format.",
  })
  .step("verify_name", {
    condition: (ctx) => !ctx.state.verifiedPatient,
    message: "And your last name?",
  })
  .step("appointment_type", {
    message: "What type of appointment do you need?",
    inputType: "list",
    options: [
      { id: "follow_up", title: "Follow-up Visit", description: "Continuing care for existing condition" },
      { id: "annual_wellness", title: "Annual Wellness", description: "Yearly check-up" },
      { id: "urgent", title: "Urgent Care", description: "Non-emergency, need to be seen soon" },
      { id: "telehealth", title: "Video Visit", description: "Virtual appointment from home" },
    ],
  })
  .step("specialty", {
    message: "Which specialty or provider?",
    inputType: "list",
    options: [
      { id: "primary", title: "Primary Care", description: "General health concerns" },
      { id: "cardiology", title: "Cardiology", description: "Heart health" },
      { id: "dermatology", title: "Dermatology", description: "Skin concerns" },
      { id: "orthopedics", title: "Orthopedics", description: "Bones and joints" },
    ],
  })
  .step("select_slot", {
    message: async (ctx) => {
      const results = await ehr.appointments.getNextAvailable(
        ctx.data.specialty,
        ctx.data.appointment_type
      );
      if (results.length === 0) {
        return "No availability found. Would you like to join our waitlist?";
      }
      return `Here are available appointments with ${results[0].provider.title} ${results[0].provider.name}:`;
    },
    inputType: "list",
    options: async (ctx) => {
      const results = await ehr.appointments.getNextAvailable(
        ctx.data.specialty,
        ctx.data.appointment_type
      );
      return results[0]?.slots.slice(0, 5).map((slot) => ({
        id: slot.toISOString(),
        title: formatDateTime(slot),
      })) || [];
    },
  })
  .step("reason", {
    message: "Briefly, what is the reason for your visit?",
    validate: (input) => input.length >= 5 && input.length <= 200,
  })
  .step("confirm", {
    message: (ctx) =>
      `Please confirm your appointment:\n\n` +
      `📅 ${formatDateTime(new Date(ctx.data.select_slot))}\n` +
      `👨‍⚕️ ${ctx.data.providerName}\n` +
      `📋 ${ctx.data.appointment_type.replace("_", " ")}\n` +
      `📝 ${ctx.data.reason}`,
    inputType: "buttons",
    buttons: [
      { id: "confirm", title: "✓ Confirm" },
      { id: "change", title: "✎ Change" },
    ],
  })
  .onComplete(async (ctx) => {
    const instructions = getPreAppointmentInstructions(ctx.data.appointment_type);
    return (
      `✅ Appointment confirmed!\n\n` +
      `Confirmation #${ctx.data.appointmentId}\n\n` +
      `📋 Pre-appointment instructions:\n${instructions.map((i) => `• ${i}`).join("\n")}\n\n` +
      `We'll send a reminder 24 hours before your visit.`
    );
  });

// =============================================================================
// State Schema
// =============================================================================

const ConversationStateSchema = z.object({
  messages: z.array(z.any()),
  currentNode: z.string(),
  
  // Identity verification
  verifiedPatient: z
    .object({
      id: z.string(),
      firstName: z.string(),
      verifiedAt: z.string(),
    })
    .nullable(),
  verificationAttempts: z.number().default(0),
  
  // Flow state
  activeFlow: z.string().nullable(),
  flowData: z.record(z.unknown()).default({}),
  
  // Metadata
  conversationId: z.string(),
  channel: z.enum(["text", "voice"]),
  startedAt: z.date(),
});

// =============================================================================
// Agent Configuration
// =============================================================================

const agent = createWhatsAppAgent({
  model:
    process.env.NODE_ENV === "production"
      ? anthropic("claude-sonnet-4-20250514")
      : ollama("llama3.2"),

  kapso: {
    apiKey: process.env.KAPSO_API_KEY!,
  },

  // Voice disabled for healthcare (PHI concerns)
  voice: {
    enabled: false,
  },

  systemPrompt: `You are a virtual assistant for HealthFirst Medical Group.

CRITICAL GUIDELINES:
1. NEVER provide medical advice, diagnoses, or treatment recommendations
2. ALWAYS verify patient identity before accessing any health information
3. For medical emergencies, immediately instruct to call 911
4. Do not discuss specific test results or diagnoses - direct to patient portal or provider
5. Be empathetic but professional

Your capabilities:
- Schedule, reschedule, or cancel appointments
- Process prescription refill requests
- Provide general office information (hours, locations, directions)
- Send appointment reminders and instructions
- Help navigate to patient portal

Red flags requiring human handoff:
- Patient expresses thoughts of self-harm
- Reports severe symptoms (chest pain, difficulty breathing, stroke symptoms)
- Legal or billing disputes
- Complaints about care quality

Always available information (no verification needed):
- Office hours and locations
- Phone numbers for departments
- General information about services
- New patient registration process`,

  tools: [
    verifyPatientIdentity,
    getUpcomingAppointments,
    findAvailableAppointments,
    scheduleAppointment,
    cancelAppointment,
    rescheduleAppointment,
    requestPrescriptionRefill,
    checkRefillStatus,
  ],

  flows: [appointmentFlow],

  orchestration: {
    type: "graph",
    stateSchema: ConversationStateSchema,
    
    nodes: {
      // Check for emergencies first
      emergencyCheck: async (state) => {
        const lastMessage = state.messages[state.messages.length - 1]?.content || "";
        const emergencyKeywords = [
          "chest pain", "can't breathe", "stroke", "heart attack",
          "overdose", "suicide", "kill myself", "emergency",
        ];
        const isEmergency = emergencyKeywords.some((kw) =>
          lastMessage.toLowerCase().includes(kw)
        );
        return { isEmergency };
      },
      
      // Main response
      respond: async (state) => {
        return { messages: [] };
      },
    },
    
    edges: [
      { from: "START", to: "emergencyCheck" },
      {
        from: "emergencyCheck",
        to: "emergency",
        when: (s) => s.isEmergency,
      },
      { from: "emergencyCheck", to: "respond", when: (s) => !s.isEmergency },
    ],
    
    checkpointer: { provider: process.env.REDIS_URL ? "redis" : "memory" },
  },

  memory: {
    provider: process.env.REDIS_URL ? "redis" : "memory",
    contextWindow: {
      maxTokens: 3000,
      strategy: "truncate", // Don't summarize PHI
    },
  },

  // Strict guardrails for healthcare
  guardrails: {
    input: {
      maxLength: 1000,
      pii: {
        detect: ["ssn", "credit_card"],
        action: "redact",
      },
    },
    output: {
      maxLength: 600,
      topics: {
        blocked: ["medical_advice", "diagnoses", "drug_dosages"],
      },
      custom: [
        {
          name: "no-medical-advice",
          check: async (output) => {
            const advicePatterns = [
              /you should take/i,
              /i recommend taking/i,
              /the dosage should be/i,
              /you probably have/i,
              /it sounds like you have/i,
            ];
            return !advicePatterns.some((p) => p.test(output));
          },
          onFail:
            "I'm not able to provide medical advice. Please discuss this with your healthcare provider.",
        },
      ],
    },
  },

  // Human handoff for sensitive situations
  handoff: {
    enabled: true,
    triggers: [
      { type: "keyword", keywords: ["speak to someone", "human", "operator"] },
      {
        type: "custom",
        check: async (ctx) => {
          const msg = ctx.lastMessage.toLowerCase();
          const crisisKeywords = ["suicide", "kill myself", "end my life", "self-harm"];
          return crisisKeywords.some((kw) => msg.includes(kw));
        },
      },
    ],
    queue: {
      provider: "custom",
      config: {
        webhook: process.env.NURSE_LINE_WEBHOOK!,
      },
    },
    message: {
      queued: "I'm connecting you with our patient services team. Please hold.",
      crisis:
        "I'm concerned about what you've shared. I'm connecting you with a care coordinator right now. " +
        "If you're in immediate danger, please call 988 (Suicide & Crisis Lifeline) or 911.",
    },
  },

  // HIPAA-compliant observability
  observability: {
    logging: {
      level: "info",
      format: "json",
      redact: ["dateOfBirth", "lastName", "phoneNumber", "mrn", "medications"],
    },
    metrics: {
      enabled: true,
      provider: "prometheus",
      custom: [
        { name: "appointments_scheduled", type: "counter", labels: ["type", "specialty"] },
        { name: "identity_verifications", type: "counter", labels: ["success"] },
        { name: "refill_requests", type: "counter", labels: ["status"] },
      ],
    },
  },

  // Privacy configuration
  privacy: {
    pii: {
      detect: ["ssn", "mrn", "dob"],
      action: "redact",
      logRedacted: false,
    },
    retention: {
      conversations: "7d", // Short retention for PHI
      checkpoints: "24h",
    },
  },
});

// =============================================================================
// Helpers
// =============================================================================

function formatDateTime(date: Date): string {
  return date.toLocaleString("en-US", {
    weekday: "short",
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

function getPreAppointmentInstructions(type: string): string[] {
  const instructions: Record<string, string[]> = {
    annual_wellness: [
      "Fast for 8-12 hours if bloodwork is ordered",
      "Bring current medication list",
      "Prepare questions for your provider",
      "Arrive 15 minutes early to complete paperwork",
    ],
    follow_up: [
      "Bring any new test results or imaging",
      "Note any changes in symptoms",
      "Arrive 10 minutes early",
    ],
    telehealth: [
      "Test your camera and microphone before the appointment",
      "Find a quiet, private space",
      "Have your medication bottles nearby",
      "Join the video link 5 minutes early",
    ],
    urgent: [
      "Arrive 15 minutes early",
      "Bring ID and insurance card",
      "If symptoms worsen, go to the ER or call 911",
    ],
  };
  return instructions[type] || instructions.follow_up;
}

// =============================================================================
// Proactive Notifications
// =============================================================================

async function sendAppointmentReminder(appointment: Appointment) {
  const patient = await ehr.patients.findByPhone(appointment.patientId);
  if (!patient?.communicationConsent) return;

  const provider = await ehr.providers.findById(appointment.providerId);
  const dept = await ehr.departments.findById(appointment.departmentId);

  await agent.send({
    to: patient.phone,
    template: {
      name: "appointment_reminder",
      language: patient.preferredLanguage,
      components: [
        {
          type: "body",
          parameters: [
            { type: "text", text: patient.firstName },
            { type: "text", text: `${provider?.title} ${provider?.name}` },
            { type: "text", text: formatDateTime(appointment.dateTime) },
            { type: "text", text: dept?.location || "" },
          ],
        },
      ],
    },
  });

  await audit.log({
    action: "send_reminder",
    patientId: patient.id,
    userId: "system",
    details: { appointmentId: appointment.id },
    phi_accessed: true,
  });
}

// =============================================================================
// Export
// =============================================================================

export { agent, sendAppointmentReminder };
