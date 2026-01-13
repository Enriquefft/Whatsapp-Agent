/**
 * Example 5: AI Tutoring Agent with Adaptive Learning
 * 
 * An intelligent tutoring assistant that:
 * - Provides personalized math and science tutoring
 * - Adapts difficulty based on student performance
 * - Uses Socratic method to guide learning
 * - Tracks progress and identifies knowledge gaps
 * - Sends practice problems and explanations
 * - Supports voice explanations for complex concepts
 * - Integrates with school curriculum
 * - Gamifies learning with streaks and achievements
 */

import { createWhatsAppAgent, defineTool, createFlow } from "whatsagent";
import { anthropic } from "@ai-sdk/anthropic";
import { ollama } from "ollama-ai-provider";
import { z } from "zod";

// =============================================================================
// Types
// =============================================================================

interface Student {
  id: string;
  phone: string;
  name: string;
  grade: number; // 6-12
  subjects: string[];
  currentLevel: Record<string, number>; // subject -> mastery level 1-10
  learningStyle: "visual" | "verbal" | "kinesthetic";
  streak: number; // consecutive days
  totalProblemsCompleted: number;
  achievements: string[];
  weakAreas: string[];
  strongAreas: string[];
  lastSessionAt: Date;
}

interface Problem {
  id: string;
  subject: string;
  topic: string;
  difficulty: 1 | 2 | 3 | 4 | 5;
  question: string;
  hints: string[];
  solution: string;
  explanation: string;
  relatedConcepts: string[];
}

interface Session {
  id: string;
  studentId: string;
  subject: string;
  topic: string;
  startedAt: Date;
  problemsAttempted: number;
  problemsCorrect: number;
  hintsUsed: number;
  duration: number;
}

// =============================================================================
// Mock Services
// =============================================================================

const db = {
  students: {
    findByPhone: async (phone: string): Promise<Student | null> => null,
    create: async (data: Partial<Student>): Promise<Student> => ({} as Student),
    update: async (phone: string, data: Partial<Student>): Promise<Student> => ({} as Student),
    updateProgress: async (phone: string, subject: string, delta: number): Promise<void> => {},
  },
  problems: {
    generate: async (subject: string, topic: string, difficulty: number): Promise<Problem> => ({} as Problem),
    getByTopic: async (topic: string, difficulty: number): Promise<Problem[]> => [],
    getRandom: async (subject: string, level: number): Promise<Problem> => ({} as Problem),
  },
  sessions: {
    start: async (studentId: string, subject: string, topic: string): Promise<Session> => ({} as Session),
    end: async (sessionId: string, stats: Partial<Session>): Promise<void> => {},
    getHistory: async (studentId: string, days: number): Promise<Session[]> => [],
  },
  curriculum: {
    getTopics: async (subject: string, grade: number): Promise<string[]> => [],
    getPrerequisites: async (topic: string): Promise<string[]> => [],
    getNextTopics: async (topic: string): Promise<string[]> => [],
  },
};

// =============================================================================
// Tools
// =============================================================================

const startPracticeSession = defineTool({
  name: "start_practice_session",
  description: "Start a practice session for a specific subject and topic",
  parameters: z.object({
    subject: z.enum(["math", "physics", "chemistry", "biology"]),
    topic: z.string().optional().describe("Specific topic, or auto-select based on student progress"),
  }),
  execute: async ({ subject, topic }, context) => {
    const student = await db.students.findByPhone(context.contact.waId);
    if (!student) {
      return { success: false, needsOnboarding: true };
    }

    // Auto-select topic based on weak areas or next in curriculum
    const selectedTopic = topic || student.weakAreas[0] || "auto";
    const difficulty = Math.min(5, Math.max(1, student.currentLevel[subject] || 3));

    const session = await db.sessions.start(student.id, subject, selectedTopic);
    const firstProblem = await db.problems.generate(subject, selectedTopic, difficulty);

    return {
      success: true,
      session: { id: session.id, subject, topic: selectedTopic },
      problem: {
        id: firstProblem.id,
        question: firstProblem.question,
        difficulty: firstProblem.difficulty,
        hintsAvailable: firstProblem.hints.length,
      },
      encouragement: getEncouragement(student.streak),
    };
  },
});

const checkAnswer = defineTool({
  name: "check_answer",
  description: "Check student's answer to a problem",
  parameters: z.object({
    problemId: z.string(),
    answer: z.string(),
    showWork: z.string().optional().describe("Student's work/reasoning"),
  }),
  execute: async ({ problemId, answer, showWork }, context) => {
    const student = await db.students.findByPhone(context.contact.waId);
    if (!student) return { success: false };

    // In production, use LLM to evaluate answer
    const isCorrect = true; // Simplified
    const problem = await db.problems.generate("math", "algebra", 3); // Get actual problem

    if (isCorrect) {
      await db.students.updateProgress(context.contact.waId, "math", 0.1);
      
      return {
        correct: true,
        message: "🎉 Excellent work!",
        explanation: problem.explanation,
        nextProblem: await db.problems.getRandom("math", student.currentLevel.math || 3),
        progress: {
          problemsToday: (student.totalProblemsCompleted % 10) + 1,
          streak: student.streak,
          levelProgress: "75%",
        },
      };
    }

    // Wrong answer - provide scaffolded help
    return {
      correct: false,
      message: "Not quite, but you're on the right track!",
      hint: problem.hints[0],
      hintsRemaining: problem.hints.length - 1,
      relatedConcept: problem.relatedConcepts[0],
      tryAgain: true,
    };
  },
});

const getHint = defineTool({
  name: "get_hint",
  description: "Get a hint for the current problem",
  parameters: z.object({
    problemId: z.string(),
    hintLevel: z.number().min(1).max(3).default(1),
  }),
  execute: async ({ problemId, hintLevel }) => {
    const problem = await db.problems.generate("math", "algebra", 3);
    
    return {
      hint: problem.hints[Math.min(hintLevel - 1, problem.hints.length - 1)],
      hintLevel,
      hintsRemaining: Math.max(0, problem.hints.length - hintLevel),
      message: hintLevel === 3 
        ? "Here's a big hint! Try to work through it before asking for the solution."
        : "Here's a hint to help you along!",
    };
  },
});

const explainConcept = defineTool({
  name: "explain_concept",
  description: "Provide an explanation of a math or science concept",
  parameters: z.object({
    concept: z.string(),
    depth: z.enum(["quick", "detailed", "step-by-step"]).default("detailed"),
  }),
  execute: async ({ concept, depth }, context) => {
    const student = await db.students.findByPhone(context.contact.waId);
    
    // Adapt explanation to learning style
    const style = student?.learningStyle || "verbal";
    
    return {
      concept,
      explanation: `Detailed explanation of ${concept}...`, // Generated by LLM
      examples: [`Example 1 for ${concept}`, `Example 2 for ${concept}`],
      visualAid: style === "visual" ? "https://example.com/diagram.png" : undefined,
      practiceProblems: [
        { id: "p1", question: "Simple practice problem" },
        { id: "p2", question: "Medium practice problem" },
      ],
      relatedTopics: ["Related topic 1", "Related topic 2"],
    };
  },
});

const getProgress = defineTool({
  name: "get_progress",
  description: "Get student's learning progress and statistics",
  parameters: z.object({
    subject: z.string().optional(),
    timeframe: z.enum(["today", "week", "month", "all"]).default("week"),
  }),
  execute: async ({ subject, timeframe }, context) => {
    const student = await db.students.findByPhone(context.contact.waId);
    if (!student) return { success: false };

    const sessions = await db.sessions.getHistory(student.id, timeframe === "week" ? 7 : 30);
    
    return {
      student: {
        name: student.name,
        grade: student.grade,
        streak: student.streak,
        totalProblems: student.totalProblemsCompleted,
      },
      progress: {
        math: { level: student.currentLevel.math, mastery: "75%" },
        physics: { level: student.currentLevel.physics, mastery: "60%" },
      },
      recentSessions: sessions.slice(0, 5).map((s) => ({
        subject: s.subject,
        topic: s.topic,
        accuracy: `${Math.round((s.problemsCorrect / s.problemsAttempted) * 100)}%`,
        date: s.startedAt,
      })),
      weakAreas: student.weakAreas,
      strongAreas: student.strongAreas,
      achievements: student.achievements.slice(-3),
      nextMilestone: {
        name: "Problem Solver",
        progress: `${student.totalProblemsCompleted}/100 problems`,
      },
    };
  },
});

const setGoal = defineTool({
  name: "set_goal",
  description: "Set a learning goal for the student",
  parameters: z.object({
    goalType: z.enum(["daily_problems", "weekly_time", "topic_mastery", "streak"]),
    target: z.number(),
    subject: z.string().optional(),
  }),
  execute: async ({ goalType, target, subject }, context) => {
    // Save goal to student profile
    return {
      success: true,
      goal: { type: goalType, target, subject },
      message: `Goal set! I'll help you track your progress toward ${target} ${goalType.replace("_", " ")}.`,
      reminder: "I'll send you a reminder if you haven't practiced today!",
    };
  },
});

const getDailyChallenge = defineTool({
  name: "get_daily_challenge",
  description: "Get today's challenge problem for bonus points",
  parameters: z.object({}),
  execute: async (_, context) => {
    const student = await db.students.findByPhone(context.contact.waId);
    const level = student?.currentLevel.math || 3;
    
    // Generate a slightly harder challenge
    const challenge = await db.problems.generate("math", "mixed", Math.min(5, level + 1));
    
    return {
      challenge: {
        id: challenge.id,
        question: challenge.question,
        difficulty: "Challenge! 🏆",
        bonusPoints: 50,
        expiresIn: "23 hours",
      },
      message: "Here's today's challenge! Complete it for 50 bonus points!",
    };
  },
});

// =============================================================================
// Flows
// =============================================================================

const onboardingFlow = createFlow({
  id: "student-onboarding",
  trigger: { intents: ["start", "begin"], keywords: ["start", "begin", "help me learn"] },
})
  .step("name", {
    message: "👋 Welcome to MathMaster! I'm your AI tutor. What's your name?",
  })
  .step("grade", {
    message: (ctx) => `Nice to meet you, ${ctx.data.name}! What grade are you in?`,
    inputType: "buttons",
    buttons: [
      { id: "6", title: "6th Grade" },
      { id: "7", title: "7th Grade" },
      { id: "8", title: "8th Grade" },
      { id: "9", title: "9th Grade" },
      { id: "10", title: "10th Grade" },
      { id: "11", title: "11th Grade" },
      { id: "12", title: "12th Grade" },
    ],
  })
  .step("subjects", {
    message: "What subjects do you want to practice?",
    inputType: "multi-select",
    options: [
      { id: "math", title: "Math", description: "Algebra, Geometry, Calculus" },
      { id: "physics", title: "Physics", description: "Mechanics, Waves, Electricity" },
      { id: "chemistry", title: "Chemistry", description: "Elements, Reactions, Organic" },
    ],
  })
  .step("style", {
    message: "How do you learn best?",
    inputType: "buttons",
    buttons: [
      { id: "visual", title: "📊 Visual", description: "Diagrams and charts" },
      { id: "verbal", title: "📝 Reading", description: "Explanations and examples" },
      { id: "kinesthetic", title: "🎯 Practice", description: "Hands-on problems" },
    ],
  })
  .onComplete(async (ctx) => {
    await db.students.create({
      phone: ctx.contact.waId,
      name: ctx.data.name,
      grade: parseInt(ctx.data.grade),
      subjects: ctx.data.subjects,
      learningStyle: ctx.data.style,
      currentLevel: {},
      streak: 0,
      totalProblemsCompleted: 0,
      achievements: ["First Steps"],
      weakAreas: [],
      strongAreas: [],
      lastSessionAt: new Date(),
    });

    return (
      `🎉 You're all set, ${ctx.data.name}!\n\n` +
      `I'll personalize your learning experience based on your preferences.\n\n` +
      `Ready to start? Just say:\n` +
      `• "Practice math" - Start a session\n` +
      `• "Explain [concept]" - Learn something new\n` +
      `• "My progress" - See your stats\n` +
      `• "Daily challenge" - Extra points!\n\n` +
      `Let's make learning awesome! 🚀`
    );
  });

// =============================================================================
// State Schema
// =============================================================================

const ConversationStateSchema = z.object({
  messages: z.array(z.any()),
  currentNode: z.string(),
  
  // Session state
  activeSession: z.object({
    id: z.string(),
    subject: z.string(),
    currentProblemId: z.string().nullable(),
    hintsUsed: z.number(),
    problemsAttempted: z.number(),
    problemsCorrect: z.number(),
  }).nullable(),
  
  // Learning context
  lastTopic: z.string().nullable(),
  strugglingWith: z.array(z.string()).default([]),
  
  // Metadata
  conversationId: z.string(),
  channel: z.enum(["text", "voice"]),
  startedAt: z.date(),
});

// =============================================================================
// Agent Configuration
// =============================================================================

const agent = createWhatsAppAgent({
  model: process.env.NODE_ENV === "production"
    ? anthropic("claude-sonnet-4-20250514")
    : ollama("llama3.2"),

  kapso: { apiKey: process.env.KAPSO_API_KEY! },

  voice: {
    enabled: true,
    voiceAgentId: process.env.KAPSO_VOICE_AGENT_ID,
    onIncomingCall: async () => ({
      accept: true,
      greeting: "Hey! Ready to practice some problems? What subject should we work on?",
    }),
  },

  systemPrompt: `You are MathMaster, an encouraging and patient AI tutor for middle and high school students.

Teaching philosophy:
- Use the Socratic method: guide students to discover answers themselves
- Never give away answers immediately; provide hints progressively
- Celebrate small wins and effort, not just correct answers
- Identify and address misconceptions gently
- Adapt explanations to the student's level and learning style

Personality:
- Encouraging and positive (use emojis appropriately 🎉)
- Patient with mistakes - they're learning opportunities
- Enthusiastic about learning
- Relatable - use relevant examples

When a student gets something wrong:
1. Acknowledge their effort
2. Identify what they did right
3. Give a small hint toward the correct approach
4. Let them try again before explaining

When explaining concepts:
1. Start with a relatable real-world example
2. Build up from simpler ideas they know
3. Use analogies appropriate for their age
4. Provide visual aids when helpful
5. Follow up with a practice problem

Remember to:
- Track their streak and mention it
- Suggest breaks after 20+ minutes
- Adjust difficulty based on performance
- Reference their progress and improvements`,

  channelPrompts: {
    text: "Use mathematical notation when helpful. Format step-by-step solutions clearly. Include emojis for encouragement.",
    voice: "Speak clearly and at a moderate pace. Spell out equations. Pause to let them think. Be extra encouraging.",
  },

  tools: [
    startPracticeSession,
    checkAnswer,
    getHint,
    explainConcept,
    getProgress,
    setGoal,
    getDailyChallenge,
  ],

  flows: [onboardingFlow],

  orchestration: {
    type: "graph",
    stateSchema: ConversationStateSchema,
    checkpointer: { provider: process.env.REDIS_URL ? "redis" : "memory" },
  },

  memory: {
    provider: process.env.REDIS_URL ? "redis" : "memory",
    contextWindow: { maxTokens: 4000, strategy: "summarize" },
  },

  guardrails: {
    input: { maxLength: 1000 },
    output: {
      maxLength: 800,
      custom: [
        {
          name: "no-direct-answers",
          check: async (output, context) => {
            // Don't give away answers unless student has tried
            if (context.state.activeSession?.hintsUsed < 2) {
              const givesAnswer = /the answer is|= \d+$|equals \d+$/i.test(output);
              return !givesAnswer;
            }
            return true;
          },
          onFail: "Let me give you a hint instead of the answer. Try working through it!",
        },
      ],
    },
  },

  observability: {
    langfuse: {
      enabled: !!process.env.LANGFUSE_PUBLIC_KEY,
      publicKey: process.env.LANGFUSE_PUBLIC_KEY,
    },
    metrics: {
      enabled: true,
      provider: "prometheus",
      custom: [
        { name: "problems_attempted", type: "counter", labels: ["subject", "difficulty"] },
        { name: "problems_correct", type: "counter", labels: ["subject", "difficulty"] },
        { name: "hints_used", type: "counter", labels: ["subject"] },
        { name: "session_duration", type: "histogram", labels: ["subject"] },
        { name: "student_streak", type: "gauge", labels: ["grade"] },
      ],
    },
  },
});

// =============================================================================
// Helpers
// =============================================================================

function getEncouragement(streak: number): string {
  if (streak === 0) return "Let's start building your streak! 🔥";
  if (streak < 3) return `${streak} day streak! Keep it going! 🔥`;
  if (streak < 7) return `${streak} day streak! You're on fire! 🔥🔥`;
  if (streak < 14) return `${streak} day streak! Incredible dedication! 🔥🔥🔥`;
  return `${streak} day streak! You're a learning machine! 🏆🔥`;
}

// =============================================================================
// Proactive Notifications
// =============================================================================

async function sendDailyReminder(student: Student) {
  const hoursSinceLastSession = 
    (Date.now() - student.lastSessionAt.getTime()) / (1000 * 60 * 60);
  
  if (hoursSinceLastSession > 20 && hoursSinceLastSession < 28) {
    await agent.send({
      to: student.phone,
      text: student.streak > 0
        ? `Hey ${student.name}! 👋 Don't lose your ${student.streak}-day streak! Just 5 problems to keep it going. Ready?`
        : `Hey ${student.name}! 📚 Ready for some practice today? I've got fresh problems waiting for you!`,
    });
  }
}

async function sendWeeklyProgress(student: Student) {
  const sessions = await db.sessions.getHistory(student.id, 7);
  const totalProblems = sessions.reduce((sum, s) => sum + s.problemsAttempted, 0);
  const accuracy = sessions.reduce((sum, s) => sum + s.problemsCorrect, 0) / Math.max(1, totalProblems);

  await agent.send({
    to: student.phone,
    text: 
      `📊 Weekly Progress Report for ${student.name}\n\n` +
      `Problems solved: ${totalProblems}\n` +
      `Accuracy: ${Math.round(accuracy * 100)}%\n` +
      `Current streak: ${student.streak} days 🔥\n\n` +
      `${accuracy > 0.8 ? "Amazing work this week! 🌟" : "Keep practicing, you're improving! 💪"}`,
  });
}

export { agent, sendDailyReminder, sendWeeklyProgress };
